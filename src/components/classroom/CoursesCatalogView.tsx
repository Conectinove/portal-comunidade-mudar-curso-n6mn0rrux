import React, { useMemo, useState } from 'react'
import {
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  GraduationCap,
  Pencil,
  PlayCircle,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Video,
  X,
} from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Surface } from '@/components/community/CommunityUI'
import { cn } from '@/lib/utils'
import { fileUrl } from '@/services/community'
import { Users, Trash2, Play, Eye as EyeIcon } from 'lucide-react'
import { toast } from 'sonner'
import type { ClassroomLessonRecord, LessonProgressRecord, LessonTrack } from '@/types/community'

export interface CoursesCatalogViewProps {
  lessons: ClassroomLessonRecord[]
  progressMap: Map<string, LessonProgressRecord>
  isAdmin: boolean
  updatingId?: string | null
  issuingTrack?: string | null
  certificates?: any[]
  onPlayLesson: (lesson: ClassroomLessonRecord) => void
  onOpenEditModal: (lesson: ClassroomLessonRecord) => void
  onStatusChange: (
    lessonId: string,
    status: 'nao_iniciada' | 'em_andamento' | 'concluida',
  ) => Promise<void> | void
  onIssueCertificate: (
    trackName: string,
    trackLessons: ClassroomLessonRecord[],
  ) => Promise<void> | void
  onSelectTrackView?: (trackName: string) => void
  onDeleteLesson?: (lesson: ClassroomLessonRecord) => Promise<void> | void
  onOpenStudentsModal?: (trackOrCourseId: string, trackOrCourseTitle: string) => void
}

const trackMeta: Record<
  string,
  { emoji: string; colorClass: string; badgeClass: string; borderClass: string }
> = {
  Português: {
    emoji: '📚',
    colorClass: 'from-violet-500 to-indigo-500',
    badgeClass: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    borderClass: 'border-violet-100 dark:border-violet-900/50',
  },
  Matemática: {
    emoji: '📐',
    colorClass: 'from-pink-500 to-rose-500',
    badgeClass: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
    borderClass: 'border-pink-100 dark:border-pink-900/50',
  },
  Redação: {
    emoji: '✍️',
    colorClass: 'from-amber-500 to-orange-500',
    badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    borderClass: 'border-amber-100 dark:border-amber-900/50',
  },
  Informática: {
    emoji: '💻',
    colorClass: 'from-violet-600 via-purple-600 to-pink-500',
    badgeClass: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    borderClass: 'border-violet-100 dark:border-violet-900/50',
  },
  'Metodologia & Rotina': {
    emoji: '🎯',
    colorClass: 'from-purple-600 to-pink-500',
    badgeClass: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
    borderClass: 'border-pink-100 dark:border-pink-900/50',
  },
}

export function CoursesCatalogView({
  lessons,
  progressMap,
  isAdmin,
  updatingId = null,
  issuingTrack = null,
  certificates = [],
  onPlayLesson,
  onOpenEditModal,
  onStatusChange,
  onIssueCertificate,
  onDeleteLesson,
  onOpenStudentsModal,
}: CoursesCatalogViewProps) {
  // Estado para exclusão segura com confirmação
  const [lessonToDelete, setLessonToDelete] = useState<ClassroomLessonRecord | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  // Filtros locais da visão de catálogo
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedTrack, setSelectedTrack] = useState('todas')
  const [statusFilter, setStatusFilter] = useState<
    'todas' | 'em_andamento' | 'concluida' | 'nao_iniciada'
  >('todas')
  const [durationFilter, setDurationFilter] = useState<'todas' | 'ate_15' | '15_30' | 'mais_30'>(
    'todas',
  )

  // Categorias / Trilhas únicas
  const categories = useMemo(() => {
    const list = Array.from(new Set(lessons.map((l) => l.track).filter(Boolean)))
    return list
  }, [lessons])

  // Métricas gerais em tempo real
  const totalLessons = lessons.length
  const completedLessons = useMemo(() => {
    return lessons.filter((l) => progressMap.get(l.id)?.status === 'concluida').length
  }, [lessons, progressMap])

  const inProgressLessons = useMemo(() => {
    return lessons.filter((l) => progressMap.get(l.id)?.status === 'em_andamento').length
  }, [lessons, progressMap])

  const overallProgressPct =
    totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0

  // Filtros combinados
  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      // Trilha / Categoria
      if (selectedTrack !== 'todas' && l.track !== selectedTrack) return false

      // Busca por texto
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim()
        const titleMatch = (l.title || '').toLowerCase().includes(q)
        const descMatch = (l.description || '').toLowerCase().includes(q)
        const trackMatch = (l.track || '').toLowerCase().includes(q)
        if (!titleMatch && !descMatch && !trackMatch) return false
      }

      // Status
      const st = progressMap.get(l.id)?.status || 'nao_iniciada'
      if (statusFilter !== 'todas') {
        if (st !== statusFilter) return false
      }

      // Duração
      const dur = l.duration_minutes || 0
      if (durationFilter === 'ate_15' && dur > 15) return false
      if (durationFilter === '15_30' && (dur < 15 || dur > 30)) return false
      if (durationFilter === 'mais_30' && dur <= 30) return false

      return true
    })
  }, [lessons, selectedTrack, searchQuery, statusFilter, durationFilter, progressMap])

  // Agrupamento por trilha para preservação da visualização organizada
  const lessonsByTrack = useMemo(() => {
    const grouped: Record<string, ClassroomLessonRecord[]> = {}
    for (const l of filteredLessons) {
      const track = l.track || 'Outras'
      if (!grouped[track]) grouped[track] = []
      grouped[track].push(l)
    }
    return grouped
  }, [filteredLessons])

  const hasActiveFilters =
    selectedTrack !== 'todas' ||
    searchQuery.trim().length > 0 ||
    statusFilter !== 'todas' ||
    durationFilter !== 'todas'

  const clearAllFilters = () => {
    setSelectedTrack('todas')
    setSearchQuery('')
    setStatusFilter('todas')
    setDurationFilter('todas')
  }

  return (
    <div className="space-y-4">
      {/* =========================================================
          1. CABEÇALHO EM FAIXA ÚNICA COMPACTA (PADRÃO 0.0.96 / 0.0.97)
          Surface p-3.5 sm:p-4 com gradiente suave violeta→fúcsia,
          estatísticas vivas na mesma linha e pílulas de filtro compactas
          ========================================================= */}
      <Surface className="rounded-2xl border border-violet-200/80 bg-gradient-to-r from-violet-500/10 via-fuchsia-500/5 to-transparent p-3.5 shadow-xs dark:border-violet-900/60 sm:p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Título e estatísticas vivas */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white shadow-xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-black tracking-tight text-foreground truncate">
                  Catálogo Geral de Aulas
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950 px-2 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800 shrink-0">
                  <Sparkles className="h-2.5 w-2.5" /> +20 XP
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-muted-foreground truncate">
                📚 {totalLessons} aulas no catálogo · 🎓 {categories.length} categorias ·{' '}
                <strong className="text-foreground">{completedLessons} dominadas</strong> (
                {overallProgressPct}%)
              </p>
            </div>
          </div>

          {/* Quick Stats Vivos na Mesma Linha */}
          <div className="flex items-center gap-1.5 self-start sm:self-center shrink-0 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-xl bg-violet-50/90 dark:bg-violet-950/60 border border-violet-200/60 dark:border-violet-800 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:text-violet-300 shadow-2xs">
              <span>📚</span> {totalLessons} aulas
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-fuchsia-50/90 dark:bg-fuchsia-950/60 border border-fuchsia-200/60 dark:border-fuchsia-800 px-2.5 py-1 text-[11px] font-bold text-fuchsia-700 dark:text-fuchsia-300 shadow-2xs">
              <span>🎓</span> {categories.length} categorias
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200/60 dark:border-emerald-800 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shadow-2xs">
              <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              {overallProgressPct}% progresso
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-purple-50/90 dark:bg-purple-950/60 border border-purple-200/60 dark:border-purple-800 px-2.5 py-1 text-[11px] font-bold text-purple-700 dark:text-purple-300 shadow-2xs">
              <span>🎨</span> Trilhas Padronizadas
            </span>
          </div>
        </div>

        {/* Barra de Progresso Geral Compacta (h-1.5) */}
        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-muted-foreground">
            <span>Seu Desempenho Geral</span>
            <span className="text-violet-600 dark:text-violet-400">
              {completedLessons}/{totalLessons} concluídas · {overallProgressPct}%
            </span>
          </div>
          <Progress
            value={overallProgressPct}
            className="h-1.5 rounded-full bg-violet-100 dark:bg-violet-950/60 [&>div]:bg-violet-600"
          />
        </div>

        {/* Pílulas de Filtros Compactas (px-3 py-1.5 rounded-xl text-xs font-black) */}
        <div className="flex flex-col gap-2 pt-2 border-t border-violet-100 dark:border-violet-900/50">
          {/* Linha 1: Busca Rápida + Pílulas de Status */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar aula por título, assunto ou categoria..."
                className="h-8 pl-8 pr-7 rounded-xl border-violet-200 bg-background text-xs focus-visible:ring-violet-400 dark:border-violet-800"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Pílulas de Filtro de Status: Todas / Em Andamento / Concluídas */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
              <button
                type="button"
                onClick={() => setStatusFilter('todas')}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 shadow-2xs whitespace-nowrap',
                  statusFilter === 'todas'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                )}
              >
                Todas ({totalLessons}){' '}
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('em_andamento')}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 shadow-2xs whitespace-nowrap',
                  statusFilter === 'em_andamento'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                )}
              >
                <PlayCircle className="h-3 w-3 text-amber-500" />
                Em Andamento ({inProgressLessons}){' '}
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('concluida')}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 shadow-2xs whitespace-nowrap',
                  statusFilter === 'concluida'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                )}
              >
                <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                Concluídas ({completedLessons}){' '}
              </button>

              <button
                type="button"
                onClick={() => setStatusFilter('nao_iniciada')}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black transition-all flex items-center gap-1 shadow-2xs whitespace-nowrap',
                  statusFilter === 'nao_iniciada'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'bg-card border border-violet-200 dark:border-violet-800 text-foreground hover:bg-violet-50 dark:hover:bg-violet-950/40',
                )}
              >
                Não Iniciadas{' '}
              </button>
            </div>
          </div>

          {/* Linha 2: Pílulas de Categorias + Duração */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pt-1">
            {/* Categorias */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedTrack('todas')}
                className={cn(
                  'px-3 py-1 rounded-lg text-[11px] font-black transition-all whitespace-nowrap',
                  selectedTrack === 'todas'
                    ? 'bg-violet-600 text-white shadow-2xs'
                    : 'bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-900/60 text-muted-foreground hover:text-foreground',
                )}
              >
                Todas Categorias
              </button>

              {categories.map((cat) => {
                const count = lessons.filter((l) => l.track === cat).length
                const active = selectedTrack === cat
                const meta = trackMeta[cat] || { emoji: '📖' }
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedTrack(cat)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all flex items-center gap-1 whitespace-nowrap',
                      active
                        ? 'bg-violet-600 text-white shadow-2xs'
                        : 'bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/80 dark:border-violet-900/60 text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span>{meta.emoji}</span>
                    <span>{cat}</span>
                    <span className="opacity-70 text-[10px]">({count})</span>
                  </button>
                )
              })}
            </div>

            {/* Duração & Limpar Filtros */}
            <div className="flex items-center gap-2 self-start lg:self-center shrink-0">
              <div className="flex items-center gap-1 bg-violet-50/80 dark:bg-violet-950/40 p-0.5 rounded-lg border border-violet-200/60 dark:border-violet-900">
                <Clock className="ml-1.5 h-3 w-3 text-violet-500" />
                <button
                  type="button"
                  onClick={() => setDurationFilter('todas')}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[10px] font-bold transition',
                    durationFilter === 'todas'
                      ? 'bg-white text-violet-700 shadow-2xs dark:bg-violet-900 dark:text-white'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Todas
                </button>
                <button
                  type="button"
                  onClick={() => setDurationFilter('ate_15')}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[10px] font-bold transition',
                    durationFilter === 'ate_15'
                      ? 'bg-white text-violet-700 shadow-2xs dark:bg-violet-900 dark:text-white'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  ≤ 15m
                </button>
                <button
                  type="button"
                  onClick={() => setDurationFilter('15_30')}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[10px] font-bold transition',
                    durationFilter === '15_30'
                      ? 'bg-white text-violet-700 shadow-2xs dark:bg-violet-900 dark:text-white'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  15-30m
                </button>
                <button
                  type="button"
                  onClick={() => setDurationFilter('mais_30')}
                  className={cn(
                    'rounded-md px-2 py-0.5 text-[10px] font-bold transition',
                    durationFilter === 'mais_30'
                      ? 'bg-white text-violet-700 shadow-2xs dark:bg-violet-900 dark:text-white'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  30m+
                </button>
              </div>

              {hasActiveFilters && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={clearAllFilters}
                  className="h-7 rounded-lg text-[11px] font-bold text-violet-600 hover:bg-violet-50 dark:text-violet-400 px-2"
                >
                  <RotateCcw className="mr-1 h-3 w-3" />
                  Limpar
                </Button>
              )}
            </div>
          </div>
        </div>
      </Surface>

      {/* =========================================================
          2. ESTADO VAZIO COMPACTO NO PADRÃO DO PORTAL (border-dashed p-6 sm:p-8)
          ========================================================= */}
      {filteredLessons.length === 0 ? (
        <Surface className="p-6 sm:p-8 rounded-2xl border border-dashed border-violet-200 dark:border-violet-800 text-center space-y-2.5">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300">
            <Search className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-black text-foreground">
            Nenhuma aula encontrada com esses filtros
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Nenhuma aula corresponde aos critérios combinados de busca, categoria, duração ou status
            selecionados.
          </p>
          <div className="pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={clearAllFilters}
              className="h-8 rounded-xl border-violet-300 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 text-xs font-bold gap-1.5"
            >
              <RotateCcw className="h-3 w-3" />
              Limpar todos os filtros
            </Button>
          </div>
        </Surface>
      ) : (
        /* =========================================================
            3. GRID DENSO: grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3
            Cards p-3.5 sm:p-4 rounded-2xl border-violet-200/80
            bg-card hover:border-violet-400
            ========================================================= */
        <div className="space-y-6">
          {Object.entries(lessonsByTrack).map(([trackName, trackLessons]) => {
            const meta = trackMeta[trackName] || {
              emoji: '📖',
              colorClass: 'from-violet-500 to-pink-500',
              badgeClass:
                'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
              borderClass: 'border-violet-100 dark:border-violet-900/50',
            }

            const trackCompleted = trackLessons.filter(
              (l) => progressMap.get(l.id)?.status === 'concluida',
            ).length
            const trackPct =
              trackLessons.length > 0 ? Math.round((trackCompleted / trackLessons.length) * 100) : 0

            return (
              <section key={trackName} className="space-y-2.5">
                {/* Faixa compacta do grupo/trilha */}
                <div className="flex items-center justify-between border-b border-violet-100/80 pb-1.5 dark:border-violet-900/40">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xl shrink-0">{meta.emoji}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm sm:text-base font-black tracking-tight text-foreground truncate">
                          {trackName}
                        </h3>
                        <span className="rounded-md bg-violet-100/80 dark:bg-violet-950/60 px-1.5 py-0.2 text-[10px] font-black text-violet-700 dark:text-violet-300">
                          {trackCompleted}/{trackLessons.length}
                        </span>
                      </div>
                      <p className="text-[10px] text-muted-foreground truncate">
                        {trackCompleted} de {trackLessons.length} aulas concluídas ({trackPct}%)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {/* Botão Estudantes da Trilha / Curso */}
                    {onOpenStudentsModal && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          const firstCourseId = trackLessons[0]?.course_id || trackName
                          onOpenStudentsModal(firstCourseId, trackName)
                        }}
                        className="h-7 rounded-xl border-violet-200 dark:border-violet-800 text-[11px] font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 gap-1 px-2.5"
                        title="Ver estudantes matriculados nesta trilha/curso"
                      >
                        <Users className="h-3 w-3" />
                        Estudantes
                      </Button>
                    )}

                    {trackPct === 100 && (
                      <Button
                        size="sm"
                        disabled={issuingTrack === trackName}
                        onClick={() => void onIssueCertificate(trackName, trackLessons)}
                        className="h-7 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-black shadow-xs gap-1 px-2.5"
                      >
                        <Award className="h-3 w-3" />
                        {certificates.some((c) => c.track === trackName)
                          ? 'Certificado (PDF)'
                          : 'Emitir Certificado'}
                      </Button>
                    )}
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[10px] font-extrabold',
                        meta.badgeClass,
                      )}
                    >
                      Trilha Oficial
                    </span>
                  </div>
                </div>

                {/* Grid denso com 1 col mobile, 2 tablet, 3 desktop */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {trackLessons.map((lesson) => {
                    const currentProgress = progressMap.get(lesson.id)
                    const status = currentProgress?.status || 'nao_iniciada'
                    const isCompleted = status === 'concluida'
                    const isInProgress = status === 'em_andamento'
                    const isBusy = updatingId === lesson.id

                    return (
                      <Surface
                        key={lesson.id}
                        className={cn(
                          'group relative flex flex-col justify-between p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 bg-card hover:border-violet-400 shadow-xs',
                          isCompleted
                            ? 'border-emerald-200/90 bg-emerald-50/15 dark:border-emerald-900/40 dark:bg-emerald-950/10'
                            : isInProgress
                              ? 'border-violet-300/90 bg-violet-50/20 dark:border-violet-800 dark:bg-violet-950/20'
                              : 'border-violet-200/80 dark:border-violet-900/60',
                        )}
                      >
                        <div className="space-y-2">
                          {/* Cabeçalho do Card: Ícone/Badge de categoria proporcional (h-8 w-8) + Status + Ações no Hover */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="h-8 w-8 rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-pink-500 text-white flex items-center justify-center text-sm font-black shrink-0 shadow-2xs">
                                {lesson.order || '•'}
                              </span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="soft-badge text-[9px] px-1.5 py-0.2">
                                    #{lesson.order || 1} · {lesson.track}
                                  </span>
                                  {!lesson.published && (
                                    <span className="inline-flex items-center gap-0.5 rounded-md bg-rose-100 px-1.5 py-0.2 text-[9px] font-bold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                                      <EyeOff className="h-2.5 w-2.5" />
                                      Rascunho
                                    </span>
                                  )}
                                </div>
                                {/* Título 1 linha truncate tracking-tight */}
                                <h4
                                  className="mt-0.5 text-xs sm:text-sm font-black tracking-tight text-foreground truncate"
                                  title={lesson.title}
                                >
                                  {lesson.title}
                                </h4>
                              </div>
                            </div>

                            {/* Ações Rápidas no Cabeçalho do Card */}
                            <div className="flex items-center gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                              {/* Botão Prévia da Aula */}
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => onPlayLesson(lesson)}
                                className="h-7 px-2 rounded-lg text-[10px] font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-100/80 dark:hover:bg-violet-900/50 gap-1"
                                title="Prévia da aula no player oficial"
                              >
                                <EyeIcon className="h-3 w-3" />
                                <span className="hidden sm:inline">Prévia</span>
                              </Button>

                              {/* Botão Editar (MagicAuthor/Editor) */}
                              {isAdmin && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => onOpenEditModal(lesson)}
                                  className="h-7 px-2 rounded-lg text-[10px] font-bold text-muted-foreground hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/40 gap-1"
                                  title="Editar aula (MagicAuthor / Propriedades)"
                                >
                                  <Pencil className="h-3 w-3" />
                                  <span className="hidden sm:inline">Editar</span>
                                </Button>
                              )}

                              {/* Botão Excluir Seguro (com confirmação modal) */}
                              {isAdmin && onDeleteLesson && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setLessonToDelete(lesson)
                                    setDeleteDialogOpen(true)
                                  }}
                                  className="h-7 w-7 p-0 rounded-lg text-muted-foreground hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                  title="Excluir aula (com confirmação)"
                                >
                                  <Trash2 className="h-3 w-3 text-rose-500" />
                                </Button>
                              )}
                            </div>
                          </div>

                          {/* Metadados em linha única: X aulas / Y min / nível + XP */}
                          <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground border-y border-violet-100/70 py-1 dark:border-violet-900/40">
                            <span className="flex items-center gap-1 truncate">
                              <Clock className="h-3 w-3 text-violet-500 shrink-0" />
                              {lesson.duration_minutes || 15} min · Nível Prático
                            </span>
                            <span className="flex items-center gap-0.5 text-violet-600 dark:text-violet-400 shrink-0 font-black">
                              <Trophy className="h-3 w-3" />
                              +20 XP
                            </span>
                          </div>

                          {/* Descrição no máximo 1 linha truncada (nada de blocos longos repetitivos) */}
                          <p
                            className="text-[11px] text-muted-foreground truncate leading-relaxed"
                            title={lesson.description}
                          >
                            {lesson.description ||
                              'Assista aos tópicos práticos e domine esta competência essencial.'}
                          </p>
                        </div>

                        {/* Rodapé do Card: Barra de progresso compacta (h-1) + Botões de Ação */}
                        <div className="mt-3 pt-2 border-t border-violet-100/70 dark:border-violet-900/40 space-y-2">
                          {/* Mini barra de progresso h-1 no rodapé com indicador quando tiver progresso real */}
                          <div className="space-y-0.5">
                            <div className="flex items-center justify-between text-[9px] font-bold">
                              <span className="text-muted-foreground">
                                {isCompleted
                                  ? '1/1 concluída · 100%'
                                  : isInProgress
                                    ? 'Em andamento · 50%'
                                    : 'Não iniciada · 0%'}
                              </span>
                              {isCompleted && (
                                <span className="text-emerald-600 dark:text-emerald-400 font-black inline-flex items-center gap-0.5">
                                  <CheckCircle2 className="h-2.5 w-2.5" /> Dominada
                                </span>
                              )}
                            </div>
                            <div className="h-1 w-full rounded-full bg-violet-100/80 dark:bg-violet-950/60 overflow-hidden">
                              <div
                                className={cn(
                                  'h-full transition-all duration-300 rounded-full',
                                  isCompleted
                                    ? 'w-full bg-emerald-500'
                                    : isInProgress
                                      ? 'w-1/2 bg-amber-500'
                                      : 'w-0 bg-transparent',
                                )}
                              />
                            </div>
                          </div>

                          {/* Ações da Aula: Play/Assistir, PDF/Link e Botão Concluir/Iniciar */}
                          <div className="flex items-center justify-between gap-1.5 flex-wrap pt-0.5">
                            <div className="flex items-center gap-1">
                              {/* Botão de assistir / player */}
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => onPlayLesson(lesson)}
                                className="h-7 px-2.5 rounded-lg border-violet-200 text-[11px] font-bold text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 gap-1"
                              >
                                {lesson.video_file || lesson.video_url ? (
                                  <>
                                    <Video className="h-3 w-3 text-violet-600" />
                                    Assistir
                                  </>
                                ) : lesson.pdf_file ? (
                                  <>
                                    <FileText className="h-3 w-3 text-pink-600" />
                                    Material
                                  </>
                                ) : (
                                  <>
                                    <PlayCircle className="h-3 w-3 text-violet-600" />
                                    Acessar
                                  </>
                                )}
                              </Button>

                              {/* Link direto PDF se houver */}
                              {lesson.pdf_file && (
                                <a
                                  href={fileUrl(lesson, lesson.pdf_file)}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-pink-200 bg-pink-50/70 px-2 text-[10px] font-black text-pink-700 hover:bg-pink-100 dark:border-pink-900 dark:bg-pink-950/30 dark:text-pink-300"
                                  title="Baixar PDF"
                                >
                                  <FileText className="h-2.5 w-2.5" />
                                  PDF
                                </a>
                              )}

                              {/* Link externo complementar se houver */}
                              {lesson.material_url && (
                                <a
                                  href={lesson.material_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex h-7 items-center gap-0.5 rounded-lg border border-violet-200 bg-white px-1.5 text-[10px] font-bold text-violet-600 hover:bg-violet-50 dark:border-violet-800 dark:bg-white/5 dark:text-violet-300"
                                  title="Abrir link complementar"
                                >
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              )}
                            </div>

                            {/* Status Toggle / Marcar Concluída */}
                            <div className="flex items-center gap-1 ml-auto">
                              {!isCompleted ? (
                                <>
                                  {!isInProgress && (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={isBusy}
                                      onClick={() => {
                                        void onStatusChange(lesson.id, 'em_andamento')
                                        onPlayLesson(lesson)
                                      }}
                                      className="h-7 px-2.5 rounded-xl border-violet-300 dark:border-violet-700 text-[10px] font-black text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40 gap-1"
                                      title="Iniciar aula no player"
                                    >
                                      <Play className="h-2.5 w-2.5 fill-current" />
                                      Iniciar
                                    </Button>
                                  )}
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => void onStatusChange(lesson.id, 'concluida')}
                                    className="h-7 px-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-[10px] font-black shadow-2xs gap-1"
                                  >
                                    <CheckCircle2 className="h-3 w-3" />
                                    Concluir
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  disabled={isBusy}
                                  onClick={() => void onStatusChange(lesson.id, 'em_andamento')}
                                  className="h-7 px-2 rounded-lg text-[10px] font-bold text-muted-foreground hover:text-foreground gap-1"
                                  title="Revisar aula (voltar para em andamento)"
                                >
                                  <RotateCcw className="h-2.5 w-2.5" />
                                  Revisar
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </Surface>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      )}

      {/* Modal de Confirmação para Excluir Aula — Nunca excluir sem confirmação */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="rounded-3xl max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-black flex items-center gap-2 text-rose-600">
              <Trash2 className="h-5 w-5" />
              Excluir Aula do Catálogo?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground leading-relaxed">
              Você tem certeza de que deseja excluir a aula{' '}
              <strong className="text-foreground">&quot;{lessonToDelete?.title}&quot;</strong>? Esta
              ação removerá o registro e materiais vinculados. Esta operação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel
              disabled={isDeleting}
              onClick={() => {
                setDeleteDialogOpen(false)
                setLessonToDelete(null)
              }}
              className="rounded-xl text-xs font-bold"
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={async () => {
                if (!lessonToDelete || !onDeleteLesson) return
                setIsDeleting(true)
                try {
                  await onDeleteLesson(lessonToDelete)
                  toast.success(`Aula "${lessonToDelete.title}" excluída com sucesso!`)
                  setDeleteDialogOpen(false)
                  setLessonToDelete(null)
                } catch {
                  toast.error('Erro ao excluir aula do catálogo.')
                } finally {
                  setIsDeleting(false)
                }
              }}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black"
            >
              {isDeleting ? 'Excluindo...' : 'Sim, Excluir Aula'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
