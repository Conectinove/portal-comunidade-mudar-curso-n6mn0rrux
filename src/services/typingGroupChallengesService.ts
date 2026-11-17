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

/** Upsert idempotente do melhor resultado do participante após cada teste confiável. */
export async function upsertGroupChallengeProgressAfterSession(input: {
  turmaId: string
  userId: string
  wpm: number
  accuracy: number
}): Promise<void> {
  if (!input.turmaId || !input.userId) return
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

/** Placar do desafio: melhor valor na métrica do desafio (reached primeiro). */
export async function listGroupChallengeStandings(
  challengeId: string,
  metric: 'wpm' | 'accuracy' = 'wpm',
): Promise<GroupChallengeStanding[]> {
  const recs = await pb.collection('typing_group_challenge_participants').getFullList({
    filter: `challenge="${challengeId}"`,
    sort: '-best_value',
    expand: 'user',
  })
  return (recs as unknown as TypingGroupChallengeParticipant[])
    .map((p) => ({
      userId: p.user,
      name: nameOf(p.expand?.user),
      bestValue: p.best_value || 0,
      reached: !!p.reached,
      updated: p.updated,
    }))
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
