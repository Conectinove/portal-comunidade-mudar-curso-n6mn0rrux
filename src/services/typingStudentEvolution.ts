// Serviço: sessões confiáveis de um aluno específico (evolução por aluno).
// Critério confiável do lab: duration_seconds >= 5 && correct_chars > 0 && wpm > 0.

import type { TypingSessionRecord } from './labTypingSessions'

const RELIABLE_FILTER = 'duration_seconds >= 5 && correct_chars > 0 && wpm > 0'

export async function fetchStudentEvolutionSessions(
  userId: string,
  limit = 500,
): Promise<TypingSessionRecord[]> {
  const { pb } = await import('@/lib/pocketbase/client')
  const sessions: TypingSessionRecord[] = []
  let page = 1
  const perPage = Math.min(limit, 200)

  while (sessions.length < limit) {
    const batch = await pb.collection('typing_sessions').getList(page, perPage, {
      filter: pb.filter(`user = {:uid} && ${RELIABLE_FILTER}`, { uid: userId }),
      sort: 'created',
    })
    sessions.push(...(batch.items as unknown as TypingSessionRecord[]))
    if (page >= batch.totalPages || batch.items.length === 0) break
    page += 1
  }
  return sessions
}
