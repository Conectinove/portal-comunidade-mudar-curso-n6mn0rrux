// Serviço da META DIÁRIA de treino do Lab de Digitação.
// Coleção typing_daily_goals (migração 1775000600), dono-only: UMA linha por
// usuário com type ('sessions' | 'minutes') e target. O progresso do dia e a
// ofensiva (streak) são derivados das sessões REAIS em typing_sessions
// (list/view públicos desde a migração 0139) — nunca de números inventados.
import pb from '@/lib/pocketbase/client'

export type DailyGoalType = 'sessions' | 'minutes'

export interface DailyGoalConfig {
  id: string
  type: DailyGoalType
  target: number
}

export interface DailyGoalDay {
  /** YYYY-MM-DD (data local) */
  day: string
  sessions: number
  minutes: number
}

export interface DailyGoalProgress {
  goal: DailyGoalConfig | null
  today: DailyGoalDay | null
  /** Histórico simples: últimos dias com qualquer atividade (mais recente primeiro). */
  recentDays: DailyGoalDay[]
  /** Ofensiva: dias consecutivos (incluindo hoje) em que a meta foi batida. */
  streak: number
  /** true quando o aluno já cumpriu a meta hoje. */
  doneToday: boolean
}

const COLLECTION = 'typing_daily_goals'

/** Chave local do dia (YYYY-MM-DD) na FUSO do navegador — mesma usada nos dias do histórico. */
export function localDayKey(d: Date = new Date()): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Carrega a configuração da meta diária do usuário (ou null se nunca definiu). */
export async function fetchDailyGoalConfig(userId?: string): Promise<DailyGoalConfig | null> {
  const uid = userId || pb.authStore.record?.id
  if (!uid) return null
  try {
    const rec = await pb.collection(COLLECTION).getFirstListItem(`user = "${uid}"`, {
      requestKey: null,
    })
    const t = rec?.type === 'minutes' ? 'minutes' : 'sessions'
    const target = Math.max(1, Math.round(Number(rec?.target) || 0))
    if (target <= 0) return null
    return { id: rec.id, type: t, target }
  } catch {
    return null
  }
}

/** Cria ou atualiza (upsert) a meta diária do usuário. */
export async function saveDailyGoalConfig(
  userId: string,
  type: DailyGoalType,
  target: number,
): Promise<{ ok: boolean; error?: string }> {
  if (!userId) return { ok: false, error: 'Faça login para definir sua meta diária.' }
  const cleanTarget = Math.round(Number(target) || 0)
  if (cleanTarget < 1) return { ok: false, error: 'A meta precisa ser pelo menos 1.' }
  const safeTarget = type === 'minutes' ? Math.min(cleanTarget, 500) : Math.min(cleanTarget, 100)
  try {
    const existing = await fetchDailyGoalConfig(userId)
    if (existing) {
      await pb.collection(COLLECTION).update(existing.id, { type, target: safeTarget })
    } else {
      await pb.collection(COLLECTION).create({ user: userId, type, target: safeTarget })
    }
    return { ok: true }
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message
    return { ok: false, error: msg || 'Não foi possível salvar sua meta diária.' }
  }
}

/** Remove a meta diária (o card volta ao estado vazio). */
export async function deleteDailyGoal(goalId: string): Promise<boolean> {
  try {
    await pb.collection(COLLECTION).delete(goalId)
    return true
  } catch {
    return false
  }
}

/** Busca as sessões confiáveis dos últimos N dias do usuário (dono da meta). */
async function fetchRecentSessions(userId: string, daysBack: number) {
  const since = new Date()
  since.setDate(since.getDate() - daysBack)
  since.setHours(0, 0, 0, 0)
  try {
    const recs = await pb.collection('typing_sessions').getList(1, 500, {
      filter: `user = "${userId}" && created >= "${since.toISOString()}"`,
      sort: '-created',
      fields: 'id,wpm,accuracy,duration_seconds,correct_chars,created',
      requestKey: null,
    })
    return recs.items || []
  } catch {
    return []
  }
}

/** Agrega as sessões por dia local (apenas as confiáveis: >=5s, correct_chars>0, wpm>0). */
function aggregateByDay(sessions: any[], daysBack: number): Map<string, DailyGoalDay> {
  const map = new Map<string, DailyGoalDay>()
  for (const s of sessions) {
    const dur = s.duration_seconds || 0
    const correct = s.correct_chars || 0
    const wpm = s.wpm || 0
    if (dur < 5 || correct <= 0 || wpm <= 0) continue // mesmo critério isReliableSession
    const created = s.created ? new Date(s.created) : null
    if (!created || isNaN(created.getTime())) continue
    const key = localDayKey(created)
    const day = map.get(key) || { day: key, sessions: 0, minutes: 0 }
    day.sessions += 1
    day.minutes += dur / 60
    map.set(key, day)
  }
  void daysBack
  return map
}

/**
 * Progresso completo da meta diária: configuração, dia de hoje, últimos dias
 * e ofensiva de dias consecutivos com a meta batida.
 */
export async function fetchDailyGoalProgress(userId?: string): Promise<DailyGoalProgress> {
  const uid = userId || pb.authStore.record?.id || ''
  const empty: DailyGoalProgress = {
    goal: null,
    today: null,
    recentDays: [],
    streak: 0,
    doneToday: false,
  }
  if (!uid) return empty

  const goal = await fetchDailyGoalConfig(uid)
  if (!goal) return empty

  // 90 dias cobrem o histórico e a ofensiva com folga.
  const sessions = await fetchRecentSessions(uid, 90)
  const byDay = aggregateByDay(sessions, 90)

  const todayKey = localDayKey()
  const today = byDay.get(todayKey) || { day: todayKey, sessions: 0, minutes: 0 }

  const recentDays = Array.from(byDay.values()).sort((a, b) => b.day.localeCompare(a.day))

  // Ofensiva: conta dias consecutivos terminando hoje (ou ontem, se hoje ainda
  // não cumpriu — a ofensiva não quebra no meio do dia).
  const achieved = (d: DailyGoalDay) =>
    goal.type === 'sessions' ? d.sessions >= goal.target : d.minutes >= goal.target
  let streak = 0
  const cursor = new Date()
  if (!achieved(today)) cursor.setDate(cursor.getDate() - 1)
  for (let i = 0; i < 90; i++) {
    const key = localDayKey(cursor)
    const d = byDay.get(key)
    if (d && achieved(d)) {
      streak += 1
      cursor.setDate(cursor.getDate() - 1)
    } else break
  }

  return {
    goal,
    today,
    recentDays: recentDays.slice(0, 10),
    streak,
    doneToday: achieved(today),
  }
}
