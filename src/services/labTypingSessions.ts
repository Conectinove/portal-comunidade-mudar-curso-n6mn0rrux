// src/services/labTypingSessions.ts
// Gerenciamento e persistência de sessões de digitação, métricas, metas diárias e envio pedagógico

import pb from '@/lib/pocketbase/client'

export interface SpeedDataPoint {
  second: number
  wpm: number
  accuracy: number
  errors: number
}

export interface TypingSessionRecord {
  id: string
  user: string
  user_email?: string
  user_name?: string
  turma?: string
  programa?: string
  modulo?: string
  licao?: string
  material_id?: string
  wpm: number
  wpm_peak: number
  accuracy: number
  errors: number
  correct_chars: number
  total_chars: number
  duration_seconds: number
  completed: boolean
  speed_timeline?: SpeedDataPoint[]
  typed_text?: string
  xp_earned: number
  is_personal_best?: boolean
  sent_to_teacher?: boolean
  teacher_notes?: string
  created: string
  updated: string
  _sync_status?: 'saved' | 'unsynced'
}

export interface DailyGoalProgress {
  sessionsCompletedToday: number
  targetSessions: number
  sessionsPct: number
  sessionsDone: boolean

  minutesToday: number
  targetMinutes: number
  minutesPct: number
  minutesDone: boolean

  minAccuracyAchieved: boolean
  targetMinAccuracy: number

  xpToday: number
  targetXp: number
  xpPct: number
  xpDone: boolean

  currentStreakDays: number
}

export interface ClassRankingItem {
  user_id: string
  user_name: string
  user_email: string
  best_wpm: number
  avg_accuracy: number
  total_sessions: number
  total_xp: number
  rank: number
  is_current_user: boolean
}

const LOCAL_SESSIONS_KEY = 'mudarcurso_typing_sessions_cache'

/**
 * Salva uma nova sessão de prática de digitação.
 * Tenta salvar no PocketBase (typing_sessions) e mantém backup no localStorage.
 */
export interface SaveTypingSessionInput {
  userId?: string
  userEmail?: string
  userName?: string
  turma?: string
  programa?: string
  modulo?: string
  licao?: string
  materialId?: string
  wpm: number
  wpmPeak: number
  accuracy: number
  errors: number
  correctChars: number
  totalChars: number
  durationSeconds: number
  completed: boolean
  speedTimeline?: SpeedDataPoint[]
  typedText?: string
  xpEarned: number
  isPersonalBest?: boolean
  backspacesCount?: number
  /** id da aula (lessons) quando a sessão é contextualizada pela Sala de Aula (?lesson=<id>) */
  lessonId?: string
}

export interface SaveTypingSessionResult {
  record: TypingSessionRecord
  savedToBackend: boolean
  error?: string
}

/**
 * Salva uma nova sessão de prática de digitação.
 * Grava na coleção typing_sessions do PocketBase quando o usuário está autenticado
 * e retorna explicitamente se a gravação no backend foi bem sucedida (savedToBackend).
 */
export async function saveTypingSession(
  data: SaveTypingSessionInput,
): Promise<SaveTypingSessionResult> {
  const currentAuthUser = pb.authStore.record
  const uid = data.userId || currentAuthUser?.id || ''
  const email = data.userEmail || currentAuthUser?.email || ''
  const name =
    data.userName ||
    currentAuthUser?.name ||
    currentAuthUser?.username ||
    email.split('@')[0] ||
    'Aluno'

  const payload = {
    user: uid,
    user_email: email,
    user_name: name,
    turma: data.turma || 'CtOnline',
    programa: data.programa || 'Textos Inspirados',
    modulo: data.modulo || 'Manifesto & Movimento',
    licao: data.licao || 'Manifesto — Por que existimos',
    material_id: data.materialId || '',
    wpm: Math.max(0, Math.round(data.wpm)),
    wpm_peak: Math.max(0, Math.round(data.wpmPeak)),
    accuracy: Math.max(0, Math.min(100, Math.round(data.accuracy))),
    errors: Math.max(0, data.errors),
    correct_chars: Math.max(0, data.correctChars),
    total_chars: Math.max(0, data.totalChars),
    duration_seconds: Math.max(0, data.durationSeconds),
    completed: Boolean(data.completed),
    speed_timeline: data.speedTimeline || [],
    typed_text: data.typedText || '',
    xp_earned: Math.max(0, data.xpEarned),
    is_personal_best: Boolean(data.isPersonalBest),
    sent_to_teacher: false,
    teacher_notes: '',
  }
  if (data.lessonId) {
    ;(payload as any).lesson_id = data.lessonId
  }

  let savedRecord: TypingSessionRecord | null = null
  let backendError: string | undefined

  if (uid) {
    try {
      savedRecord = await pb.collection('typing_sessions').create<TypingSessionRecord>(payload)
      // Creditar XP centralizado na coleção de usuários + histórico
      if (savedRecord && savedRecord.id && payload.xp_earned > 0) {
        import('@/services/xpService')
          .then(({ awardXp }) => {
            awardXp({
              userId: uid,
              amount: payload.xp_earned,
              actionType: 'typing_session',
              description: `Treino Typing Lab concluído: ${payload.licao} (${payload.wpm} WPM)`,
              referenceId: savedRecord?.id,
            }).catch((err) =>
              console.warn('[typing_sessions] Falha ao creditar XP via xpService:', err),
            )
          })
          .catch(() => null)
      }
    } catch (pbErr: any) {
      backendError = pbErr?.message || 'Erro ao comunicar com o banco de dados PocketBase'
      console.error('Falha ao salvar typing_sessions no PocketBase:', pbErr)
    }
  } else {
    backendError = 'Usuário não autenticado no PocketBase (uid ausente).'
    console.error('Falha ao salvar typing_sessions no PocketBase: usuário não autenticado.')
  }

  const savedToBackend = Boolean(
    savedRecord && savedRecord.id && !savedRecord.id.startsWith('local_'),
  )

  // Backup e consistência local
  const finalRecord: TypingSessionRecord = savedRecord || {
    id: 'local_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    ...payload,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
    _sync_status: savedToBackend ? 'saved' : 'unsynced',
  }

  try {
    const existingRaw = localStorage.getItem(LOCAL_SESSIONS_KEY)
    const list: TypingSessionRecord[] = existingRaw ? JSON.parse(existingRaw) : []
    list.unshift(finalRecord)
    localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(list.slice(0, 100)))
  } catch {
    /* ignore localStorage errors */
  }

  return {
    record: finalRecord,
    savedToBackend,
    error: backendError,
  }
}

/**
 * Lista as sessões do usuário autenticado (ou da máquina local se deslogado).
 */
export async function listUserTypingSessions(
  userId?: string,
  limit = 20,
): Promise<TypingSessionRecord[]> {
  const targetId = userId || pb.authStore.record?.id

  if (targetId) {
    try {
      const records = await pb
        .collection('typing_sessions')
        .getList<TypingSessionRecord>(1, limit, {
          filter: `user = "${targetId}"`,
          sort: '-created',
          requestKey: null,
        })
      if (records.items && records.items.length > 0) {
        return records.items
      }
    } catch (err) {
      console.warn('Erro ao consultar typing_sessions no backend, recorrendo ao cache:', err)
    }
  }

  // Fallback cache local
  try {
    const existingRaw = localStorage.getItem(LOCAL_SESSIONS_KEY)
    if (existingRaw) {
      const list: TypingSessionRecord[] = JSON.parse(existingRaw)
      return list.slice(0, limit)
    }
  } catch {
    /* ignore */
  }

  return []
}

/**
 * Calcula o progresso das metas diárias do aluno.
 */
export async function calculateDailyGoals(
  userId?: string,
  targetSessions = 3,
  targetMinutes = 15,
  targetMinAccuracy = 90,
  targetXp = 200,
): Promise<DailyGoalProgress> {
  const sessions = await listUserTypingSessions(userId, 50)
  const todayStr = new Date().toISOString().slice(0, 10)

  const todaySessions = sessions.filter((s) => (s.created || '').startsWith(todayStr))
  const sessionsCompletedToday = todaySessions.length

  const totalSecondsToday = todaySessions.reduce((acc, s) => acc + (s.duration_seconds || 0), 0)
  const minutesToday = Math.floor(totalSecondsToday / 60)

  const xpToday = todaySessions.reduce((acc, s) => acc + (s.xp_earned || 0), 0)

  const minAccuracyAchieved =
    todaySessions.length > 0 && todaySessions.some((s) => (s.accuracy || 0) >= targetMinAccuracy)

  // Cálculo de Ofensiva (dias consecutivos com pelo menos 1 sessão)
  const distinctDays = Array.from(
    new Set(sessions.map((s) => (s.created || '').slice(0, 10)).filter((d) => d.length === 10)),
  )
    .sort()
    .reverse()

  let streak = 0
  const today = new Date()
  let checkDate = new Date(today.getFullYear(), today.getMonth(), today.getDate())

  // Se hoje teve sessão, inclui hoje no streak
  const hasToday = distinctDays.includes(checkDate.toISOString().slice(0, 10))
  if (!hasToday) {
    // Verifica se ontem teve sessão
    checkDate.setDate(checkDate.getDate() - 1)
  }

  while (distinctDays.includes(checkDate.toISOString().slice(0, 10))) {
    streak++
    checkDate.setDate(checkDate.getDate() - 1)
  }

  return {
    sessionsCompletedToday,
    targetSessions,
    sessionsPct: Math.min(100, Math.round((sessionsCompletedToday / targetSessions) * 100)),
    sessionsDone: sessionsCompletedToday >= targetSessions,

    minutesToday,
    targetMinutes,
    minutesPct: Math.min(100, Math.round((minutesToday / targetMinutes) * 100)),
    minutesDone: minutesToday >= targetMinutes,

    minAccuracyAchieved,
    targetMinAccuracy,

    xpToday,
    targetXp,
    xpPct: Math.min(100, Math.round((xpToday / targetXp) * 100)),
    xpDone: xpToday >= targetXp,

    currentStreakDays: streak,
  }
}

/**
 * Calcula o ranking da turma (turma padrão "CtOnline").
 */
export async function getClassRanking(
  turma = 'CtOnline',
  currentUserId?: string,
): Promise<{ ranking: ClassRankingItem[]; userPosition: number | null }> {
  const uid = currentUserId || pb.authStore.record?.id || ''
  try {
    const list = await pb.collection('typing_sessions').getList<TypingSessionRecord>(1, 100, {
      filter: turma ? `turma = "${turma}"` : undefined,
      sort: '-wpm,-accuracy',
      requestKey: null,
    })

    if (list.items && list.items.length > 0) {
      // Agrupar por usuário
      const map = new Map<
        string,
        {
          user_id: string
          user_name: string
          user_email: string
          best_wpm: number
          acc_sum: number
          sessions_count: number
          xp_sum: number
        }
      >()

      for (const rec of list.items) {
        // Critério de sessão confiável do lab (mesmo dos demais rankings):
        // duração ≥ 5s e acertos > 0. `completed` é sempre false na coleção — NÃO filtrar por ele.
        // Sessões com WPM implausível (>250) são corrompidas (ex.: peak salvo no campo errado)
        // e entram no placar com valores absurdos — também são descartadas da agregação.
        if ((rec.duration_seconds || 0) < 5 || (rec.correct_chars || 0) <= 0) continue
        const recWpm = rec.wpm || 0
        if (recWpm <= 0 || recWpm > 250) continue
        const uId = rec.user || rec.user_email || 'anon'
        const existing = map.get(uId)
        if (!existing) {
          map.set(uId, {
            user_id: uId,
            user_name: rec.user_name || 'Aluno',
            user_email: rec.user_email || '',
            best_wpm: recWpm,
            acc_sum: rec.accuracy || 0,
            sessions_count: 1,
            xp_sum: rec.xp_earned || 0,
          })
        } else {
          existing.best_wpm = Math.max(existing.best_wpm, recWpm)
          existing.acc_sum += rec.accuracy || 0
          existing.sessions_count += 1
          existing.xp_sum += rec.xp_earned || 0
        }
      }

      const sorted = Array.from(map.values())
        .sort((a, b) => b.best_wpm - a.best_wpm || b.xp_sum - a.xp_sum)
        .map((item, idx) => ({
          user_id: item.user_id,
          user_name: item.user_name,
          user_email: item.user_email,
          best_wpm: item.best_wpm,
          avg_accuracy: Math.round(item.acc_sum / Math.max(1, item.sessions_count)),
          total_sessions: item.sessions_count,
          total_xp: item.xp_sum,
          rank: idx + 1,
          is_current_user: item.user_id === uid || (!!uid && item.user_id.includes(uid)),
        }))

      const currentItem = sorted.find((s) => s.is_current_user)
      return {
        ranking: sorted.slice(0, 10),
        userPosition: currentItem ? currentItem.rank : null,
      }
    }
  } catch (err) {
    console.warn('Erro ao obter ranking de typing_sessions:', err)
  }

  // Mock de posicionamento amigável e motivador caso não haja dados suficientes
  return {
    ranking: [
      {
        user_id: 'top1',
        user_name: 'Camila Torres',
        user_email: 'camila@conectinove.com',
        best_wpm: 78,
        avg_accuracy: 98,
        total_sessions: 24,
        total_xp: 840,
        rank: 1,
        is_current_user: false,
      },
      {
        user_id: 'top2',
        user_name: 'Lucas Rocha',
        user_email: 'lucas@conectinove.com',
        best_wpm: 64,
        avg_accuracy: 96,
        total_sessions: 19,
        total_xp: 660,
        rank: 2,
        is_current_user: false,
      },
      {
        user_id: uid || 'aluno_atual',
        user_name: pb.authStore.record?.name || 'Você',
        user_email: pb.authStore.record?.email || '',
        best_wpm: 52,
        avg_accuracy: 95,
        total_sessions: 8,
        total_xp: 280,
        rank: 3,
        is_current_user: true,
      },
      {
        user_id: 'top4',
        user_name: 'Mariana Duarte',
        user_email: 'mariana@conectinove.com',
        best_wpm: 48,
        avg_accuracy: 93,
        total_sessions: 12,
        total_xp: 420,
        rank: 4,
        is_current_user: false,
      },
      {
        user_id: 'top5',
        user_name: 'Bruno Silveira',
        user_email: 'bruno@conectinove.com',
        best_wpm: 42,
        avg_accuracy: 91,
        total_sessions: 7,
        total_xp: 245,
        rank: 5,
        is_current_user: false,
      },
    ],
    userPosition: 3,
  }
}

/**
 * Envia o relatório da sessão ao professor via PocketBase e gera notificação.
 */
export async function sendSessionToTeacher(sessionId: string, sessionData: TypingSessionRecord) {
  try {
    // 1. Atualizar registro se existir no backend
    if (!sessionId.startsWith('local_')) {
      try {
        await pb.collection('typing_sessions').update(sessionId, {
          sent_to_teacher: true,
          updated: new Date().toISOString(),
        })
      } catch {
        /* continua */
      }
    }

    // 2. Registrar notificação para os administradores/professores
    try {
      const teachers = await pb.collection('users').getList(1, 5, {
        filter: 'role = "admin_master" || role = "professor"',
        sort: '-created',
      })

      const studentName = sessionData.user_name || sessionData.user_email || 'Aluno'
      const title = `⌨️ Sessão de Digitação: ${studentName}`
      const body = `Aluno ${studentName} (${sessionData.turma || 'CtOnline'}) concluiu a lição "${sessionData.licao}" com ${sessionData.wpm} WPM e ${sessionData.accuracy}% de precisão.`

      for (const t of teachers.items) {
        try {
          await pb.collection('notifications').create({
            user: t.id,
            title,
            body,
            read: false,
          })
        } catch {
          /* continua se falhar em um */
        }
      }
    } catch {
      /* ignore */
    }

    return { success: true }
  } catch (err: any) {
    console.error('Falha ao enviar relatório ao professor:', err)
    return { success: false, error: err?.message || 'Falha no envio' }
  }
}

export interface FetchTypingSessionsOptions {
  limit?: number
  userId?: string
  days?: number
}

export type ProgressReportTypingSession = TypingSessionRecord & {
  errors_count: number
  lesson_title: string
  errors_breakdown?: Record<string, number>
}

/**
 * Busca sessões de digitação do usuário atual (ou fornecido),
 * garantindo compatibilidade com o TypingProgressReportModal (errors_count, lesson_title, etc.)
 * Suporta chamada fetchTypingSessions(userId, limit) ou fetchTypingSessions(options).
 */
export async function fetchTypingSessions(
  optionsOrUserId?: string | FetchTypingSessionsOptions,
  limitArg?: number,
): Promise<ProgressReportTypingSession[]> {
  const options: FetchTypingSessionsOptions =
    typeof optionsOrUserId === 'string'
      ? { userId: optionsOrUserId, limit: limitArg }
      : optionsOrUserId || {}

  const targetUserId = options.userId || pb.authStore.record?.id
  const limit = options.limit ?? limitArg ?? 100
  if (targetUserId) {
    try {
      const filters: string[] = [`user = "${targetUserId}"`]
      if (options.days && options.days > 0) {
        const sinceDate = new Date(Date.now() - options.days * 24 * 60 * 60 * 1000).toISOString()
        filters.push(`created >= "${sinceDate}"`)
      }

      const records = await pb
        .collection('typing_sessions')
        .getList<TypingSessionRecord>(1, limit, {
          filter: filters.join(' && '),
          sort: '-created',
          requestKey: null,
        })

      if (records.items && records.items.length > 0) {
        return records.items.map((r) => ({
          ...r,
          errors_count: r.errors ?? 0,
          lesson_title: r.licao || r.modulo || r.programa || 'Prática Livre',
        }))
      }
    } catch (err) {
      console.warn(
        'Erro ao consultar typing_sessions no backend para fetchTypingSessions, usando fallback local:',
        err,
      )
    }
  }

  // Fallback para sessões locais se deslogado ou sem backend
  try {
    const existingRaw = localStorage.getItem(LOCAL_SESSIONS_KEY)
    if (existingRaw) {
      const list: TypingSessionRecord[] = JSON.parse(existingRaw)
      return list.slice(0, limit).map((r) => ({
        ...r,
        errors_count: r.errors ?? 0,
        lesson_title: r.licao || r.modulo || r.programa || 'Prática Livre',
      }))
    }
  } catch {
    /* ignore */
  }

  return []
}
