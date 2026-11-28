/**
 * Cartões de métricas do aluno no /dashboard — números reais do próprio aluno.
 * Consome studentDashboardMetricsService (fontes reais: typing_sessions com o
 * critério de confiabilidade duration_seconds>=5 && correct_chars>0 — NUNCA o
 * campo completed —, lesson_progress → aulas → cursos, posts/curtidas,
 * user_badges → badges, user_typing_goals e prazos do playbook).
 * Respeita hiddenMetricCards da personalização da /central (fallback: tudo visível)
 * e mostra skeletons no carregamento / EmptyState quando não há dado nenhum.
 */
import { useEffect, useMemo, useState } from 'react'
import {
  Award,
  CalendarClock,
  Flame,
  GraduationCap,
  Keyboard,
  MessageCircle,
  Target,
  Zap,
} from 'lucide-react'
import { EmptyState } from '@/components/design/PortalPrimitives'
import {
  getStudentDashboardMetrics,
  type StudentDashboardMetrics,
} from '@/services/studentDashboardMetricsService'
import { cn } from '@/lib/utils'

const METRIC_CARD_CLASS =
  'rounded-2xl border border-violet-100/90 bg-white/80 p-3 shadow-xs transition-colors duration-200 dark:border-violet-900/40 dark:bg-card/80'

const EMPTY_METRICS: StudentDashboardMetrics = {
  streakDays: 0,
  xpTotal: 0,
  typing: { sessions: 0, bestWpm: 0, avgAccuracy: 0 },
  courses: { completedLessons: 0, totalLessons: 0, pct: 0 },
  community: { posts: 0, likes: 0 },
  badges: { count: 0, latestLabel: null },
  goals: { activeGoals: 0, targetWpm: 0, weeklySessions: 0 },
  playbook: { total: 0, pending: 0, nextDueLabel: null },
}

interface StudentMetricsCardsProps {
  studentId?: string
  loading: boolean
  /** ids dos cartões ocultos via painel de personalização da /central */
  hiddenCards?: string[]
}

export function StudentMetricsCards({ studentId, loading, hiddenCards }: StudentMetricsCardsProps) {
  const [metrics, setMetrics] = useState<StudentDashboardMetrics>(EMPTY_METRICS)
  const [metricsLoading, setMetricsLoading] = useState(Boolean(studentId))

  useEffect(() => {
    if (!studentId) {
      setMetricsLoading(false)
      return
    }
    let mounted = true
    getStudentDashboardMetrics(studentId)
      .then((m) => {
        if (mounted) setMetrics(m)
      })
      .catch(() => {
        /* fallback seguro: sem dados, cartões mostram estado vazio */
      })
      .finally(() => {
        if (mounted) setMetricsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [studentId])

  const isHidden = (id: string) => (hiddenCards || []).includes(id)

  const cards = useMemo(
    () => [
      {
        id: 'ofensiva',
        label: 'Ofensiva',
        value: `${metrics.streakDays} dia${metrics.streakDays === 1 ? '' : 's'}`,
        hint: metrics.streakDays > 0 ? 'Estude hoje para manter' : 'Estude hoje para iniciar',
        icon: <Flame className="h-4 w-4" />,
        valueClass: 'text-orange-600 dark:text-orange-400',
      },
      {
        id: 'xp',
        label: 'XP Total',
        value: (metrics.xpTotal || 0).toLocaleString('pt-BR'),
        hint: 'Pontos de gamificação',
        icon: <Zap className="h-4 w-4" />,
        valueClass: 'text-amber-600 dark:text-amber-400',
      },
      {
        id: 'digitacao',
        label: 'Digitação',
        value: metrics.typing.bestWpm > 0 ? `${metrics.typing.bestWpm} WPM` : '—',
        hint:
          metrics.typing.sessions > 0
            ? `${metrics.typing.sessions} sessão(ões) · ${metrics.typing.avgAccuracy}% precisão`
            : 'Faça uma prática no Typing Lab',
        icon: <Keyboard className="h-4 w-4" />,
        valueClass: 'text-violet-600 dark:text-violet-400',
      },
      {
        id: 'cursos',
        label: 'Progresso nos Cursos',
        value: `${metrics.courses.pct}%`,
        hint: `${metrics.courses.completedLessons}/${metrics.courses.totalLessons} aula(s) concluída(s)`,
        icon: <GraduationCap className="h-4 w-4" />,
        valueClass: 'text-indigo-600 dark:text-indigo-400',
      },
      {
        id: 'comunidade',
        label: 'Comunidade',
        value: `${metrics.community.posts}`,
        hint:
          metrics.community.likes > 0
            ? `${metrics.community.likes} curtida(s) recebida(s)`
            : metrics.community.posts > 0
              ? 'Post(s) seu(s) no feed'
              : 'Publique no feed da comunidade',
        icon: <MessageCircle className="h-4 w-4" />,
        valueClass: 'text-emerald-600 dark:text-emerald-400',
      },
      {
        id: 'medalhas',
        label: 'Medalhas',
        value: `${metrics.badges.count}`,
        hint: metrics.badges.latestLabel || 'Complete atividades para ganhar',
        icon: <Award className="h-4 w-4" />,
        valueClass: 'text-amber-600 dark:text-amber-400',
      },
      {
        id: 'metas',
        label: 'Metas de Digitação',
        value: `${metrics.goals.activeGoals}`,
        hint:
          metrics.goals.activeGoals > 0
            ? `Alvo: ${metrics.goals.targetWpm} WPM`
            : 'Defina uma meta no Typing Lab',
        icon: <Target className="h-4 w-4" />,
        valueClass: 'text-rose-600 dark:text-rose-400',
      },
      {
        id: 'playbook',
        label: 'Plano de Ação',
        value: `${metrics.playbook.pending}`,
        hint:
          metrics.playbook.pending > 0
            ? `Pendente(s) · próximo: ${metrics.playbook.nextDueLabel || '—'}`
            : metrics.playbook.total > 0
              ? 'Tudo concluído no plano de 60 dias'
              : 'Sem plano de ação ativo',
        icon: <CalendarClock className="h-4 w-4" />,
        valueClass: 'text-sky-600 dark:text-sky-400',
      },
    ],
    [metrics],
  )

  const visibleCards = cards.filter((c) => !isHidden(c.id))

  const isLoading = loading || metricsLoading
  const hasAnyData =
    metrics.streakDays > 0 ||
    metrics.xpTotal > 0 ||
    metrics.typing.sessions > 0 ||
    metrics.courses.completedLessons > 0 ||
    metrics.community.posts > 0 ||
    metrics.badges.count > 0 ||
    metrics.goals.activeGoals > 0 ||
    metrics.playbook.total > 0

  if (visibleCards.length === 0) {
    return null
  }

  return (
    <section aria-label="Minhas métricas" className="space-y-3">
      <div className="flex items-center gap-2">
        <Zap className="h-4 w-4 text-violet-600 dark:text-violet-400" />
        <h2 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
          Minhas Métricas
        </h2>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visibleCards.map((c) => (
            <div
              key={c.id}
              className={cn(METRIC_CARD_CLASS, 'min-h-[44px] space-y-2')}
              aria-hidden="true"
            >
              <div className="h-3 w-16 animate-pulse rounded-full bg-violet-100 dark:bg-violet-950/50" />
              <div className="h-5 w-12 animate-pulse rounded-full bg-violet-100 dark:bg-violet-950/50" />
              <div className="h-2.5 w-20 animate-pulse rounded-full bg-muted" />
            </div>
          ))}
        </div>
      ) : !hasAnyData ? (
        <EmptyState
          className="rounded-2xl border border-dashed border-violet-200 dark:border-violet-900"
          icon={<Zap className="h-5 w-5" />}
          title="Suas métricas aparecem aqui"
          description="Conclua aulas, pratique digitação e participe do feed para ver seu desempenho em números reais."
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {visibleCards.map((c) => (
            <div key={c.id} className={cn(METRIC_CARD_CLASS, 'min-h-[44px] space-y-1')}>
              <div className="flex items-center gap-1.5 text-violet-600 dark:text-violet-400">
                {c.icon}
                <span className="text-[10px] font-bold uppercase text-muted-foreground">
                  {c.label}
                </span>
              </div>
              <strong className={cn('block text-lg font-black', c.valueClass)}>{c.value}</strong>
              <span className="block text-[10px] text-muted-foreground">{c.hint}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
