// FRENTE 1 — Card da META DIÁRIA de treino do Lab de Digitação.
// O aluno escolhe nº de treinos/dia OU minutos/dia; o card mostra o progresso
// de hoje ("2 de 3 treinos" / "10 de 15 min"), a ofensiva de dias consecutivos
// e os últimos dias como histórico simples. Config em typing_daily_goals
// (dono-only, migração 1775000600); progresso derivado das sessões reais.
import { useCallback, useEffect, useState } from 'react'
import { CalendarCheck, Flame, Target, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { EmptyState, PortalCard } from '@/components/design/PortalPrimitives'
import {
  deleteDailyGoal,
  fetchDailyGoalProgress,
  saveDailyGoalConfig,
  type DailyGoalType,
} from '@/services/typingDailyGoalsService'

interface Props {
  userId?: string
  /** Incrementa a cada sessão salva no lab — força o recálculo. */
  refreshKey?: number
}

function fmtMin(min: number): string {
  const rounded = Math.round(min * 10) / 10
  return rounded % 1 === 0 ? String(Math.round(rounded)) : rounded.toFixed(1)
}

function dayLabel(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1, d || 1)
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  if (dt.getTime() === hoje.getTime()) return 'Hoje'
  const ontem = new Date(hoje)
  ontem.setDate(ontem.getDate() - 1)
  if (dt.getTime() === ontem.getTime()) return 'Ontem'
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
}

export default function TypingDailyGoalCard({ userId, refreshKey }: Props) {
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState<Awaited<
    ReturnType<typeof fetchDailyGoalProgress>
  > | null>(null)
  const [editing, setEditing] = useState(false)
  const [type, setType] = useState<DailyGoalType>('sessions')
  const [target, setTarget] = useState('3')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const data = await fetchDailyGoalProgress(userId)
    setProgress(data)
    if (data.goal) {
      setType(data.goal.type)
      setTarget(String(data.goal.target))
    }
    setLoading(false)
  }, [userId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  const handleSave = async () => {
    if (!userId) return
    setSaving(true)
    setError(null)
    const res = await saveDailyGoalConfig(userId, type, Number(target))
    setSaving(false)
    if (!res.ok) {
      setError(res.error || 'Não foi possível salvar a meta.')
      return
    }
    setEditing(false)
    void load()
  }

  const handleDelete = async () => {
    if (!progress?.goal) return
    await deleteDailyGoal(progress.goal.id)
    setProgress(null)
    void load()
  }

  if (loading) {
    return (
      <PortalCard className="p-4">
        <div className="animate-pulse space-y-2" role="status" aria-label="Carregando meta diária…">
          <div className="h-4 w-1/2 rounded bg-muted" />
          <div className="h-3 w-2/3 rounded bg-muted" />
          <div className="h-2 w-full rounded bg-muted" />
        </div>
      </PortalCard>
    )
  }

  if (!userId) {
    return (
      <EmptyState
        icon={<Target className="h-5 w-5" aria-hidden="true" />}
        title="Meta diária"
        description="Entre na sua conta para definir sua meta diária de treino."
      />
    )
  }

  // Estado vazio: convida a definir a meta.
  if (!progress?.goal) {
    return (
      <EmptyState
        icon={<CalendarCheck className="h-5 w-5" aria-hidden="true" />}
        title="Defina sua meta diária"
        description="Escolha quantos treinos ou quantos minutos por dia você quer treinar e acompanhe seu progresso."
        action={
          <Button size="sm" onClick={() => setEditing(true)} className="rounded-xl">
            <Target className="mr-1 h-4 w-4" aria-hidden="true" />
            Definir meta
          </Button>
        }
      >
        {editing ? null : null}
      </EmptyState>
    )
  }

  const { goal, today, recentDays, streak, doneToday } = progress
  const doneValue = goal.type === 'sessions' ? (today?.sessions ?? 0) : fmtMin(today?.minutes ?? 0)
  const goalLabel = goal.type === 'sessions' ? 'treinos' : 'min'
  const pct = Math.min(100, Math.round(((Number(doneValue) || 0) / goal.target) * 100))

  return (
    <PortalCard className="p-4" aria-label="Meta diária de treino">
      <div className="flex items-start justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <CalendarCheck className="h-4 w-4 text-primary" aria-hidden="true" />
          Meta diária
        </h3>
        <div className="flex items-center gap-1">
          {streak > 0 && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2 py-0.5 text-xs font-bold text-orange-600 dark:text-orange-400"
              title={`${streak} ${streak === 1 ? 'dia consecutivo' : 'dias consecutivos'} batendo a meta`}
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {streak}
            </span>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setEditing((v) => !v)}
            className="h-7 rounded-lg px-2 text-xs"
          >
            {editing ? 'Cancelar' : 'Editar'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDelete}
            className="h-7 w-7 rounded-lg p-0 text-muted-foreground hover:text-destructive"
            aria-label="Remover meta diária"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {editing ? (
        <div className="mt-3 space-y-3">
          <div>
            <Label className="text-xs font-semibold">Contar por</Label>
            <div className="mt-1.5 flex gap-2">
              {(['sessions', 'minutes'] as DailyGoalType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  aria-pressed={type === t}
                  className={cn(
                    'flex-1 rounded-xl border px-3 py-1.5 text-xs font-bold transition',
                    type === t
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-muted-foreground hover:bg-muted/60',
                  )}
                >
                  {t === 'sessions' ? 'Treinos por dia' : 'Minutos por dia'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label htmlFor="daily-goal-target" className="text-xs font-semibold">
              {type === 'sessions' ? 'Treinos por dia' : 'Minutos por dia'}
            </Label>
            <Input
              id="daily-goal-target"
              type="number"
              inputMode="numeric"
              min={1}
              max={type === 'sessions' ? 100 : 500}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className="mt-1.5 rounded-xl"
            />
          </div>
          {error && (
            <p className="text-xs font-semibold text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button size="sm" onClick={handleSave} disabled={saving} className="rounded-xl">
            {saving ? 'Salvando…' : 'Salvar meta'}
          </Button>
        </div>
      ) : (
        <>
          <p className="mt-2 text-2xl font-black leading-none text-foreground">
            {doneValue}
            <span className="text-sm font-bold text-muted-foreground">
              {' '}
              de {goal.target} {goalLabel}
            </span>
          </p>
          <div
            className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Progresso da meta diária: ${pct}%`}
          >
            <div
              className={cn(
                'h-full rounded-full transition-all',
                doneToday ? 'bg-emerald-500' : 'bg-primary',
              )}
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {doneToday
              ? 'Meta de hoje concluída. Muito bem!'
              : goal.type === 'sessions'
                ? `Faltam ${Math.max(1, goal.target - (today?.sessions ?? 0))} treino(s) hoje.`
                : `Faltam ${fmtMin(Math.max(0, goal.target - (today?.minutes ?? 0)))} min hoje.`}
          </p>
        </>
      )}

      {recentDays.length > 0 && !editing && (
        <div className="mt-4 border-t pt-3">
          <p className="text-xs font-bold text-muted-foreground">Últimos dias</p>
          <ul className="mt-2 space-y-1.5">
            {recentDays.map((d) => {
              const val = goal.type === 'sessions' ? d.sessions : fmtMin(d.minutes)
              const hit =
                goal.type === 'sessions' ? d.sessions >= goal.target : d.minutes >= goal.target
              return (
                <li key={d.day} className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{dayLabel(d.day)}</span>
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        'font-semibold',
                        hit ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground',
                      )}
                    >
                      {val} {goalLabel}
                    </span>
                    {hit && (
                      <span className="rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                        ✓
                      </span>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </PortalCard>
  )
}
