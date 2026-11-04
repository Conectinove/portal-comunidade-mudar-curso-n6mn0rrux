import pb from '@/lib/pocketbase/client'
import type {
  CourseRecord,
  LearningTrackCourseLinkRecord,
  LearningTrackRecord,
} from '@/types/community'

export interface LearningTrackWithCourses extends LearningTrackRecord {
  coursesList: CourseRecord[]
  coursesCount: number
  totalDurationHours: number
  progressPercent?: number
  completedCoursesCount?: number
  nextCourse?: CourseRecord | null
  isCompleted?: boolean
}

export interface UpsertTrackPayload {
  id?: string
  title: string
  description?: string
  cover_url?: string
  icon?: string
  color?: string
  active?: boolean
  courseIds?: string[]
}

/**
 * Lista todas as trilhas ativas (ou todas se for admin/gestão).
 */
export async function listActiveLearningTracks(options?: {
  all?: boolean
}): Promise<LearningTrackRecord[]> {
  try {
    const filter = options?.all ? '' : 'active = true'
    return await pb.collection<LearningTrackRecord>('learning_tracks').getFullList({
      filter: filter || undefined,
      sort: '-created',
      requestKey: null,
    })
  } catch (err) {
    console.warn('[listActiveLearningTracks] Erro ao buscar trilhas:', err)
    return []
  }
}

/**
 * Busca uma trilha pelo ID com seus cursos vinculados em ordem.
 */
export async function getLearningTrackById(
  trackId: string,
): Promise<{
  track: LearningTrackRecord
  links: LearningTrackCourseLinkRecord[]
  courses: CourseRecord[]
} | null> {
  if (!trackId) return null
  try {
    const track = await pb.collection<LearningTrackRecord>('learning_tracks').getOne(trackId, {
      requestKey: null,
    })

    const links = await pb
      .collection<LearningTrackCourseLinkRecord>('learning_track_courses')
      .getFullList({
        filter: `track = "${trackId}"`,
        sort: 'order,created',
        requestKey: null,
      })

    // Carregar os registros de cursos
    const courseIds = links.map((l) => l.course).filter(Boolean)
    let courses: CourseRecord[] = []
    if (courseIds.length > 0) {
      try {
        const filterStr = courseIds.map((id) => `id = "${id}"`).join(' || ')
        const fetched = await pb.collection<CourseRecord>('courses').getFullList({
          filter: filterStr,
          requestKey: null,
        })
        const map = new Map(fetched.map((c) => [c.id, c]))
        courses = courseIds.map((id) => map.get(id)).filter(Boolean) as CourseRecord[]
      } catch {
        /* fallback */
      }
    }

    return { track, links, courses }
  } catch (err) {
    console.warn(`[getLearningTrackById] Falha ao buscar trilha ${trackId}:`, err)
    return null
  }
}

/**
 * Cria ou atualiza uma trilha de aprendizagem no Admin.
 */
export async function upsertLearningTrack(
  payload: UpsertTrackPayload,
): Promise<LearningTrackRecord> {
  const data: Partial<LearningTrackRecord> = {
    title: payload.title.trim(),
    description: payload.description || '',
    cover_url: payload.cover_url || '',
    icon: payload.icon || 'GraduationCap',
    color: payload.color || '#6366f1',
    active: payload.active !== undefined ? payload.active : true,
  }

  let record: LearningTrackRecord
  if (payload.id) {
    record = await pb
      .collection<LearningTrackRecord>('learning_tracks')
      .update(payload.id, data, { requestKey: null })
  } else {
    record = await pb
      .collection<LearningTrackRecord>('learning_tracks')
      .create(data, { requestKey: null })
  }

  // Atualizar cursos vinculados se fornecidos
  if (payload.courseIds) {
    await syncTrackCourses(record.id, payload.courseIds)
  }

  return record
}

/**
 * Sincroniza a ordem e cursos de uma trilha.
 */
export async function syncTrackCourses(trackId: string, courseIds: string[]): Promise<void> {
  if (!trackId) return

  // 1. Remove vínculos antigos
  try {
    const existing = await pb
      .collection<LearningTrackCourseLinkRecord>('learning_track_courses')
      .getFullList({
        filter: `track = "${trackId}"`,
        requestKey: null,
      })
    for (const item of existing) {
      await pb.collection('learning_track_courses').delete(item.id, { requestKey: null })
    }
  } catch (err) {
    console.warn('[syncTrackCourses] Aviso ao limpar vínculos antigos:', err)
  }

  // 2. Insere na ordem correta
  for (let idx = 0; idx < courseIds.length; idx++) {
    const courseId = courseIds[idx]
    if (!courseId) continue
    try {
      await pb.collection('learning_track_courses').create(
        {
          track: trackId,
          course: courseId,
          order: idx + 1,
        },
        { requestKey: null },
      )
    } catch (err) {
      console.warn(
        `[syncTrackCourses] Erro ao vincular curso ${courseId} à trilha ${trackId}:`,
        err,
      )
    }
  }
}

/**
 * Deleta uma trilha e seus vínculos.
 */
export async function deleteLearningTrack(trackId: string): Promise<boolean> {
  if (!trackId) return false
  try {
    // 1. Remove vínculos
    const existing = await pb
      .collection<LearningTrackCourseLinkRecord>('learning_track_courses')
      .getFullList({
        filter: `track = "${trackId}"`,
        requestKey: null,
      })
    for (const item of existing) {
      await pb.collection('learning_track_courses').delete(item.id, { requestKey: null })
    }
    // 2. Remove trilha
    await pb.collection('learning_tracks').delete(trackId, { requestKey: null })
    return true
  } catch (err) {
    console.warn('[deleteLearningTrack] Falha ao deletar trilha:', err)
    return false
  }
}

/**
 * Notifica o aluno no sino ao atingir 100% de conclusão da trilha.
 */
export async function notifyTrackCompleted(trackTitle: string, userId?: string): Promise<void> {
  const targetUser = userId || pb.authStore?.record?.id
  if (!targetUser) return

  try {
    const { createInAppNotification } = await import('@/services/feedNotificationService')
    await createInAppNotification({
      userId: targetUser,
      title: `🏆 Parabéns! Trilha "${trackTitle}" 100% concluída!`,
      body: `Você completou todos os cursos da trilha "${trackTitle}". Seu domínio e dedicação merecem destaque! [origem:/comunidade/trilhas]`,
    })
  } catch (err) {
    console.warn('[notifyTrackCompleted] Falha ao notificar conclusão da trilha:', err)
  }
}
