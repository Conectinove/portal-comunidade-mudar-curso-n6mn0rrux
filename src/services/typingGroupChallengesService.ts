import pb from '@/lib/pocketbase/client'
import type { ClientResponseError } from 'pocketbase'

/**
 * Serviço de desafios de grupo da /typing-lab.
 *
 * Coleções (migração 1772622600 — nomes de campo em snake_case):
 * - typing_group_challenges: class (id da turma), created_by (user id), title,
 *   metric ('wpm'|'accuracy'), target_value, ends_at (date), status ('ativo'|'encerrado')
 * - typing_group_challenge_participants: challenge (id), user (id), best_value (number),
 *   reached (bool), joined_at
 *
 * Participação: o aluno entra uma única vez (challenge+user, índice único); após cada teste
 * confiável o melhor valor do participante é atualizado (upsert idempotente).
 */

export interface TypingGroupChallenge {
  id: string
  class: string
  created_by: string
  title: string
  metric: 'wpm' | 'accuracy'
  target_value: number
  ends_at: string
  status: 'ativo' | 'encerrado'
  created: string
  updated: string
  expand?: {
    created_by?: { id: string; name?: string; email?: string }
  }
}

export interface TypingGroupChallengeParticipant {
  id: string
  challenge: string
  user: string
  best_value: number
  reached: boolean
  joined_at: string
  updated: string
  expand?: {
    user?: { id: string; name?: string; email?: string }
  }
}

export interface GroupChallengeStanding {
  userId: string
  name: string
  bestValue: number
  reached: boolean
  updated: string
}

function isNotFound(err: unknown): boolean {
  return (err as ClientResponseError)?.status === 404
}

function nameOf(user?: { name?: string; email?: string }): string {
  return user?.name || user?.email?.split('@')[0] || 'Aluno'
}

function activeFilter(turmaId: string): string {
  const nowIso = new Date().toISOString()
  return `class="${turmaId}" && status="ativo" && ends_at>"${nowIso}"`
}

export async function listOpenGroupChallengesForClass(
  turmaId: string,
): Promise<TypingGroupChallenge[]> {
  if (!turmaId) return []
  const recs = await pb.collection('typing_group_challenges').getFullList({
    filter: activeFilter(turmaId),
    sort: '-created',
    expand: 'created_by',
  })
  return recs as unknown as TypingGroupChallenge[]
}

export async function listClosedGroupChallengesForClass(
  turmaId: string,
): Promise<TypingGroupChallenge[]> {
  if (!turmaId) return []
  const nowIso = new Date().toISOString()
  const recs = await pb.collection('typing_group_challenges').getFullList({
    filter: `class="${turmaId}" && (status="encerrado" || ends_at<="${nowIso}")`,
    sort: '-created',
    expand: 'created_by',
  })
  return recs as unknown as TypingGroupChallenge[]
}

export async function createGroupChallenge(input: {
  turmaId: string
  createdBy: string
  title: string
  metric: 'wpm' | 'accuracy'
  targetValue: number
  deadlineIso: string
}): Promise<TypingGroupChallenge> {
  const rec = await pb.collection('typing_group_challenges').create({
    class: input.turmaId,
    created_by: input.createdBy,
    title: input.title,
    metric: input.metric,
    target_value: input.targetValue,
    ends_at: input.deadlineIso,
    status: 'ativo',
  })
  await joinGroupChallenge(rec.id, input.createdBy)
  return rec as unknown as TypingGroupChallenge
}

export async function joinGroupChallenge(challengeId: string, userId: string): Promise<void> {
  try {
    await pb
      .collection('typing_group_challenge_participants')
      .getFirstListItem(`challenge="${challengeId}" && user="${userId}"`)
    return // já participa
  } catch (err) {
    if (!isNotFound(err)) throw err
  }
  await pb.collection('typing_group_challenge_participants').create({
    challenge: challengeId,
    user: userId,
    best_value: 0,
    reached: false,
  })
}

/** Critério de sessão confiável (mesmo de isReliableSession / labTypingSessions). */
export function isReliableChallengeSession(input: {
  durationSeconds: number
  correctChars: number
  wpm?: number
}): boolean {
  if ((input.durationSeconds || 0) < 5) return false
  if ((input.correctChars || 0) <= 0) return false
  // WPM implausível (>250) = sessão corrompida (ex.: peak salvo no campo errado)
  const wpm = Math.round(input.wpm || 0)
  if (wpm > 250) return false
  return true
}

/** Upsert idempotente do melhor resultado do participante após cada teste confiável. */
export async function upsertGroupChallengeProgressAfterSession(input: {
  turmaId: string
  userId: string
  wpm: number
  accuracy: number
  /** Duração da sessão em segundos (critério de confiabilidade). */
  durationSeconds?: number
  /** Caracteres digitados corretamente (critério de confiabilidade). */
  correctChars?: number
}): Promise<void> {
  if (!input.turmaId || !input.userId) return
  // Sessão curta ou sem acertos (ou WPM implausível) NÃO pode gravar best_value —
  // era o que gerava valores absurdos (ex.: 924 WPM) no placar da turma.
  if (
    !isReliableChallengeSession({
      durationSeconds: input.durationSeconds || 0,
      correctChars: input.correctChars || 0,
      wpm: input.wpm,
    })
  ) {
    return
  }
  const openChallenges = await pb.collection('typing_group_challenges').getFullList({
    filter: activeFilter(input.turmaId),
  })
  for (const ch of openChallenges) {
    let participant: TypingGroupChallengeParticipant
    try {
      participant = (await pb
        .collection('typing_group_challenge_participants')
        .getFirstListItem(
          `challenge="${ch.id}" && user="${input.userId}"`,
        )) as unknown as TypingGroupChallengeParticipant
    } catch (err) {
      if (isNotFound(err)) continue
      throw err
    }
    const newValue = ch.metric === 'wpm' ? input.wpm || 0 : input.accuracy || 0
    const prevBest = participant.best_value || 0
    const newBest = Math.max(prevBest, newValue)
    const reached = newBest >= (ch.target_value || 0)
    if (newBest === prevBest && reached === !!participant.reached) continue
    await pb.collection('typing_group_challenge_participants').update(participant.id, {
      best_value: newBest,
      reached,
    })
  }
}

/** Teto plausível de WPM no placar (mesmo critério dos demais rankings: >250 é corrompido). */
const MAX_PLAUSIBLE_WPM = 250

/**
 * Placar do desafio: melhor valor na métrica do desafio (reached primeiro).
 * Registros do banco NÃO são excluídos nem alterados: o best_value corrompido por
 * upserts antigos (ex.: 924 WPM de sessão de poucos segundos) é CAPADO na leitura
 * contra o melhor WPM real do aluno em typing_sessions (sessões confiáveis).
 */
export async function listGroupChallengeStandings(
  challengeId: string,
  metric: 'wpm' | 'accuracy' = 'wpm',
  classId = 'CtOnline',
): Promise<GroupChallengeStanding[]> {
  const recs = await pb.collection('typing_group_challenge_participants').getFullList({
    filter: `challenge="${challengeId}"`,
    sort: '-best_value',
    expand: 'user',
  })

  // Sessões confiáveis de todos os participantes (uma única consulta p/ capar o placar).
  const userIds = Array.from(
    new Set(
      (recs as unknown as TypingGroupChallengeParticipant[]).map((p) => p.user).filter(Boolean),
    ),
  )
  const realBestByUser = new Map<string, number>()
  if (userIds.length > 0 && metric === 'wpm') {
    try {
      const sessions = await pb.collection('typing_sessions').getFullList({
        filter: `turma = "${classId}"`,
        fields: 'id,user,wpm,duration_seconds,correct_chars',
        requestKey: null,
      })
      for (const s of sessions as unknown as TypingSessionRecord[]) {
        if ((s.duration_seconds || 0) < 5 || (s.correct_chars || 0) <= 0) continue
        const wpm = Math.max(0, Math.round(s.wpm || 0))
        if (wpm <= 0) continue
        const prev = realBestByUser.get(s.user) || 0
        if (wpm > prev) realBestByUser.set(s.user, wpm)
      }
    } catch (err) {
      console.warn(
        '[typingGroupChallenges] Não foi possível validar best_value contra typing_sessions:',
        err,
      )
    }
  }

  return (recs as unknown as TypingGroupChallengeParticipant[])
    .map((p) => {
      let bestValue = p.best_value || 0
      if (metric === 'wpm') {
        // Cap: não pode exceder o melhor WPM real (sessão confiável) do aluno.
        const realBest = realBestByUser.get(p.user)
        if (realBest !== undefined) bestValue = Math.min(bestValue, realBest)
        // Sem sessão confiável conhecida (ou valor implausível isolado): zera o placar.
        else if (bestValue > MAX_PLAUSIBLE_WPM || bestValue < 0) bestValue = 0
      }
      return {
        userId: p.user,
        name: nameOf(p.expand?.user),
        bestValue,
        reached: !!p.reached && bestValue >= (p.best_value || 0) ? !!p.reached : false,
        updated: p.updated,
      }
    })
    .sort((a, b) => {
      if (a.reached !== b.reached) return a.reached ? -1 : 1
      return b.bestValue - a.bestValue
    })
}

/** Fecha automaticamente desafios vencidos (status ativo com ends_at no passado). */
export async function closeExpiredGroupChallenges(turmaId: string): Promise<void> {
  if (!turmaId) return
  const nowIso = new Date().toISOString()
  const expired = await pb.collection('typing_group_challenges').getFullList({
    filter: `class="${turmaId}" && status="ativo" && ends_at<="${nowIso}"`,
  })
  for (const ch of expired) {
    await pb.collection('typing_group_challenges').update(ch.id, { status: 'encerrado' })
  }
}
