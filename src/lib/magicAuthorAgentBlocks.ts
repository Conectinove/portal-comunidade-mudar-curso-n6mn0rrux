/**
 * Conversor de resposta do Assistente Pedagógico (texto Markdown simplificado)
 * em MagicAuthorBlock[] — respeita o formato advanced_styles.blocks do editor.
 *
 * O agente responde com seções Markdown (# / ##, listas, parágrafos e quiz em
 * JSON opcional). Cada seção vira um bloco heading + conteúdo correspondente.
 */
import type { MagicAuthorBlock } from '@/types/community'

export function generateBlockId(): string {
  return `block_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`
}

interface ParsedQuiz {
  statement: string
  options: { id: string; text: string }[]
  correct_option: string
  explanation?: string
}

/** Extrai um bloco JSON de quiz ({"quiz": [...]}) embutido na resposta, se houver */
function extractQuizJson(text: string): ParsedQuiz[] {
  const match = text.match(/```json\s*([\s\S]*?)```/)
  if (!match) return []
  try {
    const parsed = JSON.parse(match[1].trim())
    const quizArr = Array.isArray(parsed) ? parsed : parsed?.quiz
    if (!Array.isArray(quizArr)) return []
    return quizArr
      .filter((q) => q && typeof q.statement === 'string' && Array.isArray(q.options))
      .map((q, idx) => ({
        statement: q.statement,
        options: q.options.map((o: any, i: number) => ({
          id: o?.id || String.fromCharCode(97 + i),
          text: String(o?.text || o || ''),
        })),
        correct_option: String(q.correct_option || 'a'),
        explanation: q.explanation ? String(q.explanation) : undefined,
      }))
  } catch {
    return []
  }
}

function stripQuizJson(text: string): string {
  return text.replace(/```json\s*[\s\S]*?```/g, '').trim()
}

/**
 * Converte o texto da resposta do agente em blocos do MagicAuthor.
 * Suporta: headings (#/##/###), listas (- / * / 1.), citações (>), e quiz JSON.
 */
export function convertAgentTextToBlocks(rawText: string): MagicAuthorBlock[] {
  const quiz = extractQuizJson(rawText)
  const text = stripQuizJson(rawText)
  const lines = text.split('\n')
  const blocks: MagicAuthorBlock[] = []

  let paragraphBuf: string[] = []
  let listBuf: string[] = []
  let listOrdered = false

  const flushParagraph = () => {
    if (paragraphBuf.length === 0) return
    blocks.push({
      id: generateBlockId(),
      type: 'paragraph',
      content: paragraphBuf.join('\n').trim(),
    })
    paragraphBuf = []
  }

  const flushList = () => {
    if (listBuf.length === 0) return
    blocks.push({
      id: generateBlockId(),
      type: 'list',
      listType: listOrdered ? 'ordered' : 'bullet',
      listItems: [...listBuf],
    })
    listBuf = []
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()

    const headingMatch = line.match(/^(#{1,3})\s+(.*)$/)
    if (headingMatch) {
      flushParagraph()
      flushList()
      const level = headingMatch[1].length
      const title = headingMatch[2].replace(/[*_`]/g, '').trim()
      const prev = blocks[blocks.length - 1]
      // "### Subtítulo" logo após um heading vira subtitle do heading anterior
      if (level === 3 && prev && prev.type === 'heading') {
        prev.subtitle = title
      } else {
        blocks.push({
          id: generateBlockId(),
          type: 'heading',
          level: Math.min(level + 1, 3) as 1 | 2 | 3,
          title: title || 'Seção',
        })
      }
      continue
    }

    const listMatch = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/)
    if (listMatch) {
      flushParagraph()
      const ordered = /^\s*\d+[.)]/.test(line)
      if (listBuf.length > 0 && ordered !== listOrdered) flushList()
      listOrdered = ordered
      listBuf.push(listMatch[1].replace(/[*_`]/g, '').trim())
      continue
    }

    const quoteMatch = line.match(/^\s*>\s?(.*)$/)
    if (quoteMatch) {
      flushParagraph()
      flushList()
      blocks.push({
        id: generateBlockId(),
        type: 'quote',
        content: quoteMatch[1].replace(/[*_`]/g, '').trim(),
        quoteAuthor: 'Assistente Pedagógico MagicAuthor',
      })
      continue
    }

    if (line.trim() === '') {
      flushParagraph()
      flushList()
      continue
    }

    if (listBuf.length > 0) {
      listBuf.push(line.trim())
    } else {
      paragraphBuf.push(line.trim())
    }
  }
  flushParagraph()
  flushList()

  // Questões de fixação viram blocos de quiz do editor
  quiz.forEach((q) => {
    blocks.push({
      id: generateBlockId(),
      type: 'quiz',
      quizTitle: q.statement,
      quizXpReward: 25,
      quizQuestions: [
        {
          id: `q_${Date.now()}_${blocks.length}`,
          statement: q.statement,
          options: q.options,
          correct_option: q.correct_option,
          explanation: q.explanation || '',
        },
      ],
    } as MagicAuthorBlock)
  })

  return blocks
}
