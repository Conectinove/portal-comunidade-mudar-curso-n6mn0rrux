import pb from '@/lib/pocketbase/client'

// Catálogo local de medalhas do TypingLab (determinístico, avaliado cliente-side
// a partir das typing_sessions reais do aluno; a concessão é persistida em typing_badges).

export interface TypingBadgeDef {
  key: string
  title: string
  description: string
  icon: string
  hint: string
  color: string // classes de cor quando desbloqueada
}

export const TYPING_BADGES: TypingBadgeDef[] = [
  {
    key: 'first_session',
    title: 'Primeiro Passo',
    description: 'Concluiu a primeira sessão de digitação',
    icon: '⌨️',
    hint: 'Desbloqueie ao concluir seu primeiro teste no lab',
    color: 'from-sky-100 to-sky-200 border-sky-300 text-sky-800',
  },
  {
    key: 'wpm_40',
    title: 'Velocista 40+',
    description: 'Alcançou 40 WPM em uma sessão confiável',
    icon: '🚀',
    hint: 'Desbloqueie ao atingir 40 WPM em um teste de 5s ou mais',
    color: 'from-violet-100 to-violet-200 border-violet-300 text-violet-800',
  },
  {
    key: 'wpm_60',
    title: 'Máquina 60+',
    description: 'Alcançou 60 WPM em uma sessão confiável',
    icon: '⚡',
    hint: 'Desbloqueie ao atingir 60 WPM em um teste de 5s ou mais',
    color: 'from-amber-100 to-amber-200 border-amber-300 text-amber-800',
  },
  {
    key: 'accuracy_95',
    title: 'Precisão Cirúrgica',
    description: 'Atingiu 95% de precisão em uma sessão confiável',
    icon: '🎯',
    hint: 'Desbloqueie ao atingir 95% de precisão em um teste',
    color: 'from-emerald-100 to-emerald-200 border-emerald-300 text-emerald-800',
  },
  {
    key: 'sessions_10',
    title: 'Dedicado 10x',
    description: 'Completou 10 sessões de digitação',
    icon: '🔥',
    hint: 'Desbloqueie ao completar 10 sessões no lab',
    color: 'from-orange-100 to-orange-200 border-orange-300 text-orange-800',
  },
  {
    key: 'sessions_50',
    title: 'Veterano 50x',
    description: 'Completou 50 sessões de digitação',
    icon: '🏆',
    hint: 'Desbloqueie ao completar 50 sessões no lab',
    color: 'from-yellow-100 to-yellow-200 border-yellow-300 text-yellow-800',
  },
  {
    key: 'streak_3_days',
    title: 'Constância 3 Dias',
    description: 'Praticou em 3 dias seguidos',
    icon: '📅',
    hint: 'Desbloqueie ao praticar em 3 dias consecutivos',
    color: 'from-rose-100 to-rose-200 border-rose-300 text-rose-800',
  },
]

export interface TypingBadgeWithStatus extends TypingBadgeDef {
  earned: boolean
  earnedAt: string | null
}

export interface TypingBadgeEvaluationInput {
  sessionsCount: number
  bestWpm: number
  bestAccuracy: number
  streakDays: number
}

function computeEarnedKeys(input: TypingBadgeEvaluationInput): Set<string> {
  const earned = new Set<string>()
  if (input.sessionsCount >= 1) earned.add('first_session')
  if (input.bestWpm >= 40) earned.add('wpm_40')
  if (input.bestWpm >= 60) earned.add('wpm_60')
  if (input.bestAccuracy >= 95) earned.add('accuracy_95')
  if (input.sessionsCount >= 10) earned.add('sessions_10')
  if (input.sessionsCount >= 50) earned.add('sessions_50')
  if (input.streakDays >= 3) earned.add('streak_3_days')
  return earned
}

/** Métricas do aluno a partir das typing_sessions reais (sessões confiáveis ≥5s). */
export async function fetchTypingBadgeMetrics(
  userId?: string,
): Promise<TypingBadgeEvaluationInput> {
  const uid = userId || pb.authStore.record?.id
  if (!uid) return { sessionsCount: 0, bestWpm: 0, bestAccuracy: 0, streakDays: 0 }

  try {
    const records = await pb.collection('typing_sessions').getFullList({
      filter: `user = "${uid}"`,
      sort: 'created',
      fields: 'id,wpm,accuracy,duration_seconds,correct_chars,created',
      requestKey: null,
    })
    const reliable = (records as any[]).filter(
      (s) => (s.duration_seconds || 0) >= 5 && (s.correct_chars || 0) > 0,
    )
    const distinctDays = new Set(reliable.map((s) => (s.created || '').slice(0, 10)))

    // sequência de dias consecutivos terminando hoje ou ontem
    let streak = 0
    const check = new Date()
    const has = (d: Date) => distinctDays.has(d.toISOString().slice(0, 10))
    if (!has(check)) check.setDate(check.getDate() - 1)
    while (has(check)) {
      streak++
      check.setDate(check.getDate() - 1)
    }

    return {
      sessionsCount: reliable.length,
      bestWpm: reliable.reduce((m, s) => Math.max(m, Math.round(s.wpm || 0)), 0),
      bestAccuracy: reliable.reduce((m, s) => Math.max(m, Math.round(s.accuracy || 0)), 0),
      streakDays: streak,
    }
  } catch (err) {
    console.warn('[typingBadges] Erro ao calcular métricas:', err)
    return { sessionsCount: 0, bestWpm: 0, bestAccuracy: 0, streakDays: 0 }
  }
}

/** Lista as medalhas com status (conquistadas via typing_badges persistido). */
export async function getTypingBadgesWithStatus(userId?: string): Promise<TypingBadgeWithStatus[]> {
  const uid = userId || pb.authStore.record?.id
  if (!uid) return TYPING_BADGES.map((b) => ({ ...b, earned: false, earnedAt: null }))

  let persisted: Record<string, string> = {}
  try {
    const earned = await pb.collection('typing_badges').getFullList({
      filter: `user = "${uid}"`,
      fields: 'id,badge_key,earned_at',
      requestKey: null,
    })
    persisted = Object.fromEntries(
      (earned as any[]).map((r) => [r.badge_key, r.earned_at || r.created || '']),
    )
  } catch (err) {
    console.warn('[typingBadges] Erro ao carregar typing_badges:', err)
    persisted = {}
  }

  const metrics = await fetchTypingBadgeMetrics(uid)
  const computed = computeEarnedKeys(metrics)

  return TYPING_BADGES.map((b) => ({
    ...b,
    earned: computed.has(b.key) || !!persisted[b.key],
    earnedAt: persisted[b.key] || null,
  }))
}

/**
 * Avalia as medalhas do aluno após uma sessão e PERSISTE as novas em typing_badges.
 * Retorna as chaves recém-conquistadas (para toast/refresh).
 */
export async function evaluateAndPersistTypingBadges(
  userId?: string,
): Promise<{ newlyEarned: TypingBadgeDef[] }> {
  const uid = userId || pb.authStore.record?.id
  if (!uid) return { newlyEarned: [] }

  const metrics = await fetchTypingBadgeMetrics(uid)
  const computed = computeEarnedKeys(metrics)
  if (computed.size === 0) return { newlyEarned: [] }

  let alreadyPersisted = new Set<string>()
  try {
    const earned = await pb.collection('typing_badges').getFullList({
      filter: `user = "${uid}"`,
      fields: 'id,badge_key',
      requestKey: null,
    })
    alreadyPersisted = new Set((earned as any[]).map((r) => r.badge_key))
  } catch {
    /* se falhar, tenta gravar mesmo assim (idempotente pelo check acima) */
  }

  const newlyEarned: TypingBadgeDef[] = []
  for (const key of computed) {
    if (alreadyPersisted.has(key)) continue
    const def = TYPING_BADGES.find((b) => b.key === key)
    if (!def) continue
    try {
      await pb.collection('typing_badges').create({
        user: uid,
        badge_key: key,
        earned_at: new Date().toISOString(),
      })
      newlyEarned.push(def)
    } catch (err) {
      console.warn('[typingBadges] Erro ao persistir badge:', key, err)
    }
  }

  return { newlyEarned }
}
