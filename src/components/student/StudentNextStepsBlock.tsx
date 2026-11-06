import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  ArrowRight,
  Play,
  Target,
  FileCheck2,
  CheckCircle2,
  Lightbulb,
  Clock,
  Compass,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import { listClassroomLessons, listUserLessonProgress } from '@/services/community'
import { getStudentPerformance } from '@/services/studentPerformanceService'

export interface RecommendedStep {
  id: string
  title: string
  description: string
  category: 'aula' | 'meta' | 'atividade' | 'simulado' | 'onboarding'
  actionLabel: string
  actionUrl: string
  priority: 'alta' | 'media' | 'baixa'
  icon: 'play' | 'target' | 'file' | 'compass'
}

interface StudentNextStepsBlockProps {
  onNavigateTab?: (tabId: string) => void
}

export function StudentNextStepsBlock({ onNavigateTab }: StudentNextStepsBlockProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)
  const [steps, setSteps] = useState<RecommendedStep[]>([])
  const [summaryInfo, setSummaryInfo] = useState<{
    pendingLessonsCount: number
    pendingGoalsCount: number
    hasSimulado: boolean
  }>({
    pendingLessonsCount: 0,
    pendingGoalsCount: 0,
    hasSimulado: false,
  })

  useEffect(() => {
    let isMounted = true

    async function loadRealSteps() {
      if (!user) {
        if (isMounted) setLoading(false)
        return
      }

      try {
        const [allLessons, userProgress, perfData] = await Promise.all([
          listClassroomLessons(false).catch(() => []),
          listUserLessonProgress().catch(() => []),
          getStudentPerformance(user.id).catch(() => null),
        ])

        if (!isMounted) return

        const completedSet = new Set(
          userProgress.filter((p) => p.status === 'concluida').map((p) => p.lesson),
        )

        const uncompletedLessons = allLessons
          .filter((l) => !completedSet.has(l.id))
          .sort((a, b) => (a.order || 0) - (b.order || 0))

        const nextLesson = uncompletedLessons[0]
        const pendingGoals = (perfData?.goals || []).filter((g) => !g.completed)
        const nextGoal = pendingGoals[0]

        const realSteps: RecommendedStep[] = []

        // 1. Próxima Aula Real
        if (nextLesson) {
          realSteps.push({
            id: `lesson-${nextLesson.id}`,
            title: nextLesson.title || 'Próxima Aula do Cronograma',
            description: nextLesson.track
              ? `Trilha ${nextLesson.track} • Módulo ${nextLesson.module || 1} • Ganhe +20 XP ao concluir`
              : 'Continue de onde parou para manter sua ofensiva e ganhar XP',
            category: 'aula',
            actionLabel: 'Assistir Aula',
            actionUrl: `/comunidade/sala-de-aula?aula=${nextLesson.id}`,
            priority: 'alta',
            icon: 'play',
          })
        } else if (allLessons.length === 0) {
          realSteps.push({
            id: 'explore-courses',
            title: 'Explorar Catálogo de Cursos',
            description: 'Conheça as formações disponíveis em Informática, Redação e Concursos.',
            category: 'aula',
            actionLabel: 'Abrir Sala de Aula',
            actionUrl: '/comunidade/sala-de-aula',
            priority: 'alta',
            icon: 'play',
          })
        }

        // 2. Meta pendente ou com prazo
        if (nextGoal) {
          realSteps.push({
            id: `goal-${nextGoal.id}`,
            title: `Meta: ${nextGoal.title}`,
            description: nextGoal.hasEvidence
              ? 'Evidência anexada. Verifique o status com o tutor na Jornada.'
              : 'Submeta uma evidência (print, texto ou arquivo) para validação pedagógica.',
            category: 'meta',
            actionLabel: 'Ver na Jornada',
            actionUrl: '/aluno?tab=jornada',
            priority: 'media',
            icon: 'target',
          })
        }

        // 3. Simulado ou Desafio Prático
        const hasQuizAttempts = (perfData?.quizAttemptsCount || 0) > 0
        if (!hasQuizAttempts) {
          realSteps.push({
            id: 'first-simulado',
            title: 'Realizar 1º Simulado Diagnóstico',
            description: 'Meça seu nível de largada para desbloquear recomendações personalizadas.',
            category: 'simulado',
            actionLabel: 'Iniciar Simulado',
            actionUrl: '/aluno?tab=avaliacoes',
            priority: 'media',
            icon: 'file',
          })
        } else {
          // Busca se há sessões no Typing Lab
          const typingSessions = perfData?.typingTotalSessions || 0
          if (typingSessions < 3) {
            realSteps.push({
              id: 'typing-practice',
              title: 'Praticar no Typing Lab',
              description:
                'Aumente sua velocidade de digitação (WPM) com exercícios práticos guiados.',
              category: 'atividade',
              actionLabel: 'Treinar Digitação',
              actionUrl: '/typing-lab',
              priority: 'baixa',
              icon: 'compass',
            })
          }
        }

        // Se ainda faltar passo para completar 3: Onboarding ou Portfólio
        if (realSteps.length < 3) {
          realSteps.push({
            id: 'community-portfolio',
            title: 'Publicar no Portfólio e Conectar com a Turma',
            description:
              'Apresente seus avanços na comunidade e interaja no feed com outros alunos.',
            category: 'onboarding',
            actionLabel: 'Acessar Comunidade',
            actionUrl: '/comunidade',
            priority: 'baixa',
            icon: 'compass',
          })
        }

        if (isMounted) {
          setSteps(realSteps.slice(0, 3))
          setSummaryInfo({
            pendingLessonsCount: uncompletedLessons.length,
            pendingGoalsCount: pendingGoals.length,
            hasSimulado: hasQuizAttempts,
          })
        }
      } catch (err) {
        console.warn('Erro ao carregar próximos passos do aluno:', err)
        if (isMounted) {
          setSteps([
            {
              id: 'fallback-lesson',
              title: 'Retomar Grade de Aulas',
              description: 'Acesse a Sala de Aula para continuar seus módulos em andamento.',
              category: 'aula',
              actionLabel: 'Ir para Aulas',
              actionUrl: '/comunidade/sala-de-aula',
              priority: 'alta',
              icon: 'play',
            },
            {
              id: 'fallback-journey',
              title: 'Acompanhar Minha Jornada',
              description: 'Veja sua trilha de evolução, metas pedagógicas e conquistas.',
              category: 'meta',
              actionLabel: 'Minha Jornada',
              actionUrl: '/aluno?tab=jornada',
              priority: 'media',
              icon: 'target',
            },
            {
              id: 'fallback-community',
              title: 'Participar da Comunidade',
              description: 'Tire dúvidas com professores e colegas no feed de discussões.',
              category: 'onboarding',
              actionLabel: 'Abrir Feed',
              actionUrl: '/comunidade',
              priority: 'baixa',
              icon: 'compass',
            },
          ])
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadRealSteps()
    return () => {
      isMounted = false
    }
  }, [user])

  const renderIcon = (type: RecommendedStep['icon']) => {
    switch (type) {
      case 'play':
        return (
          <Play className="h-4 w-4 fill-violet-600 text-violet-600 dark:fill-violet-400 dark:text-violet-400" />
        )
      case 'target':
        return <Target className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
      case 'file':
        return <FileCheck2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />
      case 'compass':
      default:
        return <Compass className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
    }
  }

  const renderBadge = (
    category: RecommendedStep['category'],
    priority: RecommendedStep['priority'],
  ) => {
    const priorityColor =
      priority === 'alta'
        ? 'border-violet-300 text-violet-700 bg-violet-50 dark:bg-violet-950/60 dark:text-violet-300'
        : priority === 'media'
          ? 'border-emerald-300 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300'
          : 'border-zinc-300 text-zinc-700 bg-zinc-50 dark:bg-zinc-800 dark:text-zinc-300'

    const label =
      category === 'aula'
        ? 'Próxima Aula'
        : category === 'meta'
          ? 'Meta Ativa'
          : category === 'simulado'
            ? 'Simulado'
            : category === 'atividade'
              ? 'Prática'
              : 'Recomendação'

    return (
      <Badge
        variant="outline"
        className={`text-[10px] font-black uppercase tracking-wider ${priorityColor}`}
      >
        {label}
      </Badge>
    )
  }

  const handleActionClick = (url: string) => {
    if (url.startsWith('/aluno?tab=') && onNavigateTab) {
      const match = url.match(/tab=([^&]+)/)
      if (match && match[1]) {
        onNavigateTab(match[1])
        return
      }
    }
    // Para links normais a tag Link cuidará da navegação
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-violet-200/80 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2 mb-4">
          <Skeleton className="h-5 w-5 rounded-md bg-violet-100" />
          <Skeleton className="h-5 w-48 bg-violet-100" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-xl bg-violet-50/60" />
          <Skeleton className="h-16 w-full rounded-xl bg-violet-50/60" />
          <Skeleton className="h-16 w-full rounded-xl bg-violet-50/60" />
        </div>
      </div>
    )
  }

  return (
    <section
      aria-label="Próximos passos recomendados"
      className="rounded-2xl border border-violet-200/90 bg-linear-to-br from-white via-violet-50/20 to-indigo-50/20 p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900/90"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-violet-100 dark:border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 font-bold">
              <Sparkles className="h-4 w-4" />
            </span>
            <h3 className="font-display font-black text-base text-zinc-900 dark:text-white">
              Próximos passos recomendados
            </h3>
            <Badge className="bg-violet-600 text-white font-extrabold text-[10px]">
              {steps.length} sugestões
            </Badge>
          </div>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-1.5">
            <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
            Ações geradas automaticamente a partir do seu histórico de aulas, metas e simulados.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-zinc-600 dark:text-zinc-300">
          <span className="inline-flex items-center gap-1 bg-white dark:bg-zinc-800 px-2.5 py-1 rounded-lg border border-violet-100 dark:border-zinc-700 text-[11px]">
            <Clock className="h-3 w-3 text-violet-600" />
            {summaryInfo.pendingLessonsCount} aulas pendentes
          </span>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {steps.map((step, idx) => {
          const isInternalTab = step.actionUrl.startsWith('/aluno?tab=')
          return (
            <div
              key={step.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-violet-100/90 bg-white p-3.5 shadow-2xs hover:border-violet-300 hover:shadow-xs transition dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 dark:bg-zinc-800 border border-violet-100 dark:border-zinc-700">
                  {renderIcon(step.icon)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <span className="text-[10px] font-black text-violet-700 dark:text-violet-400">
                      Passo {idx + 1}
                    </span>
                    {renderBadge(step.category, step.priority)}
                  </div>
                  <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white truncate">
                    {step.title}
                  </h4>
                  <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                    {step.description}
                  </p>
                </div>
              </div>

              <div className="shrink-0 self-end sm:self-center">
                {isInternalTab ? (
                  <Button
                    size="sm"
                    onClick={() => handleActionClick(step.actionUrl)}
                    className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 rounded-lg shadow-2xs"
                  >
                    <span>{step.actionLabel}</span>
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button
                    asChild
                    size="sm"
                    className="bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs h-8 rounded-lg shadow-2xs"
                  >
                    <Link to={step.actionUrl}>
                      <span>{step.actionLabel}</span>
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
