import type { MagicAuthorBrainItem, MagicAuthorItemType } from '@/types/magicAuthorBrain'
import type { ClassroomLessonRecord, CourseModuleRecord } from '@/types/community'

const STORAGE_KEY = 'magicauthor_brain_recent_items_v1'

/** Contexto do curso/aula em que o Segundo Cérebro está aberto. */
export interface BrainContextFilter {
  courseSlug?: string
  lessonId?: string
}

export const INITIAL_BRAIN_ITEMS: MagicAuthorBrainItem[] = [
  {
    id: 'brain-1',
    title: 'sdfsdfdsf.docx',
    location: 'Meu Drive',
    type: 'docx',
    createdBy: 'Ronaldo Barreto',
    createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    modifiedAt: 'Hoje 17:47',
    source: 'drive',
    contentHtml: `<div class="max-w-4xl mx-auto p-8 rounded-3xl bg-slate-900 text-white font-sans">
      <h1 class="text-3xl font-black text-blue-300">Documento de Aula Estruturada</h1>
      <p class="text-slate-300 mt-3 text-sm">Estrutura didática importada para o Segundo Cérebro do MagicAuthor.</p>
    </div>`,
  },
  {
    id: 'brain-2',
    title: 'Sem título.pptx',
    location: 'Meu Drive',
    type: 'pptx',
    createdBy: 'Ronaldo Barreto',
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    modifiedAt: 'Hoje 17:47',
    source: 'drive',
    contentHtml: `<div class="max-w-4xl mx-auto p-8 rounded-3xl bg-slate-900 text-white font-sans">
      <h1 class="text-3xl font-black text-orange-400">Apresentação de Slides</h1>
      <p class="text-slate-300 mt-3 text-sm">Slides gerados para exibição em sala de aula ou projeção interativa.</p>
    </div>`,
  },
  {
    id: 'brain-3',
    title: 'CriticalThinking.jsx',
    location: 'Meu Drive',
    type: 'jsx',
    createdBy: '—',
    createdAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
    modifiedAt: 'Hoje 16:50',
    source: 'drive',
    contentHtml: `<div class="p-8 rounded-3xl bg-slate-900 text-white font-sans max-w-3xl mx-auto border border-violet-500/30">
      <h2 class="text-2xl font-black text-violet-300">Pensamento Crítico & Argumentação</h2>
      <p class="text-sm text-slate-300 mt-2">Como construir repertório legítimo, produtivo e pertinente na redação nota 1000.</p>
    </div>`,
  },
  {
    id: 'brain-4',
    title: 'KnowledgeBase.jsx',
    location: 'Meu Drive',
    type: 'jsx',
    createdBy: '—',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    modifiedAt: '10 de dez. de 2025 11:17',
    source: 'drive',
  },
  {
    id: 'brain-5',
    title: 'AICourseCreator.jsx',
    location: 'Meu Drive',
    type: 'jsx',
    createdBy: '—',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    modifiedAt: '10 de dez. de 2025 11:17',
    source: 'drive',
  },
  {
    id: 'brain-6',
    title: 'WelcomeSurvey.jsx',
    location: 'Meu Drive',
    type: 'jsx',
    createdBy: '—',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    modifiedAt: '10 de dez. de 2025 11:17',
    source: 'drive',
  },
  {
    id: 'brain-7',
    title: 'SkillsHub.jsx',
    location: 'Meu Drive',
    type: 'jsx',
    createdBy: '—',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
    modifiedAt: '10 de dez. de 2025 11:17',
    source: 'drive',
  },
  {
    id: 'brain-8',
    title: 'ResumeBuilder.jsx',
    location: 'Meu Drive',
    type: 'jsx',
    createdBy: '—',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 120).toISOString(),
    modifiedAt: '10 de dez. de 2025 11:17',
    source: 'drive',
  },
]

// Itens criados pelo usuário (nota, upload, geração com IA), persistidos no navegador
function readSavedItems(): MagicAuthorBrainItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as MagicAuthorBrainItem[]
  } catch {
    // ignore
  }
  return []
}

export function loadBrainItems(
  lessons: ClassroomLessonRecord[] = [],
  context?: BrainContextFilter,
): MagicAuthorBrainItem[] {
  const saved = readSavedItems()

  // Contexto por curso: itens de OUTROS cursos saem da lista; itens sem curso
  // (legados) continuam visíveis. Itens do curso atual vêm primeiro.
  let orderedSaved = saved
  if (context?.courseSlug) {
    const noCurso = saved.filter((i) => !i.courseSlug)
    const doCurso = saved.filter((i) => i.courseSlug === context.courseSlug)
    orderedSaved = [...doCurso, ...noCurso]
  }

  // Mesclar com lições existentes se fornecidas
  const lessonItems: MagicAuthorBrainItem[] = lessons.slice(0, 15).map((l) => ({
    id: `lesson-${l.id}`,
    title: l.title.endsWith('.html') || l.title.endsWith('.jsx') ? l.title : `${l.title}.html`,
    location: l.track ? `Trilha ${l.track}` : 'Turma Oficial',
    type: (l.quiz_config?.enabled ? 'quiz' : 'aula') as MagicAuthorItemType,
    createdBy: 'Professor',
    createdAt: l.created || new Date().toISOString(),
    modifiedAt: l.updated ? new Date(l.updated).toLocaleDateString('pt-BR') : 'Hoje 14:00',
    lessonId: l.id,
    contentHtml: l.content || undefined,
  }))

  const combined = [...orderedSaved, ...lessonItems]
  // Deduplicar por id
  const map = new Map<string, MagicAuthorBrainItem>()
  combined.forEach((item) => {
    if (!map.has(item.id)) map.set(item.id, item)
  })
  return Array.from(map.values())
}

export function saveBrainItem(item: MagicAuthorBrainItem): void {
  if (typeof window === 'undefined') return
  try {
    const existing = readSavedItems()
    const updated = [item, ...existing.filter((i) => i.id !== item.id)]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.slice(0, 50)))
  } catch {
    // ignore
  }
}

export function deleteBrainItem(itemId: string): void {
  if (typeof window === 'undefined') return
  try {
    const existing = readSavedItems()
    const updated = existing.filter((i) => i.id !== itemId)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  } catch {
    // ignore
  }
}

export function duplicateBrainItem(itemId: string): MagicAuthorBrainItem | null {
  const existing = loadBrainItems()
  const found = existing.find((i) => i.id === itemId)
  if (!found) return null
  const clone: MagicAuthorBrainItem = {
    ...found,
    id: `copy-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    title: `${found.title.replace(/\.[^/.]+$/, '')} (Cópia).html`,
    createdAt: new Date().toISOString(),
    modifiedAt:
      'Hoje ' + new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  }
  saveBrainItem(clone)
  return clone
}
