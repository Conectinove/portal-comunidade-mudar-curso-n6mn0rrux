import pb from '@/lib/pocketbase/client'

export interface TypingGoalData {
  id?: string
  userId: string
  targetWpm: number // Ex: 60 WPM
  targetAccuracy: number // Ex: 95%
  dailyMinutes: number // Ex: 15 min/dia
  weeklySessions: number // Ex: 5 sessões/semana
  active: boolean
  achieved: boolean
  achievedAt?: string
}

export interface TypingGoalProgressComparison {
  goal: TypingGoalData | null
  // Valores atuais do aluno
  currentBestWpm: number
  currentAvgWpm: number
  currentAvgAccuracy: number
  currentDailyMinutes: number
  currentWeeklySessions: number
  // Percentuais de atingimento
  wpmProgressPct: number
  accuracyProgressPct: number
  minutesProgressPct: number
  sessionsProgressPct: number
  overallProgressPct: number
  // Tendência / atingido
  isWpmAchieved: boolean
  isAccuracyAchieved: boolean
  isOverallAchieved: boolean
}

const DEFAULT_GOAL: Omit<TypingGoalData, 'userId'> = {
  targetWpm: 50,
  targetAccuracy: 95,
  dailyMinutes: 15,
  weeklySessions: 5,
  active: true,
  achieved: false,
}

/**
 * Busca a meta de digitação ativa do aluno. Se não houver registro no banco, retorna default com active: false.
 */
export async function getUserTypingGoal(userId: string): Promise<TypingGoalData | null> {
  if (!userId) return null
  try {
    const list = await pb.collection('user_typing_goals').getList(1, 1, {
      filter: `user = "${userId}"`,
      sort: '-created',
      requestKey: null,
    })
    if (list.items.length > 0) {
      const r = list.items[0]
      return {
        id: r.id,
        userId: r.user,
        targetWpm: Number(r.target_wpm || 50),
        targetAccuracy: Number(r.target_accuracy || 95),
        dailyMinutes: Number(r.daily_minutes || 15),
        weeklySessions: Number(r.weekly_sessions || 5),
        active: Boolean(r.active),
        achieved: Boolean(r.achieved),
        achievedAt: r.achieved_at || undefined,
      }
    }
  } catch (err) {
    console.warn('[typingGoals] Falha ao carregar meta:', err)
  }
  return null
}

/**
 * Salva ou atualiza a meta de digitação do aluno
 */
export async function saveUserTypingGoal(
  userId: string,
  data: Partial<TypingGoalData>,
): Promise<TypingGoalData> {
  if (!userId) throw new Error('Usuário não autenticado')

  const existing = await getUserTypingGoal(userId)
  const payload = {
    user: userId,
    target_wpm: data.targetWpm ?? existing?.targetWpm ?? DEFAULT_GOAL.targetWpm,
    target_accuracy: data.targetAccuracy ?? existing?.targetAccuracy ?? DEFAULT_GOAL.targetAccuracy,
    daily_minutes: data.dailyMinutes ?? existing?.dailyMinutes ?? DEFAULT_GOAL.dailyMinutes,
    weekly_sessions: data.weeklySessions ?? existing?.weeklySessions ?? DEFAULT_GOAL.weeklySessions,
    active: data.active ?? true,
    achieved: data.achieved ?? false,
    achieved_at: data.achievedAt ?? '',
  }

  if (existing?.id) {
    const updated = await pb.collection('user_typing_goals').update(existing.id, payload)
    return {
      id: updated.id,
      userId,
      targetWpm: Number(updated.target_wpm),
      targetAccuracy: Number(updated.target_accuracy),
      dailyMinutes: Number(updated.daily_minutes),
      weeklySessions: Number(updated.weekly_sessions),
      active: Boolean(updated.active),
      achieved: Boolean(updated.achieved),
      achievedAt: updated.achieved_at,
    }
  } else {
    const created = await pb.collection('user_typing_goals').create(payload)
    return {
      id: created.id,
      userId,
      targetWpm: Number(created.target_wpm),
      targetAccuracy: Number(created.target_accuracy),
      dailyMinutes: Number(created.daily_minutes),
      weeklySessions: Number(created.weekly_sessions),
      active: Boolean(created.active),
      achieved: Boolean(created.achieved),
      achievedAt: created.achieved_at,
    }
  }
}

/**
 * Compara a meta ativa com o desempenho real atual do aluno.
 * Retorna comparação com percentuais e status de atingimento.
 */
export function evaluateTypingGoalProgress(
  goal: TypingGoalData | null,
  realPerformance: {
    bestWpm?: number | null
    avgWpm?: number | null
    avgAccuracy?: number | null
    minutesPracticed?: number
    totalSessions?: number
    sessionsThisWeek?: number
    minutesToday?: number
  },
): TypingGoalProgressComparison {
  const currentBestWpm = Number(realPerformance.bestWpm || 0)
  const currentAvgWpm = Number(realPerformance.avgWpm || 0)
  const currentAvgAccuracy = Number(realPerformance.avgAccuracy || 0)
  const currentDailyMinutes = Number(realPerformance.minutesToday || 0)
  const currentWeeklySessions = Number(
    realPerformance.sessionsThisWeek || realPerformance.totalSessions || 0,
  )

  if (!goal || !goal.active) {
    return {
      goal,
      currentBestWpm,
      currentAvgWpm,
      currentAvgAccuracy,
      currentDailyMinutes,
      currentWeeklySessions,
      wpmProgressPct: 0,
      accuracyProgressPct: 0,
      minutesProgressPct: 0,
      sessionsProgressPct: 0,
      overallProgressPct: 0,
      isWpmAchieved: false,
      isAccuracyAchieved: false,
      isOverallAchieved: false,
    }
  }

  const wpmVal = Math.max(currentBestWpm, currentAvgWpm)
  const wpmProgressPct = Math.min(100, Math.round((wpmVal / Math.max(1, goal.targetWpm)) * 100))
  const accuracyProgressPct = Math.min(
    100,
    Math.round((currentAvgAccuracy / Math.max(1, goal.targetAccuracy)) * 100),
  )
  const minutesProgressPct = Math.min(
    100,
    Math.round((currentDailyMinutes / Math.max(1, goal.dailyMinutes)) * 100),
  )
  const sessionsProgressPct = Math.min(
    100,
    Math.round((currentWeeklySessions / Math.max(1, goal.weeklySessions)) * 100),
  )

  const isWpmAchieved = wpmVal >= goal.targetWpm
  const isAccuracyAchieved = currentAvgAccuracy >= goal.targetAccuracy
  const isOverallAchieved = isWpmAchieved && isAccuracyAchieved

  // Média ponderada geral (WPM 45%, Precisão 35%, Prática 20%)
  const overallProgressPct = Math.min(
    100,
    Math.round(
      wpmProgressPct * 0.45 +
        accuracyProgressPct * 0.35 +
        Math.max(minutesProgressPct, sessionsProgressPct) * 0.2,
    ),
  )

  return {
    goal,
    currentBestWpm,
    currentAvgWpm,
    currentAvgAccuracy,
    currentDailyMinutes,
    currentWeeklySessions,
    wpmProgressPct,
    accuracyProgressPct,
    minutesProgressPct,
    sessionsProgressPct,
    overallProgressPct,
    isWpmAchieved,
    isAccuracyAchieved,
    isOverallAchieved,
  }
}
