// Estatísticas por PLANO DE TREINO do Lab de Digitação — usa o serviço
// typingTrainingPlanStatsService (critério de confiabilidade do lab:
// duration>=5 && correct_chars>0 && wpm>0). Para cada plano do aluno mostra
// treinos confiáveis, melhor WPM, melhor precisão e dias treinados, com estado
// vazio honesto quando o plano nunca foi treinado. É aqui que o dono
// COMPARTILHA o plano com uma das turmas em que está matriculado
// (typing_training_plans.shared_with_class, migração 1775000606) — a leitura
// dos planos compartilhados pelos COLEGAS é o painel "Planos da turma"
// (TypingTrainingPlansPanel), renderizado logo abaixo.
import { useCallback, useEffect, useState } from 'react'
import { BarChart3 } from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Badge } from '@/components/ui/badge'
import { EmptyState, PortalCard } from '@/components/design/PortalPrimitives'
import {
  fetchMyTrainingPlans,
  setTrainingPlanShare,
  type TrainingPlanWithStats,
} from '@/services/typingTrainingPlanStatsService'

interface Props {
  userId?: string
  refreshKey?: number
}

interface ClassOption {
  id: string
  name: string
}

/** Turmas em que o aluno está matriculado (enrollments, padrão 0503). */
async function listMyClasses(userId: string): Promise<ClassOption[]> {
  try {
    const res = await pb.collection('enrollments').getFullList({
      filter: `student = "${userId}" && class != ""`,
      expand: 'class',
      requestKey: null,
    })
    const out: ClassOption[] = []
    const seen = new Set<string>()
    for (const e of res.items || []) {
      const cls = (e as { expand?: { class?: { id?: string; name?: string } } }).expand?.class
      if (cls?.id && !seen.has(cls.id)) {
        seen.add(cls.id)
        out.push({ id: cls.id, name: String(cls.name || 'Turma') })
      }
    }
    return out
  } catch {
    return []
  }
}

function StatCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/60 p-2 text-center">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-black text-foreground">{value}</p>
    </div>
  )
}

function PlanStatsRow({
  plan,
  isOwner,
  classes = [],
  onShare,
  sharing = false,
}: {
  plan: TrainingPlanWithStats
  isOwner: boolean
  classes?: ClassOption[]
  onShare?: (planId: string, classId: string | null) => void
  sharing?: boolean
}) {
  const { stats } = plan
  const hasTraining = stats.sessions > 0
  const selectId = `share-plan-${plan.id}`
  return (
    <div className="rounded-xl bg-muted/40 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-foreground">{plan.name}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {plan.durationDays} {plan.durationDays === 1 ? 'dia' : 'dias'}
            {!isOwner && plan.ownerName ? ` · por ${plan.ownerName}` : ''}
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

      {hasTraining ? (
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatCell label="Treinos" value={String(stats.sessions)} />
          <StatCell label="Melhor WPM" value={stats.bestWpm > 0 ? String(stats.bestWpm) : '—'} />
          <StatCell
            label="Precisão"
            value={stats.bestAccuracy > 0 ? `${stats.bestAccuracy}%` : '—'}
          />
          <StatCell label="Dias" value={String(stats.daysMet)} />
        </div>
      ) : (
        <p className="mt-2 text-[11px] italic text-muted-foreground">
          Sem treinos ainda — conclua treinos no lab (pelo menos 5 segundos) para este plano começar
          a acumular estatísticas.
        </p>
      )}

      {isOwner && onShare && (
        <div className="mt-2 flex items-center gap-2">
          <label
            htmlFor={selectId}
            className="shrink-0 text-[11px] font-semibold text-muted-foreground"
          >
            Compartilhar com a turma
          </label>
          <select
            id={selectId}
            value={plan.sharedWithClassId || ''}
            disabled={sharing}
            onChange={(e) => onShare(plan.id, e.target.value || null)}
            className="min-w-0 flex-1 rounded-lg border border-input bg-background px-2 py-1 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="">Não compartilhar</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {sharing && (
            <span className="shrink-0 text-[11px] text-muted-foreground" role="status">
              Salvando…
            </span>
          )}
        </div>
      )}
    </div>
  )
}

export default function TypingTrainingPlanStatsSection({ userId, refreshKey }: Props) {
  const [loading, setLoading] = useState(true)
  const [mine, setMine] = useState<TrainingPlanWithStats[]>([])
  const [shared, setShared] = useState<TrainingPlanWithStats[]>([])
  const [classes, setClasses] = useState<ClassOption[]>([])
  const [sharingId, setSharingId] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!userId) {
      setMine([])
      setShared([])
      setClasses([])
      setLoading(false)
      return
    }
    setLoading(true)
    const [myPlans, sharedPlans, myClasses] = await Promise.all([
      fetchMyTrainingPlans(userId),
      fetchSharedTrainingPlans(userId),
      listMyClasses(userId),
    ])
    setMine(myPlans)
    setShared(sharedPlans)
    setClasses(myClasses)
    setLoading(false)
  }, [userId])

  useEffect(() => {
    void load()
  }, [load, refreshKey])

  const handleShare = async (planId: string, classId: string | null) => {
    setSharingId(planId)
    const ok = await setTrainingPlanShare(planId, classId)
    setSharingId(null)
    if (ok) void load()
  }

  // Sem login a seção some — o painel de planos acima já cobre o estado
  // "entre na sua conta" e evita aviso duplicado na sidebar.
  if (!userId) return null

  if (loading) {
    return (
      <PortalCard className="p-4">
        <div
          className="animate-pulse space-y-2"
          role="status"
          aria-label="Carregando estatísticas por plano…"
        >
          <div className="h-4 w-1/3 rounded bg-muted" />
          <div className="h-12 w-full rounded bg-muted" />
          <div className="h-12 w-full rounded bg-muted" />
        </div>
      </PortalCard>
    )
  }

  if (mine.length === 0 && shared.length === 0) {
    return (
      <PortalCard className="p-4" aria-label="Estatísticas por plano">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
          Estatísticas por plano
        </h3>
        <EmptyState
          icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
          title="Nenhum plano para medir"
          description="Crie um plano de treino para ver aqui, um por um, os treinos confiáveis, o melhor WPM e a precisão de cada plano."
        />
      </PortalCard>
    )
  }

  return (
    <PortalCard className="p-4" aria-label="Estatísticas por plano">
      <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
        <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
        Estatísticas por plano
      </h3>

      <div className="mt-3 space-y-3">
        {mine.map((p) => (
          <PlanStatsRow
            key={p.id}
            plan={p}
            isOwner
            classes={classes}
            onShare={handleShare}
            sharing={sharingId === p.id}
          />
        ))}

        {shared.length > 0 && (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Planos da turma
            </p>
            {shared.map((p) => (
              <PlanStatsRow key={p.id} plan={p} isOwner={false} />
            ))}
          </div>
        )}
      </div>
    </PortalCard>
  )
}
