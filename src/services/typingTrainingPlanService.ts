// Serviço do PLANO DE TREINO PESSOAL do Lab de Digitação.
// Coleção typing_training_plans (migração 1775000600), dono-only: o aluno cria
// um plano com alvo de WPM e/ou precisão e duração em dias; UMA plano ativo por
// vez. O acompanhamento (dia atual, média da janela do plano vs. alvo) vem das
// sessões REAIS em typing_sessions com o critério de confiabilidade do lab.
import pb from '@/lib/pocketbase/client'

export interface TrainingPlan {
  id: string
  name: string
  targetWpm: number // 0 = sem alvo de WPM
  targetAccuracy: number // 0 = sem alvo de precisão
  durationDays: number
  startedAt: string // ISO
  active: boolean
  completed: boolean
}

export interface TrainingPlanProgress {
  plan: TrainingPlan | null
  /** Dia atual do plano (1..durationDays); null quando já acabou. */
  currentDay: number | null
  daysElapsed: number
  /** Sessões confiáveis dentro da janela do plano. */
  windowSessions: number
  avgWpm: number | null
  bestWpm: number | null
  avgAccuracy: number | null
  wpmOnTrack: boolean | null // null = sem alvo de WPM
  accuracyOnTrack: boolean | null // null = sem alvo de precisão
  /** true quando todos os alvos definidos foram atingidos. */
  targetsMet: boolean
}

const COLLECTION = 'typing_training_plans'

function toPlan(rec: any): TrainingPlan {
  return {
    id: rec.id,
    name: String(rec.name || 'Plano de treino'),
    targetWpm: Math.max(0, Math.round(Number(rec.target_wpm) || 0)),
    targetAccuracy: Math.max(0, Math.round(Number(rec.target_accuracy) || 0)),
    durationDays: Math.max(1, Math.round(Number(rec.duration_days) || 1)),
    startedAt: String(rec.started_at || rec.created || ''),
    active: !!rec.active,
    completed: !!rec.completed,
  }
}

/** Carrega o plano ATIVO do usuário (ou null). Um plano por vez. */
export async function fetchActiveTrainingPlan(userId?: string): Promise<TrainingPlan | null> {
  const uid = userId || pb.authStore.record?.id
  if (!uid) return null
  try {
    const rec = await pb
      .collection(COLLECTION)
      .getFirstListItem(`user = "${uid}" && active = true`, {
        sort: '-created',
        requestKey: null,
      })
    return toPlan(rec)
  } catch {
    return null
  }
}

/** Plano ativo + acompanhamento com as sessões reais da janela do plano. */
export async function fetchTrainingPlanProgress(userId?: string): Promise<TrainingPlanProgress> {
  const uid = userId || pb.authStore.record?.id || ''
  const empty: TrainingPlanProgress = {
    plan: null,
    currentDay: null,
    daysElapsed: 0,
    windowSessions: 0,
    avgWpm: null,
    bestWpm: null,
    avgAccuracy: null,
    wpmOnTrack: null,
    accuracyOnTrack: null,
    targetsMet: false,
  }
  if (!uid) return empty

  const plan = await fetchActiveTrainingPlan(uid)
  if (!plan) return empty

  const start = plan.startedAt ? new Date(plan.startedAt) : null
  if (!start || isNaN(start.getTime())) return { ...empty, plan }

  const now = new Date()
  const daysElapsed = Math.max(0, Math.floor((now.getTime() - start.getTime()) / 86400000))
  const currentDay = Math.min(daysElapsed + 1, plan.durationDays)

  // Sessões confiáveis da janela do plano (do início do plano até agora).
  let sessions: any[] = []
  try {
    const recs = await pb.collection('typing_sessions').getList(1, 500, {
      filter: `user = "${uid}" && created >= "${start.toISOString()}"`,
      sort: '-created',
      fields: 'id,wpm,accuracy,duration_seconds,correct_chars,created',
      requestKey: null,
    })
    sessions = (recs.items || []).filter(
      (s: any) =>
        (s.duration_seconds || 0) >= 5 &&
        (s.correct_chars || 0) > 0 &&
        Math.max(0, Math.round(s.wpm || 0)) > 0,
    )
  } catch {
    sessions = []
  }

  const wpms = sessions.map((s: any) => Math.max(0, Math.round(s.wpm || 0)))
  const accs = sessions.map((s: any) => Math.max(0, Math.round(s.accuracy || 0)))
  const avgWpm = wpms.length ? Math.round(wpms.reduce((a, b) => a + b, 0) / wpms.length) : null
  const bestWpm = wpms.length ? Math.max(...wpms) : null
  const avgAccuracy = accs.length ? Math.round(accs.reduce((a, b) => a + b, 0) / accs.length) : null

  const wpmOnTrack = plan.targetWpm > 0 ? (avgWpm ?? 0) >= plan.targetWpm : null
  const accuracyOnTrack = plan.targetAccuracy > 0 ? (avgAccuracy ?? 0) >= plan.targetAccuracy : null
  const targetsMet =
    (wpmOnTrack === null || wpmOnTrack === true) &&
    (accuracyOnTrack === null || accuracyOnTrack === true)

  return {
    plan,
    currentDay: daysElapsed + 1 > plan.durationDays ? null : currentDay,
    daysElapsed,
    windowSessions: sessions.length,
    avgWpm,
    bestWpm,
    avgAccuracy,
    wpmOnTrack,
    accuracyOnTrack,
    targetsMet,
  }
}

/**
 * Cria um plano novo e DESATIVA o anterior (um plano ativo por vez).
 * O plano começa agora (started_at = agora).
 */
export async function createTrainingPlan(
  userId: string,
  input: { name: string; targetWpm: number; targetAccuracy: number; durationDays: number },
): Promise<{ ok: boolean; error?: string }> {
  if (!userId) return { ok: false, error: 'Faça login para criar um plano de treino.' }
  const name = input.name.trim().slice(0, 80)
  if (!name) return { ok: false, error: 'Dê um nome ao plano.' }
  const targetWpm = Math.round(Number(input.targetWpm) || 0)
  const targetAccuracy = Math.round(Number(input.targetAccuracy) || 0)
  if (targetWpm <= 0 && targetAccuracy <= 0) {
    return { ok: false, error: 'Defina um alvo de WPM e/ou de precisão.' }
  }
  const durationDays = Math.round(Number(input.durationDays) || 0)
  if (durationDays < 1 || durationDays > 365) {
    return { ok: false, error: 'A duração deve ser entre 1 e 365 dias.' }
  }
  try {
    // Encerra o plano ativo anterior (um por vez), sem apagar o histórico dele.
    const previous = await fetchActiveTrainingPlan(userId)
    if (previous) {
      await pb.collection(COLLECTION).update(previous.id, { active: false })
    }
    await pb.collection(COLLECTION).create({
      user: userId,
      name,
      target_wpm: Math.min(targetWpm, 500),
      target_accuracy: Math.min(Math.max(targetAccuracy, 0), 100),
      duration_days: durationDays,
      started_at: new Date().toISOString(),
      active: true,
      completed: false,
    })
    return { ok: true }
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message
    return { ok: false, error: msg || 'Não foi possível criar o plano.' }
  }
}

/** Encerra o plano ativo (sem apagar) — o card volta ao estado vazio. */
export async function finishTrainingPlan(planId: string): Promise<boolean> {
  try {
    await pb.collection(COLLECTION).update(planId, { active: false, completed: true })
    return true
  } catch {
    return false
  }
}
