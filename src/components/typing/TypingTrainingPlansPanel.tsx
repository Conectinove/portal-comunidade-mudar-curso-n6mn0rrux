// Painel de planos de treino (os MEUS + os compartilhados com a turma) usado
// no dashboard de progresso do Lab de Digitação. Mostra o plano ativo em
// destaque e a lista de planos anteriores encerrados; os da turma entram na
// seção "Planos da turma" (typing_training_plans.shared_with_class).
import { useCallback, useEffect, useState } from 'react'
import { Rocket, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { EmptyState, PortalCard } from '@/components/design/PortalPrimitives'
import {
  fetchMyTrainingPlans,
  fetchSharedTrainingPlans,
  type TrainingPlanWithStats,
} from '@/services/typingTrainingPlanStatsService'

interface Props {
  userId?: string
  refreshKey?: number
  /** Fecha o painel de criação ao clicar em "Criar plano". */
  onCreatePlanClick?: () => void
}

function PlanLine({ plan, shared }: { plan: TrainingPlanWithStats; shared?: boolean }) {
  const targets = [
    plan.targetWpm > 0 ? `${plan.targetWpm} WPM` : null,
    plan.targetAccuracy > 0 ? `${plan.targetAccuracy}% precisão` : null,
  ].filter(Boolean)
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl bg-muted/40 p-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-foreground">{plan.name}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {targets.length > 0 ? `Alvo: ${targets.join(' · ')}` : 'Sem alvo definido'} ·{' '}
          {plan.durationDays} {plan.durationDays === 1 ? 'dia' : 'dias'}
        </p>
        {shared && (
          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-primary">
            <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
            {plan.sharedWithClassName || 'Plano da turma'}
          </p>
        )}
      </div>
      <div className="shrink-0 text-right">
        {plan.active ? (
          <Badge className="bg-primary/10 text-primary" variant="secondary">
            Em andamento
          </Badge>
        ) : (
          <Badge variant="outline">Encerrado</Badge>
        )}
        <p className="mt-1 text-[11px] text-muted-foreground">
          {plan.stats.sessions}{' '}
          {plan.stats.sessions === 1 ? 'treino confiável' : 'treinos confiáveis'}
          {plan.stats.bestWpm > 0 && <> · melhor {plan.stats.bestWpm} WPM</>}
          {plan.stats.bestAccuracy > 0 && <> · {plan.stats.bestAccuracy}% precisão</>}
        </p>
      </div>
    </div>
  )
}

export default function TypingTrainingPlansPanel({ userId, refreshKey, onCreatePlanClick }: Props) {
  const [loading, setLoading] = useState(true)
  const [mine, setMine] = useState<TrainingPlanWithStats[]>([])
  const [shared, setShared] = useState<TrainingPlanWithStats[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    const [myPlans, sharedPlans] = await Promise.all([
      fetchMyTrainingPlans(userId),
      fetchSharedTrainingPlans(userId),
    ])
    setMine(myPlans)
    setShared(sharedPlans)
    setLoading(false)
  }, [userId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  if (!userId) {
    return (
      <EmptyState
        icon={<Rocket className="h-5 w-5" aria-hidden="true" />}
        title="Planos de treino"
        description="Entre na sua conta para criar e acompanhar seus planos de treino."
      />
    )
  }

  if (loading) {
    return (
      <PortalCard className="p-4">
        <div className="animate-pulse space-y-2" role="status" aria-label="Carregando planos…">
          <div className="h-4 w-1/3 rounded bg-muted" />
          <div className="h-10 w-full rounded bg-muted" />
          <div className="h-10 w-full rounded bg-muted" />
        </div>
      </PortalCard>
    )
  }

  if (mine.length === 0 && shared.length === 0) {
    return (
      <EmptyState
        icon={<Rocket className="h-5 w-5" aria-hidden="true" />}
        title="Nenhum plano de treino ainda"
        description="Crie um plano com alvo de WPM e/ou precisão para acompanhar sua evolução dia a dia."
        action={
          onCreatePlanClick ? (
            <button
              type="button"
              onClick={onCreatePlanClick}
              className="rounded-xl bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground hover:bg-primary/90"
            >
              Criar plano
            </button>
          ) : undefined
        }
      />
    )
  }

  return (
    <div className="space-y-3">
      {mine.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Meus planos
          </p>
          {mine.map((p) => (
            <PlanLine key={p.id} plan={p} />
          ))}
        </div>
      )}
      {shared.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Planos da turma
          </p>
          {shared.map((p) => (
            <PlanLine key={p.id} plan={p} shared />
          ))}
        </div>
      )}
    </div>
  )
}

export { PlanLine }
