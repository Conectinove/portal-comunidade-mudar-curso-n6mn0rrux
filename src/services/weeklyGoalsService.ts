import pb from '@/lib/pocketbase/client'

export interface UserWeeklyGoalRecord {
  id?: string
  user: string
  year_week: string // e.g. '2026-W45'
  target_sessions: number
  target_minutes: number
  target_wpm: number
  target_accuracy: number
  completed_sessions: number
  completed_minutes: number
  best_wpm: number
  avg_accuracy: number
  achieved: boolean
  achieved_at?: string
  created?: string
  updated?: string
}

export interface WeeklyGoalSummary {
  currentGoal: UserWeeklyGoalRecord
  progressSessionsPct: number
  progressMinutesPct: number
  isAchieved: boolean
  history: UserWeeklyGoalRecord[]
}

/** Retorna a string ISO 'YYYY-Www' para uma data */
export function getYearWeekString(date: Date = new Date()): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  const padWeek = String(weekNo).padStart(2, '0')
  return `${d.getUTCFullYear()}-W${padWeek}`
}

/** Formata semana para exibição em português (ex: "Semana 45 / 2026") */
export function formatYearWeekLabel(yearWeek: string): string {
  const parts = yearWeek.split('-W')
  if (parts.length === 2) {
    return `Semana ${Number(parts[1])} / ${parts[0]}`
  }
  return yearWeek
}

/**
 * Busca ou inicializa a meta da semana atual para o usuário logado
 */
export async function getOrCreateCurrentWeeklyGoal(
  userId?: string,
): Promise<UserWeeklyGoalRecord | null> {
  const effectiveUserId = userId || pb.authStore.record?.id
  if (!effectiveUserId) return null

  const currentWeek = getYearWeekString(new Date())

  try {
    const existing = await pb
      .collection('user_typing_weekly_goals')
      .getFirstListItem<UserWeeklyGoalRecord>(
        `user="${effectiveUserId}" && year_week="${currentWeek}"`,
      )
    return existing
  } catch (err: any) {
    // Se não existir, cria com valores padrões razoáveis
    if (err?.status === 404) {
      try {
        const defaultGoal: Partial<UserWeeklyGoalRecord> = {
          user: effectiveUserId,
          year_week: currentWeek,
          target_sessions: 15,
          target_minutes: 30,
          target_wpm: 40,
          target_accuracy: 95,
          completed_sessions: 0,
          completed_minutes: 0,
          best_wpm: 0,
          avg_accuracy: 0,
          achieved: false,
        }
        const created = await pb
          .collection('user_typing_weekly_goals')
          .create<UserWeeklyGoalRecord>(defaultGoal)
        return created
      } catch (createErr) {
        console.warn('[weeklyGoalsService] Erro ao criar meta padrão:', createErr)
        return null
      }
    }
    console.warn('[weeklyGoalsService] Erro ao buscar meta semanal:', err)
    return null
  }
}

/**
 * Salva/Atualiza metas da semana atual
 */
export async function saveWeeklyGoalTargets(
  goalId: string,
  targets: {
    target_sessions?: number
    target_minutes?: number
    target_wpm?: number
    target_accuracy?: number
  },
): Promise<UserWeeklyGoalRecord> {
  return await pb
    .collection('user_typing_weekly_goals')
    .update<UserWeeklyGoalRecord>(goalId, targets)
}

/**
 * Sincroniza o progresso da semana atual baseado nas sessões gravadas em typing_sessions
 */
export async function syncWeeklyGoalProgress(userId?: string): Promise<WeeklyGoalSummary | null> {
  const effectiveUserId = userId || pb.authStore.record?.id
  if (!effectiveUserId) return null

  const currentGoal = await getOrCreateCurrentWeeklyGoal(effectiveUserId)
  if (!currentGoal) return null

  // Identificar início da semana atual (segunda-feira 00:00:00 UTC)
  const now = new Date()
  const day = now.getDay() // 0 dom, 1 seg...
  const diffToMonday = (day === 0 ? -6 : 1) - day
  const monday = new Date(now)
  monday.setDate(now.getDate() + diffToMonday)
  monday.setHours(0, 0, 0, 0)
  const mondayIso = monday.toISOString().replace('T', ' ').slice(0, 19)

  try {
    // Buscar sessões da semana atual
    const sessions = await pb.collection('typing_sessions').getFullList<{
      wpm: number
      accuracy: number
      duration_seconds: number
      created: string
    }>({
      filter: `user="${effectiveUserId}" && created >= "${mondayIso}"`,
      sort: '-created',
      fields: 'wpm,accuracy,duration_seconds,created',
    })

    const count = sessions.length
    const totalSecs = sessions.reduce((acc, s) => acc + (s.duration_seconds || 60), 0)
    const totalMinutes = Math.round(totalSecs / 60)
    const bestWpm = sessions.reduce((max, s) => Math.max(max, s.wpm || 0), 0)
    const avgAccuracy =
      count > 0 ? Math.round(sessions.reduce((acc, s) => acc + (s.accuracy || 0), 0) / count) : 0

    // Bateu a meta se cumpriu sessões ou minutos e atingiu precisão/wpm
    const targetSessions = currentGoal.target_sessions || 15
    const targetMinutes = currentGoal.target_minutes || 30
    const targetWpm = currentGoal.target_wpm || 0
    const targetAcc = currentGoal.target_accuracy || 0

    const hitSessionsOrMinutes = count >= targetSessions || totalMinutes >= targetMinutes
    const hitQuality =
      (targetWpm === 0 || bestWpm >= targetWpm) && (targetAcc === 0 || avgAccuracy >= targetAcc)
    const achieved = hitSessionsOrMinutes && hitQuality

    const updated = await pb
      .collection('user_typing_weekly_goals')
      .update<UserWeeklyGoalRecord>(currentGoal.id!, {
        completed_sessions: count,
        completed_minutes: totalMinutes,
        best_wpm: bestWpm,
        avg_accuracy: avgAccuracy,
        achieved,
        achieved_at:
          achieved && !currentGoal.achieved ? new Date().toISOString() : currentGoal.achieved_at,
      })

    // Histórico das últimas 8 semanas
    const history = await pb
      .collection('user_typing_weekly_goals')
      .getList<UserWeeklyGoalRecord>(1, 8, {
        filter: `user="${effectiveUserId}"`,
        sort: '-year_week',
      })

    const progressSessionsPct = Math.min(100, Math.round((count / (targetSessions || 1)) * 100))
    const progressMinutesPct = Math.min(
      100,
      Math.round((totalMinutes / (targetMinutes || 1)) * 100),
    )

    return {
      currentGoal: updated,
      progressSessionsPct,
      progressMinutesPct,
      isAchieved: achieved,
      history: history.items,
    }
  } catch (err) {
    console.warn('[weeklyGoalsService] Erro ao sincronizar progresso semanal:', err)
    return null
  }
}
