import pb from '@/lib/pocketbase/client'

export interface VideoFeedbackRecord {
  id: string
  user: string
  lesson_id: string
  course_id?: string
  user_name?: string
  rating: number // 1 a 5
  comment?: string
  video_timestamp?: number
  created: string
  updated: string
  expand?: {
    user?: {
      id: string
      name?: string
      email?: string
      avatar?: string
    }
  }
}

export interface SubmitVideoFeedbackPayload {
  lessonId?: string
  lesson_id?: string
  courseId?: string
  course_id?: string
  userId?: string
  user_id?: string
  userName?: string
  user_name?: string
  rating: number
  comment?: string
  videoTimestamp?: number
  video_timestamp?: number
}

const LOCAL_STORAGE_PREFIX = 'mudarcurso_video_feedback_'

function getLocalKey(userId: string, lessonId: string): string {
  return `${LOCAL_STORAGE_PREFIX}${userId}_${lessonId}`
}

/**
 * Busca o feedback do aluno atual para a aula de vídeo
 */
export async function getUserVideoFeedback(
  lessonId: string,
  userId: string,
): Promise<VideoFeedbackRecord | null> {
  if (!lessonId) return null

  // Fallback local primeiro se existir
  let localFeedback: VideoFeedbackRecord | null = null
  try {
    const raw = localStorage.getItem(getLocalKey(userId || 'anon', lessonId))
    if (raw) localFeedback = JSON.parse(raw)
  } catch {
    /* intentionally ignored */
  }

  if (!userId) return localFeedback

  try {
    const record = await pb
      .collection('video_feedback')
      .getFirstListItem<VideoFeedbackRecord>(`user = "${userId}" && lesson_id = "${lessonId}"`)
    if (record) {
      try {
        localStorage.setItem(getLocalKey(userId, lessonId), JSON.stringify(record))
      } catch {
        /* intentionally ignored */
      }
      return record
    }
  } catch {
    // Não encontrado
  }

  return localFeedback
}

/**
 * Envia ou atualiza a avaliação do vídeo pelo aluno
 */
export async function submitOrUpdateVideoFeedback(
  payload: SubmitVideoFeedbackPayload,
): Promise<VideoFeedbackRecord> {
  const lessonId = payload.lessonId || payload.lesson_id || ''
  const courseId = payload.courseId || payload.course_id || ''
  const userId = payload.userId || payload.user_id || ''
  const userName = payload.userName || payload.user_name || 'Aluno'
  const rating = payload.rating
  const comment = payload.comment
  const videoTimestamp =
    typeof payload.videoTimestamp === 'number'
      ? payload.videoTimestamp
      : typeof payload.video_timestamp === 'number'
        ? payload.video_timestamp
        : 0

  const sanitizedRating = Math.min(5, Math.max(1, Math.round(rating)))
  const data = {
    user: userId || 'anon',
    lesson_id: lessonId,
    course_id: courseId || '',
    user_name: userName || 'Aluno',
    rating: sanitizedRating,
    comment: comment?.trim() || '',
    video_timestamp:
      typeof videoTimestamp === 'number' ? Math.max(0, Math.round(videoTimestamp)) : 0,
  }

  // Atualiza cache local
  const simulatedRecord: VideoFeedbackRecord = {
    id: `local-${Date.now()}`,
    ...data,
    created: new Date().toISOString(),
    updated: new Date().toISOString(),
  }
  try {
    localStorage.setItem(getLocalKey(userId || 'anon', lessonId), JSON.stringify(simulatedRecord))
  } catch {
    /* intentionally ignored */
  }

  if (!userId) return simulatedRecord

  try {
    const existing = await getUserVideoFeedback(lessonId, userId)
    if (existing && !existing.id.startsWith('local-')) {
      const updated = await pb
        .collection('video_feedback')
        .update<VideoFeedbackRecord>(existing.id, data)
      try {
        localStorage.setItem(getLocalKey(userId, lessonId), JSON.stringify(updated))
      } catch {
        /* intentionally ignored */
      }
      return updated
    } else {
      const created = await pb.collection('video_feedback').create<VideoFeedbackRecord>(data)
      try {
        localStorage.setItem(getLocalKey(userId, lessonId), JSON.stringify(created))
      } catch {
        /* intentionally ignored */
      }
      return created
    }
  } catch (err) {
    console.warn(
      '[videoFeedbackService] Erro ao salvar feedback no PocketBase, usando cache local:',
      err,
    )
    return simulatedRecord
  }
}

/**
 * Alias para submitOrUpdateVideoFeedback
 */
export const saveVideoFeedback = submitOrUpdateVideoFeedback

/**
 * Lista todos os feedbacks de uma aula (para professores/administradores)
 */
export async function getLessonVideoFeedbacks(lessonId: string): Promise<VideoFeedbackRecord[]> {
  if (!lessonId) return []

  try {
    const records = await pb.collection('video_feedback').getFullList<VideoFeedbackRecord>({
      filter: `lesson_id = "${lessonId}"`,
      sort: '-created',
      expand: 'user',
    })
    return records
  } catch (err) {
    console.warn('[videoFeedbackService] Erro ao listar feedbacks da aula:', err)
    return []
  }
}

/**
 * Alias para getLessonVideoFeedbacks
 */
export const listLessonVideoFeedbacks = getLessonVideoFeedbacks

/**
 * Estatísticas rápidas de feedback de vídeo
 */
export function calculateVideoFeedbackStats(feedbacks: VideoFeedbackRecord[]) {
  if (!feedbacks.length) {
    return { average: 0, count: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } }
  }

  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
  let sum = 0

  for (const f of feedbacks) {
    const r = Math.min(5, Math.max(1, Math.round(f.rating))) as 1 | 2 | 3 | 4 | 5
    distribution[r] = (distribution[r] || 0) + 1
    sum += r
  }

  return {
    average: Math.round((sum / feedbacks.length) * 10) / 10,
    count: feedbacks.length,
    distribution,
  }
}
