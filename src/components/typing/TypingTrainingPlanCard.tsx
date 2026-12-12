// FRENTE 4 — Card do PLANO DE TREINO PESSOAL do Lab de Digitação.
// O aluno cria um plano com alvo de WPM e/ou precisão e duração em dias
// (typing_training_plans, dono-only, migração 1775000600; um plano ativo por
// vez). O card mostra dia atual do plano, WPM/precisão da janela do plano vs.
// o alvo e progresso — complementa (não sobrescreve) o gráfico de evolução.
import { useCallback, useEffect, useState } from 'react'
import { Flag, Rocket } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'
import { EmptyState, PortalCard } from '@/components/design/PortalPrimitives'
import {
  createTrainingPlan,
  fetchTrainingPlanProgress,
  finishTrainingPlan,
} from '@/services/typingTrainingPlanService'

interface Props {
  userId?: string
  refreshKey?: number
}

const EMPTY_FORM = { name: '', targetWpm: '', targetAccuracy: '', durationDays: '30' }

export default function TypingTrainingPlanCard({ userId, refreshKey }: Props) {
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState<Awaited<
    ReturnType<typeof fetchTrainingPlanProgress>
  > | null>(null)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    const data = await fetchTrainingPlanProgress(userId)
    setProgress(data)
    setLoading(false)
  }, [userId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  const handleCreate = async () => {
    if (!userId) return
    setSaving(true)
    setError(null)
    const res = await createTrainingPlan(userId, {
      name: form.name,
      targetWpm: Number(form.targetWpm) || 0,
      targetAccuracy: Number(form.targetAccuracy) || 0,
      durationDays: Number(form.durationDays) || 0,
    })
    setSaving(false)
    if (!res.ok) {
      setError(res.error || 'Não foi possível criar o plano.')
      return
    }
    setCreating(false)
    setForm(EMPTY_FORM)
    void load()
  }

  const handleFinish = async () => {
    if (!progress?.plan) return
    await finishTrainingPlan(progress.plan.id)
    void load()
  }

  if (loading) {
    return (
      <PortalCard className="p-4">
        <div
          className="animate-pulse space-y-2"
          role="status"
          aria-label="Carregando plano de treino…"
        >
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
        icon={<Rocket className="h-5 w-5" aria-hidden="true" />}
        title="Plano de treino"
        description="Entre na sua conta para criar seu plano pessoal de treino."
      />
    )
  }

  // Estado vazio: convida a criar o plano.
  if (!progress?.plan) {
    return (
      <>
        <EmptyState
          icon={<Rocket className="h-5 w-5" aria-hidden="true" />}
          title="Crie seu plano de treino"
          description="Defina um alvo de WPM e/ou precisão, escolha a duração em dias e acompanhe sua evolução até a meta."
          action={
            <Button size="sm" onClick={() => setCreating(true)} className="rounded-xl">
              <Rocket className="mr-1 h-4 w-4" aria-hidden="true" />
              Criar plano
            </Button>
          }
        />
        {creating && (
          <PortalCard className="mt-3 p-4">
            <h3 className="text-sm font-bold text-foreground">Novo plano de treino</h3>
            <div className="mt-3 space-y-3">
              <div>
                <Label htmlFor="plan-name" className="text-xs font-semibold">
                  Nome do plano
                </Label>
                <Input
                  id="plan-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Ex.: Chegar a 60 WPM"
                  maxLength={80}
                  className="mt-1.5 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="plan-wpm" className="text-xs font-semibold">
                    WPM alvo (opcional)
                  </Label>
                  <Input
                    id="plan-wpm"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={500}
                    value={form.targetWpm}
                    onChange={(e) => setForm((f) => ({ ...f, targetWpm: e.target.value }))}
                    className="mt-1.5 rounded-xl"
                  />
                </div>
                <div>
                  <Label htmlFor="plan-acc" className="text-xs font-semibold">
                    Precisão alvo % (opcional)
                  </Label>
                  <Input
                    id="plan-acc"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={100}
                    value={form.targetAccuracy}
                    onChange={(e) => setForm((f) => ({ ...f, targetAccuracy: e.target.value }))}
                    className="mt-1.5 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="plan-days" className="text-xs font-semibold">
                  Duração (dias)
                </Label>
                <Input
                  id="plan-days"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={365}
                  value={form.durationDays}
                  onChange={(e) => setForm((f) => ({ ...f, durationDays: e.target.value }))}
                  className="mt-1.5 rounded-xl"
                />
              </div>
              {error && (
                <p className="text-xs font-semibold text-destructive" role="alert">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <Button size="sm" onClick={handleCreate} disabled={saving} className="rounded-xl">
                  {saving ? 'Criando…' : 'Criar plano'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setCreating(false)
                    setError(null)
                  }}
                  className="rounded-xl"
                >
                  Cancelar
                </Button>
              </div>
            </div>
          </PortalCard>
        )}
      </>
    )
  }

  const {
    plan,
    currentDay,
    daysElapsed,
    windowSessions,
    avgWpm,
    avgAccuracy,
    wpmOnTrack,
    accuracyOnTrack,
    targetsMet,
  } = progress
  const dayPct = Math.min(100, Math.round((daysElapsed / plan.durationDays) * 100))

  return (
    <PortalCard className="p-4" aria-label="Plano de treino pessoal">
      <div className="flex items-start justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Rocket className="h-4 w-4 text-primary" aria-hidden="true" />
          {plan.name}
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleFinish}
          className="h-7 rounded-lg px-2 text-xs text-muted-foreground hover:text-destructive"
        >
          Encerrar
        </Button>
      </div>

      <p className="mt-1 text-xs text-muted-foreground">
        {currentDay != null ? (
          <>
            Dia <span className="font-bold text-foreground">{currentDay}</span> de{' '}
            {plan.durationDays} · {windowSessions}{' '}
            {windowSessions === 1 ? 'treino no plano' : 'treinos no plano'}
          </>
        ) : (
          <>Plano encerrado — {plan.durationDays} dias completos.</>
        )}
      </p>

      <div
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuenow={dayPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progresso do plano: dia ${currentDay ?? plan.durationDays} de ${plan.durationDays}`}
      >
        <div
          className={cn('h-full rounded-full', targetsMet ? 'bg-emerald-500' : 'bg-primary')}
          style={{ width: `${Math.max(2, dayPct)}%` }}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {plan.targetWpm > 0 && (
          <div className="rounded-xl bg-muted/50 p-2">
            <p className="text-[11px] font-semibold text-muted-foreground">
              WPM alvo: {plan.targetWpm}
            </p>
            <p className="text-lg font-black text-foreground">{avgWpm ?? '—'}</p>
            <p
              className={cn(
                'text-[11px] font-bold',
                wpmOnTrack == null
                  ? 'text-muted-foreground'
                  : wpmOnTrack
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-orange-600 dark:text-orange-400',
              )}
            >
              {wpmOnTrack == null
                ? 'Sem treinos confiáveis ainda'
                : wpmOnTrack
                  ? 'Alvo de WPM atingido ✓'
                  : `Faltam ${Math.max(1, plan.targetWpm - (avgWpm ?? 0))} WPM`}
            </p>
          </div>
        )}
        {plan.targetAccuracy > 0 && (
          <div className="rounded-xl bg-muted/50 p-2">
            <p className="text-[11px] font-semibold text-muted-foreground">
              Precisão alvo: {plan.targetAccuracy}%
            </p>
            <p className="text-lg font-black text-foreground">
              {avgAccuracy != null ? `${avgAccuracy}%` : '—'}
            </p>
            <p
              className={cn(
                'text-[11px] font-bold',
                accuracyOnTrack == null
                  ? 'text-muted-foreground'
                  : accuracyOnTrack
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-orange-600 dark:text-orange-400',
              )}
            >
              {accuracyOnTrack == null
                ? 'Sem treinos confiáveis ainda'
                : accuracyOnTrack
                  ? 'Alvo de precisão atingido ✓'
                  : `Faltam ${Math.max(1, plan.targetAccuracy - (avgAccuracy ?? 0))}%`}
            </p>
          </div>
        )}
      </div>

      {windowSessions === 0 && (
        <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
          <Flag className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Treine no lab para alimentar o plano — só treinos com pelo menos 5 segundos e alguns
          caracteres corretos entram na conta.
        </p>
      )}
    </PortalCard>
  )
}
