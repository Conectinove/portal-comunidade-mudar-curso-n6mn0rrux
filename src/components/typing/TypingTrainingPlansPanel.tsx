// Painel "Planos da turma" do Lab de Digitação: os planos que COLEGAS das
// turmas em que o aluno está matriculado compartilharam (typing_training_plans.
// shared_with_class — migração 1775000606, leitura via @collection.enrollments,
// padrão da 0503). Só renderiza algo para quem é matriculado em turma — o
// serviço devolve [] sem matrícula e a seção some. Compartilhar (escolher a
// turma) fica na seção "Estatísticas por plano" (TypingTrainingPlanStatsSection),
// junto dos planos de cada um — aqui é só leitura.
import { useCallback, useEffect, useState } from 'react'
import { Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { PortalCard } from '@/components/design/PortalPrimitives'
import {
  fetchSharedTrainingPlans,
  type PlanStats,
  type TrainingPlanWithStats,
} from '@/services/typingTrainingPlanStatsService'

interface Props {
  userId?: string
  refreshKey?: number
}

function StatsInline({ stats }: { stats: PlanStats }) {
  if (stats.sessions === 0) {
    return (
      <p className="mt-1 text-[11px] italic text-muted-foreground">
        Sem treinos ainda — treine no lab para este plano acumular estatísticas.
      </p>
    )
  }
  return (
    <p className="mt-1 text-[11px] text-muted-foreground">
      {stats.sessions} {stats.sessions === 1 ? 'treino confiável' : 'treinos confiáveis'}
      {stats.bestWpm > 0 && <> · melhor {stats.bestWpm} WPM</>}
      {stats.bestAccuracy > 0 && <> · {stats.bestAccuracy}% precisão</>}
      {stats.daysMet > 0 && (
        <>
          {' '}
          · {stats.daysMet} {stats.daysMet === 1 ? 'dia' : 'dias'}
        </>
      )}
    </p>
  )
}

function PlanLine({ plan, userId }: { plan: TrainingPlanWithStats; userId?: string }) {
  const targets = [
    plan.targetWpm > 0 ? `${plan.targetWpm} WPM` : null,
    plan.targetAccuracy > 0 ? `${plan.targetAccuracy}% precisão` : null,
  ].filter(Boolean)
  const isOwner = !!userId && plan.userId === userId
  return (
    <div className="rounded-xl bg-muted/40 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-foreground">{plan.name}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {targets.length > 0 ? `Alvo: ${targets.join(' · ')}` : 'Sem alvo definido'} ·{' '}
            {plan.durationDays} {plan.durationDays === 1 ? 'dia' : 'dias'}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-primary">
            <Users className="h-3 w-3 shrink-0" aria-hidden="true" />
            {plan.sharedWithClassName || 'Plano da turma'}
            {!isOwner && plan.ownerName ? ` · por ${plan.ownerName}` : ''}
            {isOwner ? ' · compartilhado por você' : ''}
          </p>
        </div>
        {plan.active ? (
          <Badge className="shrink-0 bg-primary/10 text-primary" variant="secondary">
            Em andamento
          </Badge>
        ) : (
          <Badge variant="outline" className="shrink-0">
            Encerrado
          </Badge>
        )}
      </div>

      <StatsInline stats={plan.stats} />
    </div>
  )
}

export default function TypingTrainingPlansPanel({ userId, refreshKey }: Props) {
  const [loading, setLoading] = useState(true)
  const [shared, setShared] = useState<TrainingPlanWithStats[]>([])
  const [enrolled, setEnrolled] = useState(true)

  const load = useCallback(async () => {
    if (!userId) {
      setShared([])
      setEnrolled(false)
      setLoading(false)
      return
    }
    setLoading(true)
    // fetchSharedTrainingPlans consulta enrollments primeiro: sem matrícula em
    // turma devolve [] — e é exatamente o sinal de "não matriculado".
    const sharedPlans = await fetchSharedTrainingPlans(userId)
    setShared(sharedPlans)
    setEnrolled(sharedPlans.length > 0 ? true : await hasEnrollment(userId))
    setLoading(false)
  }, [userId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  // Sem login, ou sem matrícula em turma: o painel some — o card de plano
  // pessoal acima já cobre quem não tem turma.
  if (!userId || (!loading && !enrolled)) return null

  if (loading) {
    return (
      <PortalCard className="p-4">
        <div
          className="animate-pulse space-y-2"
          role="status"
          aria-label="Carregando planos da turma…"
        >
          <div className="h-4 w-1/3 rounded bg-muted" />
          <div className="h-10 w-full rounded bg-muted" />
          <div className="h-10 w-full rounded bg-muted" />
        </div>
      </PortalCard>
    )
  }

  return (
    <PortalCard className="p-4" aria-label="Planos da turma">
      <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Users className="h-4 w-4 text-primary" aria-hidden="true" />
        Planos da turma
      </h3>

      {shared.length === 0 ? (
        <p className="mt-2 text-[11px] text-muted-foreground">
          Nenhum plano compartilhado com suas turmas ainda — quando um colega compartilhar o plano
          de treino dele, ele aparece aqui.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {shared.map((p) => (
            <PlanLine key={p.id} plan={p} userId={userId} />
          ))}
        </div>
      )}
    </PortalCard>
  )
}

/** Há matrícula em alguma turma? (enrollments — padrao da 0503) */
async function hasEnrollment(userId: string): Promise<boolean> {
  const { default: pb } = await import('@/lib/pocketbase/client')
  try {
    const res = await pb.collection('enrollments').getList(1, 1, {
      filter: `student = "${userId}" && class != ""`,
      requestKey: null,
    })
    return res.totalItems > 0
  } catch {
    return false
  }
}
