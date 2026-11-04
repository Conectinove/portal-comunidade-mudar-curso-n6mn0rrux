import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Play,
  PlayCircle,
  Sparkles,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { listClassroomLessons, listUserLessonProgress } from '@/services/community'
import type { ClassroomLessonRecord, LessonProgressRecord } from '@/types/community'
import { cn } from '@/lib/utils'

interface CourseProgressSummary {
  courseTitle: string
  courseIcon: string
  courseCoverUrl?: string
  track: string
  totalLessons: number
  completedLessons: number
  remainingLessons: number
  progressPct: number
  nextLesson: ClassroomLessonRecord
  lastActiveLesson?: ClassroomLessonRecord
}

interface ContinueLearningCardProps {
  customPlannerTitle?: string
  customPlannerBadge?: string
  customPlannerSubtitle?: string
  isEditMode?: boolean
  onUpdatePlannerTitle?: (val: string) => void
  onUpdatePlannerSubtitle?: (val: string) => void
  onUpdatePlannerBadge?: (val: string) => void
}

export function ContinueLearningCard({
  customPlannerTitle,
  customPlannerBadge,
  customPlannerSubtitle,
  isEditMode = false,
  onUpdatePlannerTitle,
  onUpdatePlannerSubtitle,
  onUpdatePlannerBadge,
}: ContinueLearningCardProps = {}) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [hasStartedAny, setHasStartedAny] = useState(false)
  const [activeCourseData, setActiveCourseData] = useState<CourseProgressSummary | null>(null)

  useEffect(() => {
    let isMounted = true

    async function fetchLearningProgress() {
      if (!user) {
        if (isMounted) {
          setLoading(false)
          setHasStartedAny(false)
        }
        return
      }

      try {
        // Busca paralela: aulas publicadas e registros de progresso do aluno logado
        const [allLessons, userProgress] = await Promise.all([
          listClassroomLessons(false),
          listUserLessonProgress(),
        ])

        if (!isMounted) return

        if (!userProgress || userProgress.length === 0) {
          setHasStartedAny(false)
          setLoading(false)
          return
        }

        // Mapeia o progresso por aula
        const progressMap = new Map<string, LessonProgressRecord>()
        userProgress.forEach((p) => {
          if (p.lesson) {
            progressMap.set(p.lesson, p)
          }
        })

        // Encontra aulas que tenham algum progresso (concluída ou em andamento)
        const activeProgressList = userProgress.filter(
          (p) => p.status === 'concluida' || p.status === 'em_andamento',
        )

        if (activeProgressList.length === 0) {
          setHasStartedAny(false)
          setLoading(false)
          return
        }

        // Descobrir qual o curso/trilha mais recentemente interagido
        // userProgress já vem ordenado por -updated do backend
        const mostRecentProgress = userProgress.find((p) =>
          allLessons.some((l) => l.id === p.lesson),
        )

        const mostRecentLesson = mostRecentProgress
          ? allLessons.find((l) => l.id === mostRecentProgress.lesson)
          : null

        // Agrupar por curso/trilha
        // Determinamos a trilha principal ativa (ex: 'Informática', 'Português', etc.)
        const activeTrack =
          mostRecentLesson?.track ||
          (allLessons.find((l) => progressMap.has(l.id))?.track ?? 'Informática')

        // Aulas pertencentes a esse curso / trilha
        const trackLessons = allLessons
          .filter((l) => l.track === activeTrack)
          .sort((a, b) => (a.order || 0) - (b.order || 0))

        const totalInTrack = trackLessons.length || 1
        const completedInTrack = trackLessons.filter(
          (l) => progressMap.get(l.id)?.status === 'concluida',
        ).length

        // Próxima aula a cursar: primeira não-concluída nessa sequência
        // Se todas da trilha estiverem concluídas, pega a última aula ou a primeira para revisão
        const pendingLesson =
          trackLessons.find((l) => progressMap.get(l.id)?.status !== 'concluida') ||
          trackLessons[trackLessons.length - 1] ||
          mostRecentLesson

        if (!pendingLesson) {
          setHasStartedAny(false)
          setLoading(false)
          return
        }

        const remaining = Math.max(0, totalInTrack - completedInTrack)
        const pct = Math.min(100, Math.round((completedInTrack / totalInTrack) * 100))

        // Definir título e ícone amigável por curso/trilha
        let courseTitle = 'Informática Essencial & Metodologia 360'
        let courseIcon = '💻'
        if (activeTrack === 'Português') {
          courseTitle = 'Português & Interpretação de Texto'
          courseIcon = '📖'
        } else if (activeTrack === 'Matemática') {
          courseTitle = 'Matemática & Raciocínio Lógico'
          courseIcon = '📐'
        } else if (activeTrack === 'Redação') {
          courseTitle = 'Redação Nota 1000 & Argumentação'
          courseIcon = '✍️'
        } else if (activeTrack === 'Metodologia & Rotina') {
          courseTitle = 'Metodologia de Estudos & Planner 360'
          courseIcon = '🎯'
        }

        setActiveCourseData({
          courseTitle,
          courseIcon,
          track: activeTrack,
          totalLessons: totalInTrack,
          completedLessons: completedInTrack,
          remainingLessons: remaining,
          progressPct: pct,
          nextLesson: pendingLesson,
          lastActiveLesson: mostRecentLesson || undefined,
        })
        setHasStartedAny(true)
      } catch (err) {
        // Falha silenciosa: o card não quebra a home caso o backend falhe
        console.warn('Erro silencioso ao carregar card de continuar aula:', err)
        setHasStartedAny(false)
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void fetchLearningProgress()

    return () => {
      isMounted = false
    }
  }, [user])

  // Estado de carregamento discreto (skeleton com proporção exata)
  if (loading) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-violet-100/80 bg-white/60 p-4 shadow-xs dark:border-violet-900/30 dark:bg-card/50 sm:p-5">
        <div className="flex animate-pulse items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="h-11 w-11 shrink-0 rounded-xl bg-violet-100 dark:bg-violet-950/60" />
            <div className="space-y-2 min-w-0 flex-1">
              <div className="h-3.5 w-36 rounded bg-violet-100 dark:bg-violet-950/60" />
              <div className="h-4 w-52 max-w-full rounded bg-violet-200/70 dark:bg-violet-900/40" />
            </div>
          </div>
          <div className="hidden h-9 w-32 rounded-xl bg-violet-100 dark:bg-violet-950/60 sm:block" />
        </div>
        <div className="mt-3.5 h-[3px] w-full rounded-full bg-violet-100 dark:bg-violet-950/60" />
      </div>
    )
  }

  // Se o aluno NÃO tem nenhum progresso: renderizar convite "Comece agora" com mesmo padrão visual e player direto
  if (!hasStartedAny || !activeCourseData) {
    return (
      <div className="relative overflow-hidden rounded-2xl border border-violet-200/70 bg-gradient-to-r from-violet-50/90 via-purple-50/70 to-pink-50/90 p-4 shadow-xs transition-all hover:border-violet-300 dark:border-violet-900/40 dark:from-violet-950/20 dark:via-purple-950/20 dark:to-pink-950/20 dark:bg-card/90 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 sm:items-center min-w-0">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#b332dc] via-[#9436ea] to-[#d63384] text-white shadow-xs">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  contentEditable={isEditMode}
                  suppressContentEditableWarning
                  onBlur={(e) =>
                    onUpdatePlannerBadge?.(e.currentTarget.textContent || 'COMECE AGORA')
                  }
                  className={`rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-violet-700 dark:bg-violet-950 dark:text-violet-300 ${
                    isEditMode
                      ? 'ring-1 ring-violet-400 bg-amber-100 text-amber-900 cursor-text'
                      : ''
                  }`}
                >
                  {customPlannerBadge || 'COMECE AGORA'}
                </span>
                <span
                  contentEditable={isEditMode}
                  suppressContentEditableWarning
                  onBlur={(e) =>
                    onUpdatePlannerTitle?.(
                      e.currentTarget.textContent || 'Sala de Aula Planner 360',
                    )
                  }
                  className={`text-[11px] font-bold text-muted-foreground ${
                    isEditMode ? 'ring-1 ring-violet-400 bg-amber-50 cursor-text px-1 rounded' : ''
                  }`}
                >
                  {customPlannerTitle || 'Sala de Aula Planner 360'}
                </span>
              </div>
              <h3 className="mt-0.5 text-sm font-black text-foreground sm:text-base truncate">
                Inicie seus estudos na Comunidade MudarCurso
              </h3>
              <p
                contentEditable={isEditMode}
                suppressContentEditableWarning
                onBlur={(e) => onUpdatePlannerSubtitle?.(e.currentTarget.textContent || '')}
                className={`text-xs text-muted-foreground line-clamp-1 ${
                  isEditMode ? 'ring-1 ring-violet-400 bg-amber-50 cursor-text px-1 rounded' : ''
                }`}
              >
                {customPlannerSubtitle ||
                  'Acesse as aulas em vídeo, apostilas digitais e ganhe +20 XP a cada aula concluída.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            <Button
              asChild
              size="sm"
              className="rounded-xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] text-white font-bold text-xs shadow-xs hover:opacity-95 transition-all"
            >
              <Link to="/comunidade/sala-de-aula">
                <Play className="mr-1.5 h-3.5 w-3.5 fill-white text-white" />
                Explorar Sala de Aula
              </Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const {
    courseTitle,
    courseIcon,
    track,
    totalLessons,
    completedLessons,
    remainingLessons,
    progressPct,
    nextLesson,
  } = activeCourseData

  return (
    <section
      aria-label="Continuar Aula"
      className="relative overflow-hidden rounded-2xl border border-violet-200/90 bg-white/95 p-4 shadow-sm transition-all hover:border-violet-300 hover:shadow-md dark:border-violet-900/50 dark:bg-card/95 sm:p-5"
    >
      {/* Glow de fundo sutil */}
      <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-violet-500/10 blur-2xl dark:bg-violet-500/5" />
      <div className="pointer-events-none absolute -left-8 -bottom-8 h-32 w-32 rounded-full bg-pink-500/10 blur-2xl dark:bg-pink-500/5" />

      <div className="relative z-10 flex flex-col gap-4">
        {/* Cabeçalho superior do card: Curso + Próxima Aula + Botão */}
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 min-w-0">
            {/* Ícone / Capa do curso */}
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#b332dc] via-[#9436ea] to-[#d63384] text-xl shadow-md text-white select-none">
              {courseIcon}
            </div>

            {/* Informações textuais */}
            <div className="min-w-0 space-y-0.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  contentEditable={isEditMode}
                  suppressContentEditableWarning
                  onBlur={(e) =>
                    onUpdatePlannerBadge?.(e.currentTarget.textContent || 'CONTINUAR AULA')
                  }
                  className={`inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-violet-800 dark:bg-violet-950/80 dark:text-violet-300 ${
                    isEditMode
                      ? 'ring-1 ring-violet-400 bg-amber-100 text-amber-900 cursor-text'
                      : ''
                  }`}
                >
                  <PlayCircle className="h-3 w-3 text-violet-600 dark:text-violet-400" />
                  {customPlannerBadge || 'CONTINUAR AULA'}
                </span>
                <span
                  contentEditable={isEditMode}
                  suppressContentEditableWarning
                  onBlur={(e) => onUpdatePlannerTitle?.(e.currentTarget.textContent || courseTitle)}
                  className={`text-[11px] font-bold text-muted-foreground truncate ${
                    isEditMode ? 'ring-1 ring-violet-400 bg-amber-50 cursor-text px-1 rounded' : ''
                  }`}
                >
                  {customPlannerTitle || courseTitle}
                </span>
              </div>

              {/* Título da aula pendente */}
              <h3
                className="text-sm sm:text-base font-black text-foreground truncate leading-snug group cursor-pointer hover:text-violet-600 dark:hover:text-violet-400 transition"
                onClick={() => navigate(`/comunidade/sala-de-aula?aula=${nextLesson.id}`)}
                title={nextLesson.title}
              >
                {nextLesson.title}
              </h3>

              {/* Detalhes de duração e trilha */}
              <p className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-violet-600 dark:text-violet-400">
                  Trilha {track}
                </span>
                <span>•</span>
                <span>Aula #{nextLesson.order || 1}</span>
                {nextLesson.duration_minutes ? (
                  <>
                    <span>•</span>
                    <span>{nextLesson.duration_minutes} min</span>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          {/* Botão Principal de Navegação Direta para a Aula */}
          <div className="flex items-center gap-2 sm:shrink-0 self-start sm:self-center">
            <Button
              asChild
              className="rounded-xl bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] px-4 py-2 text-xs sm:text-sm font-black text-white shadow-md transition-all hover:opacity-95 hover:shadow-lg active:scale-98"
            >
              <Link
                to={`/comunidade/sala-de-aula?aula=${nextLesson.id}`}
                className="inline-flex items-center gap-2"
              >
                <Play className="h-3.5 w-3.5 fill-white text-white" />
                <span>Continuar de onde parei</span>
              </Link>
            </Button>
          </div>
        </div>

        {customPlannerSubtitle && (
          <p
            contentEditable={isEditMode}
            suppressContentEditableWarning
            onBlur={(e) => onUpdatePlannerSubtitle?.(e.currentTarget.textContent || '')}
            className={`text-xs text-muted-foreground ${
              isEditMode ? 'ring-1 ring-violet-400 bg-amber-50 cursor-text px-1 rounded' : ''
            }`}
          >
            {customPlannerSubtitle}
          </p>
        )}

        {/* Rodapé do card: Barra de Progresso Fina (3px) e Métricas */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              <span>
                {completedLessons} de {totalLessons} aulas concluídas
              </span>
            </span>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black text-violet-600 dark:text-violet-400">
                {progressPct}% concluído
              </span>
              <span className="text-muted-foreground/60">•</span>
              <span className="text-[11px] font-bold text-muted-foreground">
                {remainingLessons === 0
                  ? 'Curso 100% finalizado! 🎉'
                  : remainingLessons === 1
                    ? 'falta 1 aula'
                    : `faltam ${remainingLessons} aulas`}
              </span>
            </div>
          </div>

          {/* Barra fina de 3px com gradiente roxo→rosa da identidade visual das versões 0.0.96-0.0.98 */}
          <div
            className="h-[3px] w-full overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950/60"
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progresso de ${progressPct}% no curso ${courseTitle}`}
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#b332dc] via-[#9436ea] to-[#d63384] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  )
}
