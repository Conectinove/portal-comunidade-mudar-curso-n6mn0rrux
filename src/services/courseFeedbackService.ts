/**
 * Serviço de Feedback e Avaliações de Cursos - MudarCurso
 *
 * Gerencia submissão, atualização e listagem de avaliações (1-5 estrelas + comentário + módulo)
 * para a coleção PocketBase `course_feedback`.
 */

import pb from '@/lib/pocketbase/client'

export interface CourseFeedbackRecord {
  id: string
  course: string
  user: string
  rating: number
  comment?: string
  modulo?: string
  created: string
  updated: string
  expand?: {
    user?: {
      id: string
      name?: string
      email?: string
      avatar?: string
    }
    course?: {
      id: string
      title?: string
      name?: string
    }
  }
}

export interface CourseFeedbackStats {
  total: number
  average: number
  distribution: {
    5: number
    4: number
    3: number
    2: number
    1: number
  }
}

export interface SubmitFeedbackPayload {
  courseId: string
  userId: string
  rating: number
  comment?: string
  modulo?: string
}

/**
 * Lista feedbacks de um curso específico (ordenados por mais recentes)
 */
export async function getCourseFeedbacks(courseId: string): Promise<CourseFeedbackRecord[]> {
  try {
    const records = await pb.collection('course_feedback').getFullList<CourseFeedbackRecord>({
      filter: `course = "${courseId}"`,
      sort: '-created',
      expand: 'user,course',
      requestKey: null,
    })
    return records
  } catch (err) {
    console.warn('[courseFeedbackService] Erro ao listar avaliações do curso:', err)
    return []
  }
}

/**
 * Busca a avaliação existente de um usuário específico para um curso
 */
export async function getUserCourseFeedback(
  courseId: string,
  userId: string,
): Promise<CourseFeedbackRecord | null> {
  try {
    const record = await pb
      .collection('course_feedback')
      .getFirstListItem<CourseFeedbackRecord>(`course = "${courseId}" && user = "${userId}"`, {
        expand: 'user',
        requestKey: null,
      })
    return record
  } catch {
    return null
  }
}

/**
 * Submete ou atualiza uma avaliação (upsert)
 */
export async function submitOrUpdateFeedback(
  payload: SubmitFeedbackPayload,
): Promise<CourseFeedbackRecord> {
  const existing = await getUserCourseFeedback(payload.courseId, payload.userId)

  const data = {
    course: payload.courseId,
    user: payload.userId,
    rating: Math.max(1, Math.min(5, Math.round(payload.rating))),
    comment: (payload.comment || '').trim(),
    modulo: (payload.modulo || '').trim(),
  }

  if (existing) {
    const updated = await pb
      .collection('course_feedback')
      .update<CourseFeedbackRecord>(existing.id, data, {
        expand: 'user,course',
      })
    return updated
  }

  const created = await pb.collection('course_feedback').create<CourseFeedbackRecord>(data, {
    expand: 'user,course',
  })
  return created
}

/**
 * Calcula estatísticas (média e distribuição) de uma lista de feedbacks
 */
export function calculateFeedbackStats(feedbacks: CourseFeedbackRecord[]): CourseFeedbackStats {
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  if (!feedbacks || feedbacks.length === 0) {
    return {
      total: 0,
      average: 5.0,
      distribution,
    }
  }

  let sum = 0
  for (const item of feedbacks) {
    const r = Math.max(1, Math.min(5, Math.round(item.rating))) as 1 | 2 | 3 | 4 | 5
    distribution[r] = (distribution[r] || 0) + 1
    sum += r
  }

  const total = feedbacks.length
  const average = total > 0 ? Number((sum / total).toFixed(1)) : 5.0

  return {
    total,
    average,
    distribution,
  }
}

/**
 * Lista todos os feedbacks do portal (para o painel Admin Master)
 */
export async function getAllCourseFeedbacks(): Promise<CourseFeedbackRecord[]> {
  try {
    const records = await pb.collection('course_feedback').getFullList<CourseFeedbackRecord>({
      sort: '-created',
      expand: 'user,course',
      requestKey: null,
    })
    return records
  } catch (err) {
    console.warn('[courseFeedbackService] Erro ao listar todas as avaliações:', err)
    return []
  }
}

/**
 * Exclui um feedback (apenas autor ou Admin Master)
 */
export async function deleteCourseFeedback(feedbackId: string): Promise<boolean> {
  try {
    await pb.collection('course_feedback').delete(feedbackId)
    return true
  } catch (err) {
    console.error('[courseFeedbackService] Erro ao excluir feedback:', err)
    return false
  }
}
