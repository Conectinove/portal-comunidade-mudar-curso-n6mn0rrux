import type { MagicAuthorBlock } from '@/types/community'

// Utilitários para as ações "Gerar Quiz" e "Exportar PDF" do MagicAuthor.
// A geração de perguntas é DETERMINÍSTICA (extração de texto dos blocos),
// sem serviço de IA: a UI deve deixar isso claro para o usuário.

export interface GeneratedQuizQuestion {
  id: string
  statement: string
  options: { id: string; text: string }[]
  correct_option: string
  explanation: string
}

const OPTION_IDS = ['a', 'b', 'c', 'd']
const MAX_QUESTIONS = 6

const GENERIC_DISTRACTORS = [
  'Nenhuma das alternativas anteriores',
  'Item não relacionado ao conteúdo deste módulo',
  'Apenas um exemplo solto, sem base no texto da aula',
]

function stripHtml(value: string): string {
  return String(value || '')
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim()
}

function truncate(value: string, max = 140): string {
  const v = String(value || '').trim()
  return v.length <= max ? v : `${v.slice(0, max - 1).trimEnd()}…`
}

// Reúne "fatos" (frases curtas com conteúdo) dos blocos de texto do módulo
function collectFacts(blocks: MagicAuthorBlock[]): string[] {
  const facts: string[] = []
  for (const b of blocks) {
    if (b.type === 'paragraph') {
      stripHtml(b.content || '')
        .split(/(?<=[.!?])\s+/)
        .forEach((s) => {
          const t = s.trim()
          if (t.length > 12) facts.push(t)
        })
    } else if (b.type === 'quote') {
      const t = stripHtml(b.content || '')
      if (t.length > 12) facts.push(t)
    } else if (b.type === 'heading') {
      const t = stripHtml(b.title || '')
      if (t.length > 3) facts.push(t)
      const st = stripHtml(b.subtitle || '')
      if (st.length > 12) facts.push(st)
    } else if (b.type === 'list') {
      ;(b.listItems || []).forEach((it) => {
        const t = stripHtml(String(it))
        if (t.length > 8) facts.push(t)
      })
    }
  }
  return Array.from(new Set(facts))
}

export function generateQuestionsFromBlocks(
  blocks: MagicAuthorBlock[],
  moduleTitle: string,
): GeneratedQuizQuestion[] {
  const usable = (blocks || []).filter((b) => !b.disabled)
  const facts = collectFacts(usable)
  const questions: GeneratedQuizQuestion[] = []
  const usedCorrects = new Set<string>()
  let qIndex = 0

  const pushQuestion = (statement: string, correct: string, blockLabel: string) => {
    const cleanCorrect = truncate(correct)
    if (!cleanCorrect || usedCorrects.has(cleanCorrect)) return
    if (questions.length >= MAX_QUESTIONS) return

    const pool = facts.filter((f) => f !== cleanCorrect && !usedCorrects.has(f) && f.length > 8)
    const distractors: string[] = []
    for (const f of pool) {
      if (distractors.length >= 3) break
      if (!distractors.includes(f)) distractors.push(f)
    }
    let gi = 0
    while (distractors.length < 3 && gi < GENERIC_DISTRACTORS.length) {
      const g = GENERIC_DISTRACTORS[gi]
      if (!distractors.includes(g) && g !== cleanCorrect) distractors.push(g)
      gi += 1
    }

    // Embaralhamento determinístico: a correta troca de posição a cada questão
    const texts = [cleanCorrect, ...distractors.slice(0, 3)]
    const correctIdx = qIndex % texts.length
    const ordered = [...texts]
    const tmp = ordered[0]
    ordered[0] = ordered[correctIdx]
    ordered[correctIdx] = tmp

    qIndex += 1
    usedCorrects.add(cleanCorrect)
    questions.push({
      id: `gq_${Date.now()}_${qIndex}`,
      statement: truncate(statement, 220),
      options: ordered.map((text, idx) => ({ id: OPTION_IDS[idx], text: truncate(text) })),
      correct_option: OPTION_IDS[correctIdx],
      explanation: `Gerada automaticamente a partir de "${blockLabel}" no módulo "${moduleTitle}".`,
    })
  }

  // 1) Listas: um item verdadeiro da lista entre fatos de outras partes do módulo
  usable
    .filter((b) => b.type === 'list' && (b.listItems || []).length > 0)
    .slice(0, 3)
    .forEach((b) => {
      const listTitle = stripHtml(b.title || '') || 'o conteúdo desta aula'
      const item = stripHtml(String((b.listItems || [])[0]))
      if (item.length > 8) {
        pushQuestion(
          `Segundo o módulo "${moduleTitle}", qual alternativa faz parte de "${listTitle}"?`,
          item,
          listTitle,
        )
      }
    })

  // 2) Definições: frases com "é/são" viram complete-a-frase
  facts
    .filter((f) => /(\bé|\bsão)\s/i.test(f))
    .slice(0, 6)
    .forEach((f) => {
      const m = f.match(/^(.*?\b(?:é|são)\b)(.*)$/i)
      if (!m) return
      const before = truncate(m[1].trim(), 150)
      const after = m[2].trim()
      if (after.length < 6) return
      pushQuestion(
        `Complete conforme o conteúdo do módulo "${moduleTitle}": "${before}"…`,
        after,
        'texto do módulo',
      )
    })

  // 3) Títulos com subtítulo/parágrafo explicativo
  usable
    .filter((b) => b.type === 'heading' && stripHtml(b.title || '').length > 3)
    .slice(0, 4)
    .forEach((b) => {
      const title = stripHtml(b.title || '')
      const description =
        stripHtml(b.subtitle || '') || facts.find((f) => f !== title && f.length > 20) || ''
      if (description.length > 8) {
        pushQuestion(
          `Qual alternativa descreve o tema "${truncate(title, 80)}" abordado neste módulo?`,
          description,
          title,
        )
      }
    })

  // Fallback: pelo menos uma pergunta de resumo quando há qualquer conteúdo
  if (questions.length === 0 && facts.length > 0) {
    pushQuestion(
      `Qual alternativa resume o conteúdo do módulo "${moduleTitle}"?`,
      facts[0],
      'conteúdo do módulo',
    )
  }

  return questions
}

// ---------- Exportação em PDF (janela de impressão estilizada) ----------

function escapeHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function renderQuizQuestionPrint(q: {
  statement: string
  options: { id: string; text: string }[]
  correct_option: string
}): string {
  const opts = (q.options || [])
    .map(
      (o) =>
        `<li class="${o.id === q.correct_option ? 'correct' : ''}">${escapeHtml(o.text)}${
          o.id === q.correct_option ? ' <em>(correta)</em>' : ''
        }</li>`,
    )
    .join('')
  return `<div class="quiz-q"><p class="quiz-statement">${escapeHtml(q.statement)}</p><ol type="a" class="quiz-opts">${opts}</ol></div>`
}

function buildBlocksPrintHtml(blocks: MagicAuthorBlock[]): string {
  return (blocks || [])
    .map((b) => {
      if (b.type === 'heading') {
        const level = Math.min(Math.max(b.level || 2, 1), 4)
        return `<h${level + 1}>${escapeHtml(b.title || '')}${
          b.subtitle ? `<span class="subtitle">${escapeHtml(b.subtitle)}</span>` : ''
        }</h${level + 1}>`
      }
      if (b.type === 'paragraph') return `<p>${escapeHtml(b.content || '')}</p>`
      if (b.type === 'quote')
        return `<blockquote>${escapeHtml(b.content || '')}${
          b.quoteAuthor ? `<span class="quote-author">— ${escapeHtml(b.quoteAuthor)}</span>` : ''
        }</blockquote>`
      if (b.type === 'list') {
        const items = (b.listItems || []).map((i) => `<li>${escapeHtml(String(i))}</li>`).join('')
        return b.listType === 'ordered' ? `<ol>${items}</ol>` : `<ul>${items}</ul>`
      }
      if (b.type === 'code') return `<pre><code>${escapeHtml(b.codeSnippet || '')}</code></pre>`
      if (b.type === 'image' && b.url)
        return `<img src="${escapeHtml(b.url)}" alt="${escapeHtml(b.caption || 'Imagem')}" />`
      if (b.type === 'cta' && b.ctaUrl)
        return `<p class="cta">${escapeHtml(b.ctaLabel || 'Acessar')}: ${escapeHtml(b.ctaUrl)}</p>`
      if (b.type === 'table' && b.tableData) {
        const head = `<tr>${(b.tableData.headers || [])
          .map((h) => `<th>${escapeHtml(h)}</th>`)
          .join('')}</tr>`
        const rows = (b.tableData.rows || [])
          .map((row) => `<tr>${(row || []).map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
          .join('')
        return `<table><thead>${head}</thead><tbody>${rows}</tbody></table>`
      }
      if (b.type === 'quiz' && Array.isArray(b.quizQuestions) && b.quizQuestions.length > 0) {
        return `<section class="quiz-section"><h3>Quiz: ${escapeHtml(
          b.quizTitle || 'Questões do módulo',
        )}</h3>${b.quizQuestions.map(renderQuizQuestionPrint).join('')}</section>`
      }
      return ''
    })
    .filter(Boolean)
    .join('\n')
}

export interface ModulePdfOptions {
  moduleTitle: string
  courseTitle: string
  blocks: MagicAuthorBlock[]
}

// Abre uma janela de impressão estilizada com a identidade visual do projeto.
// O usuário escolhe "Salvar como PDF" no diálogo de impressão do navegador.
export function openModulePdfWindow(options: ModulePdfOptions): boolean {
  const { moduleTitle, courseTitle, blocks } = options
  const today = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
  const body = buildBlocksPrintHtml(blocks)

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(moduleTitle)} · Portal Comunidade Mudar Curso</title>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Lato:wght@400;700;900&display=swap');
      * { box-sizing: border-box; }
      body {
        font-family: 'Lato', -apple-system, sans-serif;
        color: #1e293b;
        margin: 0;
        background: #f8fafc;
      }
      .page { max-width: 820px; margin: 0 auto; background: #fff; padding: 40px 48px 56px; }
      .doc-header {
        background: linear-gradient(135deg, #6B03ED 0%, #a855f7 100%);
        color: #fff; border-radius: 18px; padding: 28px 32px; margin-bottom: 28px;
      }
      .doc-header .course { font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; opacity: 0.85; }
      .doc-header h1 { margin: 6px 0 4px; font-size: 26px; font-weight: 900; }
      .doc-header .date { font-size: 13px; opacity: 0.9; }
      h2, h3, h4, h5 { color: #4c1d95; margin: 26px 0 8px; }
      .subtitle { display: block; font-size: 13px; font-weight: 400; color: #64748b; margin-top: 4px; }
      p { line-height: 1.65; font-size: 14px; margin: 8px 0; }
      ul, ol { line-height: 1.65; font-size: 14px; padding-left: 22px; }
      blockquote {
        border-left: 4px solid #a855f7; margin: 14px 0; padding: 8px 16px;
        background: #faf5ff; border-radius: 0 10px 10px 0; font-style: italic;
      }
      .quote-author { display: block; margin-top: 6px; font-size: 12px; color: #7c3aed; font-style: normal; font-weight: 700; }
      pre { background: #0f172a; color: #e2e8f0; padding: 14px 16px; border-radius: 10px; font-size: 12px; overflow-x: auto; }
      img { max-width: 100%; border-radius: 12px; margin: 10px 0; }
      table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
      th { background: #ede9fe; color: #4c1d95; text-align: left; }
      th, td { border: 1px solid #ddd6fe; padding: 7px 10px; }
      .cta { background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 10px; padding: 10px 14px; font-weight: 700; color: #5b21b6; }
      .quiz-section { background: #faf5ff; border: 1px solid #e9d5ff; border-radius: 14px; padding: 16px 20px; margin: 18px 0; }
      .quiz-section h3 { margin-top: 0; color: #6B03ED; }
      .quiz-q { margin: 12px 0; }
      .quiz-statement { font-weight: 700; }
      .quiz-opts { list-style: lower-alpha; }
      .quiz-opts li.correct { color: #047857; font-weight: 700; }
      .doc-footer { margin-top: 36px; padding-top: 14px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
      .print-bar { text-align: center; padding: 16px; }
      .print-bar button {
        font-family: 'Lato', sans-serif; background: #6B03ED; color: #fff; border: 0; cursor: pointer;
        font-size: 15px; font-weight: 700; padding: 14px 30px; border-radius: 12px; min-height: 48px;
      }
      @media print {
        .print-bar { display: none; }
        body { background: #fff; }
        .page { padding: 0 8mm; }
      }
    </style>
  </head>
  <body>
    <div class="print-bar">
      <button onclick="window.print()">Imprimir / Salvar como PDF</button>
    </div>
    <div class="page">
      <div class="doc-header">
        <div class="course">${escapeHtml(courseTitle)}</div>
        <h1>${escapeHtml(moduleTitle)}</h1>
        <div class="date">Gerado em ${escapeHtml(today)} · Portal Comunidade Mudar Curso</div>
      </div>
      ${body || '<p>Este módulo ainda não possui conteúdo de texto.</p>'}
      <div class="doc-footer">
        <span>Portal Comunidade Mudar Curso · Sala de Aula / MagicAuthor</span>
        <span>${escapeHtml(today)}</span>
      </div>
    </div>
  </body>
</html>`

  const win = window.open('', '_blank')
  if (!win) return false
  win.document.write(html)
  win.document.close()
  win.focus()
  setTimeout(() => {
    try {
      win.print()
    } catch {
      // usuário pode acionar manualmente pelo botão da janela
    }
  }, 500)
  return true
}
