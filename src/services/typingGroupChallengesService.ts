import { ClientResponseError } from 'pocketbase'
import pb from '@/lib/pocketbase/client'

/**
 * Serviço de desafios de grupo da /typing-lab.
 *
 * Coleções (migração 1772622600):
 * - typing_group_challenges: turma (id), createdBy (user id), title, metric ('wpm'|'accuracy'),
 *   targetValue, deadline (ISO string), status ('open'|'closed')
 * - typing_group_challenge_participants: challenge (id), user (id), bestWpm, bestAccuracy, reached
 *
 * Participação: o aluno entra uma única vez (challenge+user); após cada teste confiável
 * (isReliableSession) o melhor valor do participante é atualizado (upsert idempotente).
 */

export interface TypingGroupChallenge {
  id: string
  turma: string
  createdBy: string
  title: string
  metric: 'wpm' | 'accuracy'
  targetValue: number
  deadline: string
  status: 'open' | 'closed'
  created: string
  updated: string
  expand?: {
    createdBy?: { id: string; name?: string; email?: string }
  }
}

export interface TypingGroupChallengeParticipant {
  id: string
  challenge: string
  user: string
  bestWpm: number
  bestAccuracy: number
  reached: boolean
  updated: string
  expand?: {
    user?: { id: string; name?: string; email?: string }
  }
}

export interface GroupChallengeStanding {
  userId: string
  name: string
  bestWpm: number
  bestAccuracy: number
  reached: boolean
  updated: string
}

function nameOf(user?: { name?: string; email?: string }): string {
  return user?.name || user?.email?.split('@')[0] || 'Aluno'
}

export async function listOpenGroupChallengesForClass(
  turmaId: string,
): Promise<TypingGroupChallenge[]> {
  if (!turmaId) return []
  const nowIso = new Date().toISOString()
  const recs = await pb.collection('typing_group_challenges').getFullList({
    filter: `turma="${turmaId}" && status="open" && deadline>"${nowIso}"`,
    sort: '-created',
    expand: 'createdBy',
  })
  return recs as unknown as TypingGroupChallenge[]
}

export async function listClosedGroupChallengesForClass(
  turmaId: string,
): Promise<TypingGroupChallenge[]> {
  if (!turmaId) return []
  const nowIso = new Date().toISOString()
  const recs = await pb.collection('typing_group_challenges').getFullList({
    filter: `turma="${turmaId}" && (status="closed" || deadline<="${nowIso}")`,
    sort: '-created',
    expand: 'createdBy',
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
    turma: input.turmaId,
    createdBy: input.createdBy,
    title: input.title,
    metric: input.metric,
    targetValue: input.targetValue,
    deadline: input.deadlineIso,
    status: 'open',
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
    if (!(err instanceof ClientResponseError) || err.status !== 404) throw err
  }
  await pb.collection('typing_group_challenge_participants').create({
    challenge: challengeId,
    user: userId,
    bestWpm: 0,
    bestAccuracy: 0,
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
  const nowIso = new Date().toISOString()
  const openChallenges = await pb.collection('typing_group_challenges').getFullList({
    filter: `turma="${input.turmaId}" && status="open" && deadline>"${nowIso}"`,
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
      if ((err as ClientResponseError)?.status === 404) continue
      throw err
    }
    const metricIsWpm = ch.metric === 'wpm'
    const prevBest = metricIsWpm ? participant.bestWpm || 0 : participant.bestAccuracy || 0
    const newBest = Math.max(prevBest, metricIsWpm ? input.wpm || 0 : input.accuracy || 0)
    const reached = newBest >= (ch.targetValue || 0)
    if (newBest === prevBest && reached === !!participant.reached) continue
    await pb.collection('typing_group_challenge_participants').update(participant.id, {
      bestWpm: metricIsWpm ? newBest : participant.bestWpm || 0,
      bestAccuracy: metricIsWpm ? participant.bestAccuracy || 0 : newBest,
      reached,
    })
  }
}

/** Placar do desafio: ordena pela métrica do desafio (quem atingiu primeiro, depois melhor valor). */
export async function listGroupChallengeStandings(
  challengeId: string,
  metric: 'wpm' | 'accuracy' = 'wpm',
): Promise<GroupChallengeStanding[]> {
  const recs = await pb.collection('typing_group_challenge_participants').getFullList({
    filter: `challenge="${challengeId}"`,
    sort: metric === 'wpm' ? '-bestWpm' : '-bestAccuracy',
    expand: 'user',
  })
  return (recs as unknown as TypingGroupChallengeParticipant[]).map((p) => ({
    userId: p.user,
    name: nameOf(p.expand?.user),
    bestWpm: p.bestWpm || 0,
    bestAccuracy: p.bestAccuracy || 0,
    reached: !!p.reached,
    updated: p.updated,
  }))
}
