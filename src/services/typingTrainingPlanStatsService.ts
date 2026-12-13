// Estatísticas por PLANO DE TREINO + compartilhamento com a turma.
// Para cada plano do aluno, agrega as sessões feitas SOB aquele plano
// (typing_sessions criadas a partir de started_at do plano, mesma fonte
// confiável do ranking: duration>=5 && correct_chars>0 && wpm>0) — treinos,
// melhor WPM, melhor precisão e dias cumpridos (dias distintos com ≥1 sessão
// confiável). Compartilhar grava shared_with_class (migração 1775000606) e a
// leitura amplia para a turma via @collection.enrollments (padrão 0503).
import pb from '@/lib/pocketbase/client'
import type { TrainingPlan } from '@/services/typingTrainingPlanService'

export interface PlanStats {
  /** Sessões confiáveis feitas dentro da janela do plano. */
  sessions: number
  bestWpm: number
  bestAccuracy: number
  /** Dias distintos com pelo menos 1 sessão confiável. */
  daysMet: number
}

export interface TrainingPlanWithStats {
  id: string
  name: string
  targetWpm: number
  targetAccuracy: number
  durationDays: number
  startedAt: string
  active: boolean
  completed: boolean
  /** Id do dono (para distinguir "meus" dos "da turma"). */
  userId: string
  ownerName?: string
  sharedWithClassId?: string
  sharedWithClassName?: string
  stats: PlanStats
}

/** Sessões confiáveis do usuário dentro da janela [since, agora]. */
async function fetchReliableSessionsSince(uid: string, since: string): Promise<any[]> {
  const pageSize = 200
  const filter = `user = "${uid}" && created >= "${since}"`
  try {
    const first = await pb.collection('typing_sessions').getList(1, pageSize, {
      filter,
      sort: '-created',
      fields: 'id,wpm,accuracy,duration_seconds,correct_chars,created',
      requestKey: null,
    })
    const out: any[] = [...(first.items || [])]
    const pages = Math.ceil(first.totalItems / pageSize)
    for (let page = 2; page <= Math.min(pages, 10); page++) {
      const res = await pb.collection('typing_sessions').getList(page, pageSize, {
        filter,
        sort: '-created',
        fields: 'id,wpm,accuracy,duration_seconds,correct_chars,created',
        requestKey: null,
      })
      out.push(...(res.items || []))
    }
    return out.filter(
      (s) =>
        (s.duration_seconds || 0) >= 5 &&
        (s.correct_chars || 0) > 0 &&
        Math.max(0, Math.round(s.wpm || 0)) > 0,
    )
  } catch (err) {
    console.error('Erro ao buscar sessões para estatísticas de plano:', err)
    return []
  }
}

function aggregate(sessions: any[]): PlanStats {
  const days = new Set<string>()
  let sessions_ = 0
  let bestWpm = 0
  let bestAccuracy = 0
  for (const s of sessions) {
    sessions_ += 1
    bestWpm = Math.max(bestWpm, Math.max(0, Math.round(s.wpm || 0)))
    bestAccuracy = Math.max(bestAccuracy, Math.max(0, Math.round(s.accuracy || 0)))
    const d = String(s.created || '').slice(0, 10)
    if (d.length === 10) days.add(d)
  }
  return { sessions: sessions_, bestWpm, bestAccuracy, daysMet: days.size }
}

function mapPlan(rec: any): TrainingPlanWithStats {
  const base = {
    id: rec.id,
    name: String(rec.name || 'Plano de treino'),
    targetWpm: Math.max(0, Math.round(Number(rec.target_wpm) || 0)),
    targetAccuracy: Math.max(0, Math.round(Number(rec.target_accuracy) || 0)),
    durationDays: Math.max(1, Math.round(Number(rec.duration_days) || 1)),
    startedAt: String(rec.started_at || rec.created || ''),
    active: !!rec.active,
    completed: !!rec.completed,
    userId: String(rec.user || ''),
    ownerName: rec.expand?.user?.name || rec.expand?.user?.username || undefined,
    sharedWithClassId: rec.shared_with_class || undefined,
    sharedWithClassName: rec.expand?.shared_with_class?.name || undefined,
  }
  return { ...base, stats: { sessions: 0, bestWpm: 0, bestAccuracy: 0, daysMet: 0 } }
}

/** Lista os planos do PRÓPRIO usuário (ordenados do mais novo ao mais antigo). */
export async function fetchMyTrainingPlans(userId?: string): Promise<TrainingPlanWithStats[]> {
  const uid = userId || pb.authStore.record?.id
  if (!uid) return []
  try {
    const res = await pb.collection('typing_training_plans').getFullList({
      filter: `user = "${uid}"`,
      sort: '-started_at,-created',
      expand: 'user,shared_with_class',
      requestKey: null,
    })
    const plans = (res.items || []).map(mapPlan)
    return await attachStats(plans, uid)
  } catch (err) {
    console.error('Erro ao listar planos de treino:', err)
    return []
  }
}

/** Lista os planos compartilhados com uma turma em que o usuário está matriculado. */
export async function fetchSharedTrainingPlans(userId?: string): Promise<TrainingPlanWithStats[]> {
  const uid = userId || pb.authStore.record?.id
  if (!uid) return []
  try {
    const enrollRes = await pb.collection('enrollments').getFullList({
      filter: `student = "${uid}" && class != ""`,
      requestKey: null,
    })
    const classIds = Array.from(
      new Set((enrollRes.items || []).map((e: any) => e.class).filter(Boolean)),
    )
    if (classIds.length === 0) return []
    const res = await pb.collection('typing_training_plans').getFullList({
      filter: classIds.map((id) => `shared_with_class = "${id}"`).join(' || '),
      sort: '-started_at,-created',
      expand: 'user,shared_with_class',
      requestKey: null,
    })
    return (res.items || []).map(mapPlan)
  } catch (err) {
    console.error('Erro ao listar planos da turma:', err)
    return []
  }
}

/**
 * Agrega as sessões confiáveis de cada plano (da janela do plano em diante).
 * Planos sem sessão mantêm stats zerados — o card exibe "sem treinos ainda".
 */
export async function attachStats(
  plans: TrainingPlanWithStats[],
  fallbackUser?: string,
): Promise<TrainingPlanWithStats[]> {
  const byOwner = new Map<string, TrainingPlanWithStats[]>()
  for (const p of plans) {
    const owner = p.userId || fallbackUser || ''
    if (!owner) continue
    const arr = byOwner.get(owner) || []
    arr.push(p)
    byOwner.set(owner, arr)
  }
  // Uma busca por dono cobre a janela mais antiga; cada plano filtra por started_at.
  for (const [owner, group] of byOwner.entries()) {
    const oldest = group.reduce((acc, p) => (!acc || p.startedAt < acc ? p.startedAt : acc), '')
    if (!oldest) continue
    const sessions = await fetchReliableSessionsSince(owner, oldest)
    for (const p of group) {
      const start = p.startedAt ? new Date(p.startedAt).getTime() : NaN
      const inWindow = isNaN(start)
        ? sessions
        : sessions.filter((s) => new Date(s.created).getTime() >= start)
      p.stats = aggregate(inWindow)
    }
  }
  return plans
}

/**
 * Marca/desmarca a turma com a qual o plano é compartilhado (dono-only).
 * Passe null para parar de compartilhar.
 */
export async function setTrainingPlanShare(
  planId: string,
  classId: string | null,
): Promise<boolean> {
  try {
    await pb
      .collection('typing_training_plans')
      .update(planId, { shared_with_class: classId }, { requestKey: null })
    return true
  } catch (err) {
    console.error('Erro ao compartilhar plano com a turma:', err)
    return false
  }
}

/** Estatísticas de UM plano específico (usado no card de plano ativo). */
export async function fetchTrainingPlanStats(
  plan: TrainingPlan,
  userId?: string,
): Promise<PlanStats> {
  const uid = userId || pb.authStore.record?.id
  if (!uid || !plan.startedAt) return { sessions: 0, bestWpm: 0, bestAccuracy: 0, daysMet: 0 }
  const sessions = await fetchReliableSessionsSince(uid, plan.startedAt)
  return aggregate(sessions)
}
