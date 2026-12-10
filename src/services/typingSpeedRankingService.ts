import pb from '@/lib/pocketbase/client'
import type { TypingSessionRecord } from './labTypingSessions'

export type SpeedRankingPeriod = '30d' | 'all'

/** Critério de sessão confiável p/ o placar: ≥5s e pelo menos 1 caractere correto. */
const MIN_RELIABLE_DURATION_SECONDS = 5

export interface SpeedRankingItem {
  userId: string
  userName: string
  userEmail: string
  bestWpm: number
  avgAccuracy: number
  sessionsCount: number
  rank: number
  isCurrentUser: boolean
}

export interface SpeedRankingData {
  items: SpeedRankingItem[]
  totalSessions: number
  userPosition: number | null
  /** Posição fora do top N exibido (p/ "Você está em Xº") */
  fullCount: number
}

const LOCAL_SESSIONS_KEY = 'mudarcurso_typing_sessions_cache'

function localFallbackSessions(): TypingSessionRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_SESSIONS_KEY)
    if (raw) return JSON.parse(raw) as TypingSessionRecord[]
  } catch {
    /* ignore */
  }
  return []
}

/**
 * Sessão confiável p/ os rankings: duração ≥5s, ao menos 1 caractere correto
 * e WPM > 0 (sessões sem velocidade computável não entram em NENHUM ranking —
 * era a fonte dos alunos com "0 WPM" aparecendo no placar).
 */
function isReliableSession(rec: TypingSessionRecord): boolean {
  if ((rec.duration_seconds || 0) < MIN_RELIABLE_DURATION_SECONDS) return false
  if ((rec.correct_chars || 0) <= 0) return false
  if (Math.max(0, Math.round(rec.wpm || 0)) <= 0) return false
  return true
}

/** Início (segunda-feira 00:00 local) da semana corrente, em ISO. */
export function getWeekStartIso(now: Date = new Date()): string {
  const d = new Date(now)
  const day = d.getDay() // 0 = domingo
  const diffToMonday = day === 0 ? -6 : 1 - day
  d.setDate(d.getDate() + diffToMonday)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

/** Número da semana do ano (1–53), determinístico p/ o alvo semanal. */
export function getWeekOfYear(now: Date = new Date()): number {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

/** Alvo de precisão da semana (determinístico: mesma semana ⇒ mesmo alvo p/ todos). */
export function getWeeklyAccuracyTarget(now: Date = new Date()): number {
  const week = getWeekOfYear(now)
  // varia entre 90% e 98% conforme a semana (3 + semana % 9)
  return 90 + (week % 9)
}

/** Alvo de duração mínima (segundos) da semana, também determinístico. */
export function getWeeklyMinDurationSeconds(now: Date = new Date()): number {
  const week = getWeekOfYear(now)
  return week % 2 === 0 ? 30 : 60
}

async function fetchSessions(
  period: SpeedRankingPeriod,
  turmaFilter?: string,
): Promise<{
  sessions: TypingSessionRecord[]
  loadError: boolean
}> {
  const sinceIso =
    period === '30d' ? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString() : null
  const filters: string[] = []
  if (sinceIso) filters.push(`created >= "${sinceIso}"`)
  if (turmaFilter) filters.push(`turma = "${turmaFilter}"`)

  let sessions: TypingSessionRecord[] = []
  let loadError = false

  try {
    const records = await pb.collection('typing_sessions').getList<TypingSessionRecord>(1, 500, {
      filter: filters.join(' && ') || undefined,
      sort: '-created',
      fields:
        'id,user,user_email,user_name,turma,wpm,accuracy,duration_seconds,completed,correct_chars,created',
      requestKey: null,
    })
    sessions = records.items || []
  } catch (err) {
    console.warn('[typingSpeedRanking] Erro ao buscar typing_sessions:', err)
    loadError = true
  }

  if (loadError && sessions.length === 0) {
    const local = localFallbackSessions()
    sessions = local.filter((s) => !sinceIso || (s.created || '') >= sinceIso)
    if (turmaFilter) sessions = sessions.filter((s) => s.turma === turmaFilter)
  }

  sessions = sessions.filter(isReliableSession)
  return { sessions, loadError }
}

function aggregate(sessions: TypingSessionRecord[], uid: string, limit: number): SpeedRankingData {
  const map = new Map<
    string,
    {
      userId: string
      userName: string
      userEmail: string
      bestWpm: number
      accSum: number
      sessionsCount: number
    }
  >()

  for (const rec of sessions) {
    const rUid = rec.user || rec.user_email || 'anonimo'
    const existing = map.get(rUid)
    if (!existing) {
      map.set(rUid, {
        userId: rUid,
        userName: rec.user_name || 'Aluno(a)',
        userEmail: rec.user_email || '',
        bestWpm: Math.max(0, Math.round(rec.wpm || 0)),
        accSum: Math.max(0, Math.round(rec.accuracy || 0)),
        sessionsCount: 1,
      })
    } else {
      existing.bestWpm = Math.max(existing.bestWpm, Math.max(0, Math.round(rec.wpm || 0)))
      existing.accSum += Math.max(0, Math.round(rec.accuracy || 0))
      existing.sessionsCount += 1
    }
  }

  const sorted = Array.from(map.values()).sort(
    (a, b) => b.accSum / b.sessionsCount - a.accSum / a.sessionsCount || b.bestWpm - a.bestWpm,
  )

  const items: SpeedRankingItem[] = sorted.map((row, idx) => ({
    userId: row.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    bestWpm: row.bestWpm,
    avgAccuracy: Math.round(row.accSum / Math.max(1, row.sessionsCount)),
    sessionsCount: row.sessionsCount,
    rank: idx + 1,
    isCurrentUser: !!uid && (row.userId === uid || row.userEmail === pb.authStore.record?.email),
  }))

  const current = items.find((i) => i.isCurrentUser)

  return {
    items: items.slice(0, limit),
    totalSessions: sessions.length,
    userPosition: current ? current.rank : null,
    fullCount: items.length,
  }
}

/**
 * Agrega as sessões de digitação: melhor WPM por usuário, precisão média,
 * contagem de sessões e posição do usuário logado.
 */
export async function getTypingSpeedRanking(
  period: SpeedRankingPeriod = 'all',
  currentUserId?: string,
  limit = 20,
): Promise<SpeedRankingData> {
  const uid = currentUserId || pb.authStore.record?.id || ''
  const { sessions } = await fetchSessions(period)

  const map = new Map<
    string,
    {
      userId: string
      userName: string
      userEmail: string
      bestWpm: number
      accSum: number
      sessionsCount: number
    }
  >()

  for (const rec of sessions) {
    const rUid = rec.user || rec.user_email || 'anonimo'
    // Usa apenas o WPM consolidado da sessão (não o pico) para o ranking
    const wpm = Math.max(0, Math.round(rec.wpm || 0))
    const existing = map.get(rUid)
    if (!existing) {
      map.set(rUid, {
        userId: rUid,
        userName: rec.user_name || 'Aluno(a)',
        userEmail: rec.user_email || '',
        bestWpm: wpm,
        accSum: rec.accuracy || 0,
        sessionsCount: 1,
      })
    } else {
      existing.bestWpm = Math.max(existing.bestWpm, wpm)
      existing.accSum += rec.accuracy || 0
      existing.sessionsCount += 1
    }
  }

  const sorted = Array.from(map.values()).sort(
    (a, b) => b.bestWpm - a.bestWpm || b.accSum / b.sessionsCount - a.accSum / a.sessionsCount,
  )

  const items: SpeedRankingItem[] = sorted.map((row, idx) => ({
    userId: row.userId,
    userName: row.userName,
    userEmail: row.userEmail,
    bestWpm: row.bestWpm,
    avgAccuracy: Math.round(row.accSum / Math.max(1, row.sessionsCount)),
    sessionsCount: row.sessionsCount,
    rank: idx + 1,
    isCurrentUser: !!uid && (row.userId === uid || row.userEmail === pb.authStore.record?.email),
  }))

  const current = items.find((i) => i.isCurrentUser)

  return {
    items: items.slice(0, limit),
    totalSessions: sessions.length,
    userPosition: current ? current.rank : null,
    fullCount: items.length,
  }
}

/**
 * Ranking por PRECISÃO: média de precisão por usuário nas MESMAS typing_sessions
 * reais (apenas sessões confiáveis), com melhor WPM da pessoa empatando o desempate.
 */
export async function getTypingAccuracyRanking(
  period: SpeedRankingPeriod = 'all',
  currentUserId?: string,
  limit = 20,
): Promise<SpeedRankingData> {
  const uid = currentUserId || pb.authStore.record?.id || ''
  const { sessions } = await fetchSessions(period)
  return aggregate(sessions, uid, limit)
}

/**
 * FRENTE 1 — Ranking por GRUPO/TURMA: agrega as sessões confiáveis apenas dos
 * colegas da turma informada (campo `turma` de typing_sessions, gravado pelo lab).
 */
export async function getTypingClassRanking(
  turma: string,
  period: SpeedRankingPeriod = 'all',
  currentUserId?: string,
  limit = 20,
): Promise<SpeedRankingData> {
  const uid = currentUserId || pb.authStore.record?.id || ''
  if (!turma) {
    return { items: [], totalSessions: 0, userPosition: null, fullCount: 0 }
  }
  const { sessions } = await fetchSessions(period, turma)
  return aggregate(sessions, uid, limit)
}

/**
 * FRENTE 2 — Desafio semanal de precisão: sessões confiáveis da semana corrente
 * (created >= início da semana), alvo determinístico pela semana do ano.
 */
export async function getTypingWeeklyChallenge(currentUserId?: string): Promise<{
  weekNumber: number
  targetAccuracy: number
  minDurationSeconds: number
  achieversCount: number
  ranking: SpeedRankingItem[]
  userPosition: number | null
  userBestAccuracy: number | null
  userAchieved: boolean
  userSessionsThisWeek: number
}> {
  const uid = currentUserId || pb.authStore.record?.id || ''
  const weekStartIso = getWeekStartIso()
  const weekNumber = getWeekOfYear()
  const targetAccuracy = getWeeklyAccuracyTarget()
  const minDurationSeconds = getWeeklyMinDurationSeconds()

  let sessions: TypingSessionRecord[] = []
  try {
    const records = await pb.collection('typing_sessions').getList<TypingSessionRecord>(1, 500, {
      filter: `created >= "${weekStartIso}"`,
      sort: '-created',
      fields:
        'id,user,user_email,user_name,turma,wpm,accuracy,duration_seconds,completed,correct_chars,created',
      requestKey: null,
    })
    sessions = records.items || []
  } catch (err) {
    console.warn('[typingWeeklyChallenge] Erro ao buscar sessões da semana:', err)
  }

  sessions = sessions.filter(isReliableSession)
  // sessões que contam p/ o desafio: duração mínima da semana
  const validSessions = sessions.filter((s) => (s.duration_seconds || 0) >= minDurationSeconds)

  const data = aggregate(validSessions, uid, 20)

  // Alunos que atingiram o alvo: por média de precisão >= alvo OU melhor sessão >= alvo
  // (melhor sessão: consideramos a média por aluno, igual ao ranking de precisão)
  const achievers = data.items.filter((i) => i.avgAccuracy >= targetAccuracy)
  const current = data.items.find((i) => i.isCurrentUser)
  const userBestAccuracy = current ? current.avgAccuracy : null
  const userSessionsThisWeek = validSessions.filter(
    (s) => (s.user || s.user_email) === uid || (uid && s.user_email === pb.authStore.record?.email),
  ).length

  return {
    weekNumber,
    targetAccuracy,
    minDurationSeconds,
    achieversCount: achievers.length,
    ranking: data.items,
    userPosition: data.userPosition,
    userBestAccuracy,
    userAchieved: !!current && current.avgAccuracy >= targetAccuracy,
    userSessionsThisWeek,
  }
}

/**
 * Turmas (valores distintos do campo `turma`) em que o aluno praticou.
 * Fallback: turmas das matrículas (enrollments → course_classes).
 */
export async function getUserTypingTurmas(
  currentUserId?: string,
  fallbackUserName?: string,
): Promise<string[]> {
  const uid = currentUserId || pb.authStore.record?.id || ''
  if (!uid) return []

  const turmas = new Set<string>()
  try {
    const records = await pb.collection('typing_sessions').getFullList({
      filter: `user = "${uid}"`,
      fields: 'id,turma',
      requestKey: null,
    })
    for (const rec of records as any[]) {
      if (rec.turma) turmas.add(String(rec.turma))
    }
  } catch (err) {
    console.warn('[typingSpeedRanking] Erro ao buscar turmas do aluno:', err)
  }

  if (turmas.size === 0) {
    // fallback pelas matrículas reais (relação aluno ↔ turma)
    try {
      const enrollments = await pb.collection('enrollments').getFullList({
        filter: `student = "${uid}"`,
        fields: 'id,class,class_name',
        requestKey: null,
      })
      const classIds = (enrollments as any[])
        .map((e) => e.class_name || e.class)
        .filter(Boolean) as string[]
      for (const cid of classIds) {
        if (!cid.match(/^[a-z0-9]{15}$/)) {
          turmas.add(cid)
          continue
        }
        try {
          const cls = await pb.collection('course_classes').getOne(cid, {
            fields: 'id,name',
            requestKey: null,
          })
          if (cls?.name) turmas.add(cls.name)
        } catch {
          /* ignora turma não resolvida */
        }
      }
    } catch {
      /* ignora */
    }
  }

  // Último recurso histórico do lab: turma padrão CtOnline
  if (turmas.size === 0 && (fallbackUserName || pb.authStore.record?.email)) {
    try {
      const probe = await pb.collection('typing_sessions').getList(1, 1, {
        filter: `turma = "CtOnline"`,
        fields: 'id',
        requestKey: null,
      })
      if (probe.totalItems > 0) turmas.add('CtOnline')
    } catch {
      /* ignora */
    }
  }

  return Array.from(turmas)
}

/**
 * FRENTE 3 — Evolução de WPM do próprio aluno: sessões confiáveis em ordem
 * cronológica (uma tentativa por sessão), com média e tendência.
 */
export async function getTypingWpmEvolution(
  currentUserId?: string,
  maxPoints = 30,
): Promise<{
  points: { label: string; wpm: number; created: string }[]
  averageWpm: number | null
  trendWpm: number | null
  bestWpm: number | null
  totalSessions: number
}> {
  const uid = currentUserId || pb.authStore.record?.id || ''
  if (!uid) {
    return { points: [], averageWpm: null, trendWpm: null, bestWpm: null, totalSessions: 0 }
  }

  let sessions: TypingSessionRecord[] = []
  try {
    const records = await pb.collection('typing_sessions').getList<TypingSessionRecord>(1, 200, {
      filter: `user = "${uid}"`,
      sort: 'created',
      fields: 'id,wpm,accuracy,duration_seconds,correct_chars,created',
      requestKey: null,
    })
    sessions = (records.items || []).filter(isReliableSession)
  } catch (err) {
    console.warn('[typingWpmEvolution] Erro ao buscar sessões do aluno:', err)
    sessions = localFallbackSessions().filter(isReliableSession)
  }

  if (sessions.length === 0) {
    return { points: [], averageWpm: null, trendWpm: null, bestWpm: null, totalSessions: 0 }
  }

  const points = sessions.slice(-maxPoints).map((s) => {
    const created = s.created || ''
    const d = new Date(created)
    const label = isNaN(d.getTime())
      ? created.slice(0, 10)
      : `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
    return { label, wpm: Math.max(0, Math.round(s.wpm || 0)), created }
  })

  const wpms = points.map((p) => p.wpm)
  const averageWpm = Math.round(wpms.reduce((a, b) => a + b, 0) / wpms.length)

  // Tendência: diferença entre a média das últimas 10 e as 10 anteriores
  const last10 = wpms.slice(-10)
  const prev10 = wpms.slice(-20, -10)
  let trendWpm: number | null = null
  if (last10.length > 0 && prev10.length > 0) {
    const lastAvg = last10.reduce((a, b) => a + b, 0) / last10.length
    const prevAvg = prev10.reduce((a, b) => a + b, 0) / prev10.length
    trendWpm = Math.round(lastAvg - prevAvg)
  }

  return {
    points,
    averageWpm,
    trendWpm,
    bestWpm: Math.max(...wpms),
    totalSessions: sessions.length,
  }
}
