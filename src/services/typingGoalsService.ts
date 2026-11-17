import pb from '@/lib/pocketbase/client'

/**
 * Serviço de metas pessoais de digitação do /typing-lab.
 * Coleção user_typing_goals (mig 0206): campos em SNAKE_CASE no banco
 * (target_wpm, target_accuracy, daily_minutes, weekly_sessions, active, achieved, achieved_at).
 * Este serviço expõe tudo em camelCase e faz o mapeamento nas duas direções.
 */

export interface UserTypingGoal {
  id: string
  user: string
  targetWpm: number
  targetAccuracy: number
  dailyMinutes: number
  weeklySessions: number
  active: boolean
  achieved: boolean
  achievedAt: string
  /** Alias de achievedAt (compatibilidade com consumidores antigos). */
  reachedAt: string
  updated: string
}

export interface SaveTypingGoalInput {
  targetWpm?: number
  targetAccuracy?: number
  dailyMinutes?: number
  weeklySessions?: number
  active?: boolean
}

export const WPM_GOAL_PRESETS = [40, 60, 80] as const

/** Alias mantido para os consumidores (TypingLab, DashboardAluno). */
export type TypingGoalData = UserTypingGoal

export interface TypingGoalProgress {
  targetWpm: number
  currentWpm: number
  progressPct: number
  reached: boolean
}

/** Comparação completa meta x desempenho real (consumida pelo DashboardAluno). */
export interface TypingGoalProgressComparison {
  wpmProgressPct: number
  accuracyProgressPct: number
  minutesProgressPct: number
  sessionsProgressPct: number
  overallProgressPct: number
  isWpmAchieved: boolean
  isAccuracyAchieved: boolean
  isOverallAchieved: boolean
}

export interface TypingGoalPerformanceInput {
  bestWpm: number
  avgWpm: number
  avgAccuracy: number
  minutesToday: number
  sessionsThisWeek: number
  totalSessions: number
}

/**
 * Compara a meta do aluno com o desempenho real (DashboardAluno, frente 3).
 * Pura: não grava nada.
 */
export function computeTypingGoalProgressComparison(
  goal: TypingGoalData | null | undefined,
  perf: TypingGoalPerformanceInput,
): TypingGoalProgressComparison {
  const targetWpm = goal?.targetWpm || 0
  const targetAccuracy = goal?.targetAccuracy || 0
  const targetMinutes = goal?.dailyMinutes || 0
  const targetSessions = goal?.weeklySessions || 0

  const pct = (current: number, target: number) =>
    target > 0 ? Math.max(0, Math.min(100, Math.round((current / target) * 100))) : 0

  const wpmProgressPct = pct(perf.bestWpm || perf.avgWpm || 0, targetWpm)
  const accuracyProgressPct = pct(perf.avgAccuracy || 0, targetAccuracy)
  const minutesProgressPct = pct(perf.minutesToday || 0, targetMinutes)
  const sessionsProgressPct = pct(perf.sessionsThisWeek || 0, targetSessions)

  const isWpmAchieved = targetWpm > 0 && (perf.bestWpm || perf.avgWpm || 0) >= targetWpm
  const isAccuracyAchieved = targetAccuracy > 0 && (perf.avgAccuracy || 0) >= targetAccuracy
  const parts = [
    wpmProgressPct,
    accuracyProgressPct,
    minutesProgressPct,
    sessionsProgressPct,
  ].filter((p) => p > 0)
  const overallProgressPct = parts.length
    ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length)
    : 0

  return {
    wpmProgressPct,
    accuracyProgressPct,
    minutesProgressPct,
    sessionsProgressPct,
    overallProgressPct,
    isWpmAchieved,
    isAccuracyAchieved,
    isOverallAchieved: isWpmAchieved && isAccuracyAchieved,
  }
}

interface RawTypingGoalRecord {
  id: string
  user: string
  target_wpm?: number
  target_accuracy?: number
  daily_minutes?: number
  weekly_sessions?: number
  active?: boolean
  achieved?: boolean
  achieved_at?: string
  updated?: string
  [key: string]: unknown
}

/** Mapeia o registro snake_case do banco para o formato camelCase exposto. */
function mapGoalRecord(rec: RawTypingGoalRecord): UserTypingGoal {
  const achievedAt = rec.achieved_at || ''
  return {
    id: rec.id,
    user: rec.user,
    targetWpm: Number(rec.target_wpm || 0),
    targetAccuracy: Number(rec.target_accuracy || 0),
    dailyMinutes: Number(rec.daily_minutes || 0),
    weeklySessions: Number(rec.weekly_sessions || 0),
    active: Boolean(rec.active),
    achieved: Boolean(rec.achieved),
    achievedAt,
    reachedAt: achievedAt,
    updated: rec.updated || '',
  }
}

/**
 * Calcula o progresso de uma meta de WPM a partir de um resultado de teste.
 * Idempotente e pura: não grava nada (gravar é papel de markGoalReachedIfNeeded).
 */
export function evaluateTypingGoalProgress(
  goal: TypingGoalData | null | undefined,
  currentWpm: number,
): TypingGoalProgress {
  const targetWpm = goal?.targetWpm ?? 0
  if (!targetWpm || targetWpm <= 0) {
    return { targetWpm: 0, currentWpm, progressPct: 0, reached: false }
  }
  const progressPct = Math.max(0, Math.min(100, Math.round((currentWpm / targetWpm) * 100)))
  return {
    targetWpm,
    currentWpm,
    progressPct,
    reached: currentWpm >= targetWpm || Boolean(goal?.reachedAt),
  }
}

export async function getUserTypingGoal(userId: string): Promise<UserTypingGoal | null> {
  if (!userId) return null
  try {
    const rec = (await pb
      .collection('user_typing_goals')
      .getFirstListItem(`user="${userId}"`, { requestKey: null })) as unknown as RawTypingGoalRecord
    return mapGoalRecord(rec)
  } catch {
    return null
  }
}

/**
 * Salva a meta do aluno.
 * Aceita apenas um número (targetWpm — usado pelo TypingWpmGoalCard) ou um objeto
 * completo (usado pelo TypingGoalModal).
 */
export async function saveUserTypingGoal(
  userId: string,
  input: number | SaveTypingGoalInput,
): Promise<UserTypingGoal> {
  const patchRaw: Record<string, unknown> = typeof input === 'number' ? { target_wpm: input } : {}

  if (typeof input !== 'number') {
    if (input.targetWpm !== undefined) patchRaw.target_wpm = Math.round(input.targetWpm)
    if (input.targetAccuracy !== undefined)
      patchRaw.target_accuracy = Math.round(input.targetAccuracy)
    if (input.dailyMinutes !== undefined) patchRaw.daily_minutes = Math.round(input.dailyMinutes)
    if (input.weeklySessions !== undefined)
      patchRaw.weekly_sessions = Math.round(input.weeklySessions)
    if (input.active !== undefined) patchRaw.active = Boolean(input.active)
  }

  const existing = await getUserTypingGoal(userId)
  if (existing) {
    // Subiu a meta de WPM: reseta a comemoração
    const newWpm = Number(patchRaw.target_wpm ?? existing.targetWpm)
    if (existing.achievedAt && newWpm > existing.targetWpm) {
      patchRaw.achieved_at = ''
      patchRaw.achieved = false
    }
    await pb.collection('user_typing_goals').update(existing.id, patchRaw)
    const updated = await getUserTypingGoal(userId)
    return updated || ({ ...existing, ...patchRaw } as unknown as UserTypingGoal)
  }

  const createPayload: Record<string, unknown> = {
    user: userId,
    target_wpm: 55,
    target_accuracy: 95,
    daily_minutes: 15,
    weekly_sessions: 5,
    active: true,
    ...patchRaw,
  }
  await pb.collection('user_typing_goals').create(createPayload)
  const created = await getUserTypingGoal(userId)
  if (created) return created
  // fallback: reconstrói a partir do payload gravado
  return {
    id: '',
    user: userId,
    targetWpm: Number(createPayload.target_wpm || 0),
    targetAccuracy: Number(createPayload.target_accuracy || 0),
    dailyMinutes: Number(createPayload.daily_minutes || 0),
    weeklySessions: Number(createPayload.weekly_sessions || 0),
    active: Boolean(createPayload.active),
    achieved: false,
    achievedAt: '',
    reachedAt: '',
    updated: '',
  }
}

/** Marca a meta de WPM como atingida (uma única vez por meta atual). Idempotente. */
export async function markGoalReachedIfNeeded(userId: string, wpm: number): Promise<boolean> {
  const goal = await getUserTypingGoal(userId)
  if (!goal || !goal.targetWpm) return false
  if (goal.achievedAt) return false
  if (wpm < goal.targetWpm) return false
  const nowIso = new Date().toISOString()
  await pb.collection('user_typing_goals').update(goal.id, {
    achieved_at: nowIso,
    achieved: true,
  })
  return true
}
