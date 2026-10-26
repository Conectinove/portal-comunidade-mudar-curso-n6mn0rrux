import type { MagicAuthorBrainItem, MagicAuthorItemType } from '@/types/magicAuthorBrain'
import type { ClassroomLessonRecord, CourseModuleRecord } from '@/types/community'

const STORAGE_KEY = 'magicauthor_brain_recent_items_v1'

export const INITIAL_BRAIN_ITEMS: MagicAuthorBrainItem[] = [
  {
    id: 'brain-1',
    title: '3 Pillars of Business Success.html',
    location: 'Meu Drive · Gestão 360',
    type: 'aula',
    createdBy: 'Ronaldo Barreto',
    createdAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    modifiedAt: 'Hoje 16:51',
    contentHtml: `<div class="max-w-4xl mx-auto p-8 rounded-3xl bg-gradient-to-br from-[#12082b] via-[#1a0f3d] to-[#0d041e] text-white shadow-2xl border border-violet-500/20 font-sans">
  <div class="text-center space-y-3 mb-10">
    <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/20 text-violet-300 text-xs font-bold tracking-wider uppercase border border-violet-400/30">
      ★ A Simple Framework
    </span>
    <h1 class="text-4xl md:text-5xl font-black tracking-tight bg-gradient-to-r from-white via-violet-100 to-emerald-300 bg-clip-text text-transparent">
      3 Pillars of Business Success
    </h1>
    <p class="text-slate-300 text-sm max-w-xl mx-auto">
      Build your foundation for sustainable growth with proven operational frameworks.
    </p>
  </div>

  <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
    <!-- Pillar 1 -->
    <div class="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-violet-400/50 transition-all flex flex-col items-center text-center space-y-3 backdrop-blur-md">
      <div class="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-2xl">
        🎯
      </div>
      <span class="text-[10px] font-black uppercase tracking-wider text-emerald-400">01</span>
      <h3 class="text-xl font-black text-white">Vision</h3>
      <p class="text-xs text-slate-300 leading-relaxed">
        Know where you're headed. Write it down and revisit every quarter with execution metrics.
      </p>
    </div>

    <!-- Pillar 2 -->
    <div class="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-violet-400/50 transition-all flex flex-col items-center text-center space-y-3 backdrop-blur-md">
      <div class="w-14 h-14 rounded-2xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-2xl">
        ⚡
      </div>
      <span class="text-[10px] font-black uppercase tracking-wider text-purple-400">02</span>
      <h3 class="text-xl font-black text-white">Execution</h3>
      <p class="text-xs text-slate-300 leading-relaxed">
        Turn strategy into measurable action. Weekly, not monthly check-ins keep teams synchronized.
      </p>
    </div>

    <!-- Pillar 3 -->
    <div class="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-violet-400/50 transition-all flex flex-col items-center text-center space-y-3 backdrop-blur-md">
      <div class="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-2xl">
        💎
      </div>
      <span class="text-[10px] font-black uppercase tracking-wider text-amber-400">03</span>
      <h3 class="text-xl font-black text-white">Resilience</h3>
      <p class="text-xs text-slate-300 leading-relaxed">
        Adapt and evolve through every challenge — bounce back fast with iterative adjustments.
      </p>
    </div>
  </div>
</div>`,
  },
  {
    id: 'brain-2',
    title: 'CriticalThinking.jsx',
    location: 'Meu Drive · Redação 1000',
    type: 'aula',
    createdBy: 'MudarCurso IA',
    createdAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(),
    modifiedAt: 'Hoje 16:50',
    contentHtml: `<div class="p-8 rounded-3xl bg-slate-900 text-white font-sans max-w-3xl mx-auto border border-violet-500/30">
      <h2 class="text-2xl font-black text-violet-300">Pensamento Crítico & Estruturação de Argumentos</h2>
      <p class="text-sm text-slate-300 mt-2">Como construir repertório legítimo, produtivo e pertinente na redação nota 1000.</p>
    </div>`,
  },
  {
    id: 'brain-3',
    title: 'BaseDeConhecimento.jsx',
    location: 'Meu Drive · Tutoriais',
    type: 'material',
    createdBy: 'Prof. Ronaldo',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
    modifiedAt: 'Ontem 11:17',
  },
  {
    id: 'brain-4',
    title: 'AICourseCreator.jsx',
    location: 'Meu Drive · Templates',
    type: 'apresentacao',
    createdBy: 'Donna IA',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
    modifiedAt: '10 de dez. 11:17',
  },
  {
    id: 'brain-5',
    title: 'WelcomeSurvey.jsx',
    location: 'Meu Drive · Onboarding',
    type: 'quiz',
    createdBy: 'Comunidade MudarCurso',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
    modifiedAt: '10 de dez. 11:17',
  },
]

export function loadBrainItems(lessons: ClassroomLessonRecord[] = []): MagicAuthorBrainItem[] {
  let saved: MagicAuthorBrainItem[] = []
  if (typeof window !== 'undefined') {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) saved = JSON.parse(raw)
    } catch {
      // ignore
    }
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

  const combined = [...saved, ...INITIAL_BRAIN_ITEMS, ...lessonItems]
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
    const existing = loadBrainItems()
    const updated = [item, ...existing.filter((i) => i.id !== item.id)]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.slice(0, 50)))
  } catch {
    // ignore
  }
}

export function deleteBrainItem(itemId: string): void {
  if (typeof window === 'undefined') return
  try {
    const existing = loadBrainItems()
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
