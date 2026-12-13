// Dashboard de progresso do Lab de Digitação: consolida as métricas que já
// existem espalhadas pela página (sessões confiáveis, WPM médio/melhor,
// precisão, ofensiva de dias, progresso da meta diária de hoje e do plano
// ativo). O gráfico de evolução do WPM continua sendo o TypingWpmEvolutionCard
// (renderizado logo abaixo) — este dashboard NÃO o duplica.
import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  CalendarCheck,
  Flame,
  Gauge,
  Target,
  Timer,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { EmptyState, PortalCard } from '@/components/design/PortalPrimitives'
import { cn } from '@/lib/utils'
import {
  listUserTypingSessions,
  type TypingSessionRecord,
  type DailyGoalProgress,
} from '@/services/labTypingSessions'
import {
  fetchTrainingPlanProgress,
  type TrainingPlanProgress,
} from '@/services/typingTrainingPlanService'

interface Props {
  userId?: string
  refreshKey?: number
}

interface Consolidated {
  sessions: number
  avgWpm: number | null
  bestWpm: number | null
  avgAccuracy: number | null
  bestAccuracy: number | null
  /** Tendência simples: WPM médio dos últimos 5 treinos vs. os 5 anteriores. */
  wpmTrend: number | null
  totalMinutes: number | null
}

const RELIABLE_MIN_DURATION = 5

function consolidate(sessions: TypingSessionRecord[]): Consolidated {
  const reliable = sessions.filter(
    (s) =>
      (s.duration_seconds || 0) >= RELIABLE_MIN_DURATION &&
      (s.correct_chars || 0) > 0 &&
      (s.wpm || 0) > 0 &&
      (s.wpm || 0) <= 250,
  )
  if (reliable.length === 0) {
    return {
      sessions: 0,
      avgWpm: null,
      bestWpm: null,
      avgAccuracy: null,
      bestAccuracy: null,
      wpmTrend: null,
      totalMinutes: null,
    }
  }
  const wpms = reliable.map((s) => Math.max(0, Math.round(s.wpm || 0)))
  const accs = reliable.map((s) => Math.max(0, Math.round(s.accuracy || 0)))
  const avg = (arr: number[]) => Math.round(arr.reduce((a, b) => a + b, 0) / arr.length)
  const recent = wpms.slice(0, 5)
  const previous = wpms.slice(5, 10)
  const wpmTrend = previous.length > 0 ? Math.round(avg(recent) - avg(previous)) : null
  const totalSeconds = reliable.reduce((acc, s) => acc + (s.duration_seconds || 0), 0)
  return {
    sessions: reliable.length,
    avgWpm: avg(wpms),
    bestWpm: Math.max(...wpms),
    avgAccuracy: avg(accs),
    bestAccuracy: Math.max(...accs),
    wpmTrend,
    totalMinutes: Math.round(totalSeconds / 60),
  }
}

function MetricTile({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint?: string
  tone?: 'up' | 'down'
}) {
  return (
    <div className="rounded-xl bg-muted/50 p-3">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-xl font-black leading-none text-foreground">{value}</p>
      {hint && (
        <p
          className={cn(
            'mt-1 text-[11px] font-bold',
            tone === 'up'
              ? 'text-emerald-600 dark:text-emerald-400'
              : tone === 'down'
                ? 'text-orange-600 dark:text-orange-400'
                : 'text-muted-foreground',
          )}
        >
          {hint}
        </p>
      )}
    </div>
  )
}

export default function TypingProgressDashboard({ userId, refreshKey }: Props) {
  const [loading, setLoading] = useState(true)
  const [consolidated, setConsolidated] = useState<Consolidated | null>(null)
  const [dailyGoal, setDailyGoal] = useState<DailyGoalProgress | null>(null)
  const [plan, setPlan] = useState<TrainingPlanProgress | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const [sessions, goal, planProgress] = await Promise.all([
      listUserTypingSessions(userId, 200),
      userId ? calculateDailyGoalsFor(userId) : Promise.resolve(null),
      fetchTrainingPlanProgress(userId),
    ])
    setConsolidated(consolidate(sessions))
    setDailyGoal(goal)
    setPlan(planProgress)
    setLoading(false)
  }, [userId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  if (loading) {
    return (
      <PortalCard className="p-4">
        <div
          className="animate-pulse space-y-3"
          role="status"
          aria-label="Carregando dashboard de progresso…"
        >
          <div className="h-4 w-1/3 rounded bg-muted" />
          <div className="h-16 w-full rounded bg-muted" />
          <div className="h-16 w-full rounded bg-muted" />
        </div>
      </PortalCard>
    )
  }

  // Estado vazio honesto: aluno sem nenhuma sessão — nada de zeros inventados.
  if (!consolidated || consolidated.sessions === 0) {
    return (
      <PortalCard className="p-4" aria-label="Dashboard de progresso">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
          Dashboard de progresso
        </h3>
        <EmptyState
          icon={<TrendingUp className="h-5 w-5" aria-hidden="true" />}
          title="Sem treinos confiáveis ainda"
          description="Conclua seu primeiro treino no lab (pelo menos 5 segundos) para o dashboard começar a acompanhar sua evolução."
        />
      </PortalCard>
    )
  }

  const goalPct =
    dailyGoal && dailyGoal.targetSessions > 0
      ? Math.min(
          100,
          Math.round((dailyGoal.sessionsCompletedToday / dailyGoal.targetSessions) * 100),
        )
      : null
  const planLabel =
    plan?.plan && plan.currentDay != null
      ? `Dia ${plan.currentDay} de ${plan.plan.durationDays} · ${plan.windowSessions} treinos no plano`
      : null

  return (
    <PortalCard className="p-4" aria-label="Dashboard de progresso">
      <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
        Dashboard de progresso
      </h3>

      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <MetricTile
          icon={<Gauge className="h-3.5 w-3.5" aria-hidden="true" />}
          label="WPM médio"
          value={consolidated.avgWpm != null ? String(consolidated.avgWpm) : '—'}
          hint={
            consolidated.wpmTrend != null && consolidated.wpmTrend !== 0
              ? `${consolidated.wpmTrend > 0 ? '▲' : '▼'} ${Math.abs(consolidated.wpmTrend)} vs. anteriores`
              : undefined
          }
          tone={
            consolidated.wpmTrend != null ? (consolidated.wpmTrend > 0 ? 'up' : 'down') : undefined
          }
        />
        <MetricTile
          icon={<Trophy className="h-3.5 w-3.5" aria-hidden="true" />}
          label="Melhor WPM"
          value={consolidated.bestWpm != null ? String(consolidated.bestWpm) : '—'}
        />
        <MetricTile
          icon={<Target className="h-3.5 w-3.5" aria-hidden="true" />}
          label="Precisão média"
          value={consolidated.avgAccuracy != null ? `${consolidated.avgAccuracy}%` : '—'}
          hint={
            consolidated.bestAccuracy != null ? `melhor ${consolidated.bestAccuracy}%` : undefined
          }
        />
        <MetricTile
          icon={<Flame className="h-3.5 w-3.5" aria-hidden="true" />}
          label="Ofensiva"
          value={`${dailyGoal?.currentStreakDays ?? 0} ${dailyGoal?.currentStreakDays === 1 ? 'dia' : 'dias'}`}
        />
      </div>

      <div className="mt-3 space-y-2">
        {goalPct != null && (
          <div className="rounded-xl bg-muted/50 p-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Meta de hoje: {dailyGoal?.sessionsCompletedToday ?? 0} de{' '}
                {dailyGoal?.targetSessions ?? 0} treinos
              </span>
              <span
                className={cn(
                  'font-bold',
                  dailyGoal?.sessionsDone ? 'text-emerald-600 dark:text-emerald-400' : '',
                )}
              >
                {goalPct}%
              </span>
            </div>
            <Progress value={goalPct} className="mt-1.5 h-1.5" />
          </div>
        )}
        {planLabel && plan?.plan && (
          <div className="rounded-xl bg-muted/50 p-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                Plano: {plan.plan.name}
              </span>
              {plan.targetsMet && (
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  Alvos atingidos ✓
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-foreground">{planLabel}</p>
          </div>
        )}
      </div>

      <p className="mt-3 text-[11px] text-muted-foreground">
        {consolidated.sessions}{' '}
        {consolidated.sessions === 1 ? 'treino confiável' : 'treinos confiáveis'}
        {consolidated.totalMinutes != null && consolidated.totalMinutes > 0 && (
          <> · {consolidated.totalMinutes} min no total</>
        )}{' '}
        · o gráfico de evolução do WPM está logo abaixo.
      </p>
    </PortalCard>
  )
}

// Wrapper local: a ofensiva do dashboard segue a mesma fonte de cálculo usada
// pelo card de meta diária (labTypingSessions.calculateDailyGoals) — sessões
// dos últimos 50 treinos do usuário.
async function calculateDailyGoalsFor(userId: string) {
  const { calculateDailyGoals } = await import('@/services/labTypingSessions')
  return calculateDailyGoals(userId)
}
