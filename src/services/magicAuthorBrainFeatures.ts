/**
 * Serviço das 4 novas funções do Segundo Cérebro · MagicAuthor:
 * 1. Detecção/criação de trilha completa (módulos + aulas)
 * 2. Avaliações de quizzes gerados (nota 1–5 + comentário, média)
 * 3. Exportar aula para PDF (via stylesheet @media print)
 * 4. Compartilhar aula com outros professores ("Compartilhadas comigo")
 */
import pb from '@/lib/pocketbase/client'

// ---------------------------------------------------------------------------
// 1. TRILHA COMPLETA
// ---------------------------------------------------------------------------

export interface ParsedTrackLesson {
  title: string
  objectives: string[]
}

export interface ParsedTrackModule {
  title: string
  lessons: ParsedTrackLesson[]
}

export interface ParsedTrack {
  title: string
  description: string
  modules: ParsedTrackModule[]
}

/**
 * Detecta se a resposta do agente é uma trilha completa (módulos + aulas).
 * O agente marca com a primeira linha `# 📚 Trilha: <título>` (migration 0258;
 * aceita também a forma antiga `# TRILHA:`), e usa `## Módulo N — ...` e
 * `### Aula N — ...`.
 */
export function parseTrackResponse(rawText: string): ParsedTrack | null {
  if (!rawText) return null
  const firstLine = rawText.trim().split('\n')[0]?.trim() || ''
  if (!/^#\s*(?:\p{Extended_Pictographic}\s*)?trilha\s*:/iu.test(firstLine)) return null

  const title = firstLine
    .replace(/^#\s*(?:\p{Extended_Pictographic}\s*)?trilha\s*:\s*/iu, '')
    .trim()
  if (!title) return null

  const lines = rawText.split('\n')
  let description = ''
  const modules: ParsedTrackModule[] = []
  let currentModule: ParsedTrackModule | null = null
  let currentLesson: ParsedTrackLesson | null = null
  let inDescription = true
  let descBuf: string[] = []
  let objBuf: string[] = []

  const flushLesson = () => {
    if (currentLesson) currentLesson.objectives = objBuf.slice(0, 6)
    objBuf = []
    currentLesson = null
  }

  for (const rawLine of lines.slice(1)) {
    const line = rawLine.trim()

    const moduleMatch = line.match(/^#{2}\s*(?:M[óo]dulo\s*\d+\s*[—–-]\s*)?(.+)$/i)
    if (moduleMatch) {
      inDescription = false
      flushLesson()
      currentModule = { title: moduleMatch[1].trim(), lessons: [] }
      modules.push(currentModule)
      continue
    }

    const lessonMatch = line.match(/^#{3}\s*(?:Aula\s*\d+\s*[—–-]\s*)?(.+)$/i)
    if (lessonMatch && currentModule) {
      flushLesson()
      currentLesson = { title: lessonMatch[1].trim(), objectives: [] }
      currentModule.lessons.push(currentLesson)
      continue
    }

    if (/^#{1,4}\s/.test(line)) continue
    if (/^```/.test(line)) continue

    if (/^[-*•]\s+/.test(line) && currentLesson) {
      objBuf.push(
        line
          .replace(/^[-*•]\s+/, '')
          .replace(/[*_`]/g, '')
          .trim(),
      )
      continue
    }

    if (inDescription && line) {
      descBuf.push(line.replace(/[*_`]/g, '').trim())
    }
  }
  flushLesson()

  if (modules.length === 0) return null
  return {
    title,
    description: descBuf.join(' ').slice(0, 400).trim(),
    modules: modules.filter((m) => m.title),
  }
}

export interface CreatedTrackResult {
  trackId: string
  courseId: string
  modulesCreated: number
  lessonsCreated: number
}

/**
 * Cria a trilha real no portal: learning_tracks → courses → course_modules →
 * classroom_lessons. Reusa os mesmos coleções/serviços usados pela Sala de Aula.
 */
export async function createTrackInPortal(
  track: ParsedTrack,
  authorId: string,
): Promise<CreatedTrackResult> {
  const fallbackDesc = 'Trilha gerada pelo Segundo Cérebro · MagicAuthor'
  const description = track.description || fallbackDesc

  // learning_tracks: {title, description, category, level, courses (JSON
  // [{id,title}]), user (rel), active (bool), is_ai_generated}
  const trackRecord = await pb.collection('learning_tracks').create({
    title: track.title,
    description,
    category: 'Geral',
    level: 'Todos os níveis',
    courses: track.modules.length
      ? [{ id: '', title: track.title }]
      : [],
    user: authorId,
    active: true,
    is_ai_generated: true,
  })

  // courses NÃO tem campo "track" — a trilha fica referenciada só na
  // learning_tracks (courses JSON) e o curso é criado com os campos reais.
  const course = await pb.collection('courses').create({
    title: track.title,
    description,
    is_published: true,
    active: true,
    course_level: 'Todos os níveis',
    duration_display: 'Trilha completa',
  })

  // Relaciona o curso criado na trilha (courses é JSON array de {id,title})
  try {
    await pb.collection('learning_tracks').update(trackRecord.id, {
      courses: [{ id: course.id, title: course.title }],
    })
  } catch (_) {
    // se falhar, a trilha continua válida — só perde o atalho do curso
  }

  let modulesCreated = 0
  let lessonsCreated = 0
  for (let mi = 0; mi < track.modules.length; mi++) {
    const mod = track.modules[mi]
    const moduleRecord = await pb.collection('course_modules').create({
      title: mod.title.startsWith('Módulo') ? mod.title : `Módulo ${mi + 1} — ${mod.title}`,
      course: course.id,
      order: mi + 1,
      status: 'publicado',
    })
    modulesCreated++
    for (let li = 0; li < mod.lessons.length; li++) {
      const lesson = mod.lessons[li]
      const objectives = lesson.objectives.length
        ? lesson.objectives.map((o) => `• ${o}`).join('\n')
        : ''
      await pb.collection('classroom_lessons').create({
        title: lesson.title,
        course_id: course.id,
        module_id: moduleRecord.id,
        order: li + 1,
        published: true,
        description: objectives,
        content:
          objectives || `Aula da trilha "${track.title}" gerada pelo Segundo Cérebro · MagicAuthor.`,
      })
      lessonsCreated++
    }
  }

  return { trackId: trackRecord.id, courseId: course.id, modulesCreated, lessonsCreated }
}

// ---------------------------------------------------------------------------
// 2. AVALIAÇÃO DE QUIZ
// ---------------------------------------------------------------------------

export interface QuizReview {
  id: string
  user: string
  quiz_key: string
  quiz_title: string
  rating: number
  comment: string
  created: string
}

export async function listQuizReviews(quizKey: string): Promise<QuizReview[]> {
  try {
    const recs = await pb
      .collection('magic_author_quiz_reviews')
      .getFullList({ filter: `quiz_key = "${quizKey.replace(/"/g, '\\"')}"`, sort: '-created' })
    return recs.map((r) => ({
      id: r.id,
      user: typeof r.user === 'string' ? r.user : (r.user as any)?.id || '',
      quiz_key: r.quiz_key,
      quiz_title: r.quiz_title || '',
      rating: r.rating,
      comment: r.comment || '',
      created: r.created,
    }))
  } catch {
    return []
  }
}

export async function submitQuizReview(input: {
  quizKey: string
  quizTitle: string
  lessonId?: string
  lessonTitle?: string
  rating: number
  comment: string
  userId: string
}): Promise<void> {
  const client = pb
  // Um review por usuário/quiz: atualiza se já existe
  const existing = await client.collection('magic_author_quiz_reviews').getList(1, 1, {
    filter: `quiz_key = "${input.quizKey.replace(/"/g, '\\"')}" && user = "${input.userId}"`,
  })
  if (existing.items.length > 0) {
    await client.collection('magic_author_quiz_reviews').update(existing.items[0].id, {
      rating: input.rating,
      comment: input.comment,
      lesson_id: input.lessonId || '',
      lesson_title: input.lessonTitle || '',
      quiz_title: input.quizTitle,
    })
  } else {
    await client.collection('magic_author_quiz_reviews').create({
      user: input.userId,
      quiz_key: input.quizKey,
      quiz_title: input.quizTitle,
      lesson_id: input.lessonId || '',
      lesson_title: input.lessonTitle || '',
      rating: input.rating,
      comment: input.comment,
    })
  }
}

export function averageRating(reviews: QuizReview[]): { avg: number; count: number } {
  if (reviews.length === 0) return { avg: 0, count: 0 }
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0)
  return { avg: sum / reviews.length, count: reviews.length }
}

// ---------------------------------------------------------------------------
// 3. EXPORTAR PDF
// ---------------------------------------------------------------------------

/**
 * Gera um PDF da aula via janela de impressão print-friendly
 * (window.print com um iframe dedicado e @media print).
 */
export function exportLessonToPdf(title: string, blocksHtml: string): void {
  const win = window.open('', '_blank', 'width=800,height=900')
  if (!win) throw new Error('Popup bloqueado — permita pop-ups para exportar o PDF')
  win.document.write(`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>${title.replace(/[<>&]/g, '')}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #1a1a2e; margin: 40px auto; max-width: 720px; line-height: 1.6; }
  h1 { font-size: 22pt; border-bottom: 2px solid #7c3aed; padding-bottom: 8px; }
  h2 { font-size: 15pt; color: #7c3aed; margin-top: 24px; }
  h3 { font-size: 12pt; margin-top: 18px; }
  ul, ol { padding-left: 24px; }
  blockquote { border-left: 3px solid #7c3aed; margin: 12px 0; padding: 4px 16px; color: #555; font-style: italic; }
  .quiz { border: 1px solid #ddd; border-radius: 8px; padding: 16px; margin: 16px 0; page-break-inside: avoid; }
  .quiz .opt { margin: 4px 0; }
  .quiz .correct { font-weight: bold; color: #166534; }
  .quiz .exp { font-size: 9pt; color: #666; margin-top: 8px; }
  @media print { body { margin: 0; } .no-print { display: none; } }
</style>
</head>
<body>
<h1>${title.replace(/[<>&]/g, '')}</h1>
${blocksHtml}
<script>window.onload = function() { window.print(); }</script>
</body>
</html>`)
  win.document.close()
}

/** Constrói HTML print-friendly a partir dos blocos MagicAuthorBlock da aula */
export function buildLessonPrintHtml(blocks: any[]): string {
  const esc = (s: any) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
  const parts: string[] = []
  for (const b of blocks || []) {
    switch (b.type) {
      case 'heading':
        parts.push(`<h2>${esc(b.title)}</h2>${b.subtitle ? `<h3>${esc(b.subtitle)}</h3>` : ''}`)
        break
      case 'paragraph':
        parts.push(`<p>${esc(b.content).replace(/\n/g, '<br/>')}</p>`)
        break
      case 'list': {
        const tag = b.listType === 'ordered' ? 'ol' : 'ul'
        parts.push(
          `<${tag}>${(b.listItems || []).map((i: string) => `<li>${esc(i)}</li>`).join('')}</${tag}>`,
        )
        break
      }
      case 'quote':
        parts.push(`<blockquote>${esc(b.content)}</blockquote>`)
        break
      case 'quiz': {
        const qs = (b.quizQuestions || [])
          .map((q: any, qi: number) => {
            const opts = (q.options || [])
              .map((o: any) => {
                const isCorrect = String(o.id) === String(q.correct_option)
                return `<div class="opt ${isCorrect ? 'correct' : ''}">${isCorrect ? '✓' : '○'} ${esc(o.text)}</div>`
              })
              .join('')
            const exp = q.explanation ? `<div class="exp">${esc(q.explanation)}</div>` : ''
            return `<div class="quiz"><strong>Questão ${qi + 1}:</strong> ${esc(q.statement)}${opts}${exp}</div>`
          })
          .join('')
        parts.push(`<h3>${esc(b.quizTitle || 'Quiz')}</h3>${qs}`)
        break
      }
      default:
        break
    }
  }
  return parts.join('\n')
}

// ---------------------------------------------------------------------------
// 4. COMPARTILHAR COM PROFESSORES
// ---------------------------------------------------------------------------

export interface ShareTarget {
  id: string
  name: string
  email: string
  role: string
}

/** Lista usuários com papel professor/admin para compartilhar a aula */
export async function listTeacherShareTargets(): Promise<ShareTarget[]> {
  const out: ShareTarget[] = []
  for (const role of ['professor', 'admin_master']) {
    try {
      const recs = await pb.collection('users').getList(1, 100, {
        filter: `role = "${role}"`,
        sort: 'name',
      })
      for (const r of recs.items) {
        if (out.some((o) => o.id === r.id)) continue
        out.push({
          id: r.id,
          name: r.name || r.email?.split('@')[0] || 'Professor',
          email: r.email || '',
          role,
        })
      }
    } catch {
      // filtro pode falhar; segue para o próximo papel
    }
  }
  return out
}

export interface LessonShare {
  id: string
  owner: string
  owner_name: string
  lesson_id: string
  lesson_title: string
  lesson_blocks: any[] | null
  lesson_html: string
  message: string
  created: string
}

export async function shareLessonWithTeachers(input: {
  owner: string
  recipients: string[]
  lessonId?: string
  lessonTitle: string
  lessonBlocks: any[]
}): Promise<number> {
  let created = 0
  for (const recipient of input.recipients) {
    await pb.collection('magic_author_lesson_shares').create({
      owner: input.owner,
      recipient,
      lesson_id: input.lessonId || '',
      lesson_title: input.lessonTitle,
      lesson_blocks: input.lessonBlocks,
      message: '',
    })
    created++
  }
  return created
}

/** Aulas compartilhadas COM o usuário logado — seção "Compartilhadas comigo" */
export async function listSharedWithMe(userId: string): Promise<LessonShare[]> {
  try {
    const recs = await pb.collection('magic_author_lesson_shares').getFullList({
      filter: `recipient = "${userId}"`,
      sort: '-created',
      expand: 'owner',
    })
    return recs.map((r) => ({
      id: r.id,
      owner: typeof r.owner === 'string' ? r.owner : (r.owner as any)?.id || '',
      owner_name: (r.expand?.owner as any)?.name || (r.expand?.owner as any)?.email || 'Professor',
      lesson_id: r.lesson_id || '',
      lesson_title: r.lesson_title,
      lesson_blocks: (r.lesson_blocks as any) || null,
      lesson_html: r.lesson_html || '',
      message: r.message || '',
      created: r.created,
    }))
  } catch {
    return []
  }
}
