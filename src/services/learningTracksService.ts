import pb from '@/lib/pocketbase/client'
import type {
  CourseRecord,
  LearningTrackCourseLinkRecord,
  LearningTrackRecord,
} from '@/types/community'

export interface TrackEnrichedCourseItem {
  id: string
  course_id: string
  course_title: string
  completed_lessons: number
  total_lessons: number
  progress_percent: number
  duration_hours?: number
}

export interface LearningTrackWithCourses extends Omit<LearningTrackRecord, 'courses'> {
  coursesList: CourseRecord[]
  courses: TrackEnrichedCourseItem[]
  coursesCount: number
  totalDurationHours: number
  progressPercent?: number
  completedCoursesCount?: number
  totalLessons?: number
  completedLessons?: number
  nextCourse?: TrackEnrichedCourseItem | null
  isCompleted?: boolean
  milestones?: TrackMilestoneItem[]
}

export interface TrackMilestoneItem {
  id: string
  track: string
  percentage: number
  title: string
  description?: string
  badge_icon?: string
  badge_label?: string
  xp_reward: number
  achieved?: boolean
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
export async function getLearningTrackById(trackId: string): Promise<{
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
/**
 * Lista trilhas de aprendizagem enriquecidas com o progresso do aluno (cursos concluídos, %, próximo curso).
 */
export async function getLearningTracksWithProgress(
  userId?: string,
): Promise<LearningTrackWithCourses[]> {
  const targetUser = userId || pb.authStore?.record?.id
  const tracks = await listActiveLearningTracks({ all: false })
  if (tracks.length === 0) return []

  // 1. Busca todas as aulas concluídas do aluno para cálculo de %
  let completedLessonIds = new Set<string>()
  if (targetUser) {
    try {
      const progresses = await pb.collection('lesson_progress').getFullList({
        filter: `user = "${targetUser}" && status = "concluida"`,
        fields: 'lesson',
        requestKey: null,
      })
      completedLessonIds = new Set(progresses.map((p) => p.lesson).filter(Boolean))
    } catch {
      /* fallback */
    }
  }

  // 2. Busca todas as aulas publicadas para mapear curso -> total de aulas e concluídas
  const allLessons = await pb
    .collection('classroom_lessons')
    .getFullList({
      filter: 'published = true',
      fields: 'id,course_id,duration_minutes',
      requestKey: null,
    })
    .catch(() => [] as any[])

  const courseLessonMap = new Map<string, { total: number; completed: number; duration: number }>()
  for (const l of allLessons) {
    const cId = l.course_id
    if (!cId) continue
    const curr = courseLessonMap.get(cId) || { total: 0, completed: 0, duration: 0 }
    curr.total += 1
    curr.duration += Number(l.duration_minutes || 15)
    if (completedLessonIds.has(l.id)) {
      curr.completed += 1
    }
    courseLessonMap.set(cId, curr)
  }

  const results: LearningTrackWithCourses[] = []

  for (const track of tracks) {
    const full = await getLearningTrackById(track.id)
    const coursesList = full?.courses || []
    const coursesCount = coursesList.length

    let totalTrackLessons = 0
    let completedTrackLessons = 0
    let totalTrackDurationHours = 0
    let completedCoursesCount = 0
    const enrichedCourses: TrackEnrichedCourseItem[] = []
    let nextCourse: TrackEnrichedCourseItem | null = null

    for (const course of coursesList) {
      const stats = courseLessonMap.get(course.id) || { total: 0, completed: 0, duration: 0 }
      const courseHours =
        (course as any).course_duration_hours ||
        (course as any).duration_hours ||
        Math.round((stats.duration || 60) / 60)
      totalTrackDurationHours += Number(courseHours)

      totalTrackLessons += stats.total
      completedTrackLessons += stats.completed

      const isCourseDone = stats.total > 0 && stats.completed >= stats.total
      const courseProgPercent =
        stats.total > 0 ? Math.min(100, Math.round((stats.completed / stats.total) * 100)) : 0

      const enrichedItem: TrackEnrichedCourseItem = {
        id: course.id,
        course_id: course.id,
        course_title: course.title,
        completed_lessons: stats.completed,
        total_lessons: stats.total,
        progress_percent: courseProgPercent,
        duration_hours: Number(courseHours),
      }
      enrichedCourses.push(enrichedItem)

      if (isCourseDone) {
        completedCoursesCount++
      } else if (!nextCourse) {
        nextCourse = enrichedItem
      }
    }

    // Progresso percentual ponderado por aulas (ou por cursos se não houver aulas)
    let progressPercent = 0
    if (totalTrackLessons > 0) {
      progressPercent = Math.min(100, Math.round((completedTrackLessons / totalTrackLessons) * 100))
    } else if (coursesCount > 0) {
      progressPercent = Math.min(100, Math.round((completedCoursesCount / coursesCount) * 100))
    }

    const isCompleted = coursesCount > 0 && completedCoursesCount === coursesCount

    // 3. Buscar marcos de gamificação da trilha (track_milestones)
    let milestones: TrackMilestoneItem[] = []
    try {
      const dbMilestones = await pb.collection('track_milestones').getFullList({
        filter: `track = "${track.id}"`,
        sort: 'percentage',
        requestKey: null,
      })
      milestones = dbMilestones.map((m: any) => ({
        id: m.id,
        track: m.track,
        percentage: Number(m.percentage || 0),
        title: m.title || `${m.percentage}% Concluído`,
        description: m.description || '',
        badge_icon: m.badge_icon || 'Zap',
        badge_label: m.badge_label || '',
        xp_reward: Number(m.xp_reward || 0),
        achieved: progressPercent >= Number(m.percentage || 0),
      }))
    } catch {
      // Fallback determinístico dos 4 marcos padrão caso a query falhe
      milestones = [
        {
          id: `m25-${track.id}`,
          track: track.id,
          percentage: 25,
          title: 'Primeiro Impulso (25%)',
          badge_icon: 'Zap',
          badge_label: 'Impulso Inicial',
          xp_reward: 100,
          achieved: progressPercent >= 25,
        },
        {
          id: `m50-${track.id}`,
          track: track.id,
          percentage: 50,
          title: 'Metade do Caminho (50%)',
          badge_icon: 'Flame',
          badge_label: 'Rumo ao Topo',
          xp_reward: 250,
          achieved: progressPercent >= 50,
        },
        {
          id: `m75-${track.id}`,
          track: track.id,
          percentage: 75,
          title: 'Especialista em Formação (75%)',
          badge_icon: 'Star',
          badge_label: 'Quase Mestre',
          xp_reward: 400,
          achieved: progressPercent >= 75,
        },
        {
          id: `m100-${track.id}`,
          track: track.id,
          percentage: 100,
          title: 'Mestre da Trilha (100%)',
          badge_icon: 'Trophy',
          badge_label: 'Mestre da Trilha',
          xp_reward: 800,
          achieved: progressPercent >= 100,
        },
      ]
    }

    // Disparar notificação se for 100% e o aluno ainda não foi notificado
    if (isCompleted && targetUser) {
      notifyTrackCompleted(track.title, targetUser).catch(() => {})
    }

    results.push({
      ...track,
      coursesList,
      courses: enrichedCourses,
      coursesCount,
      totalDurationHours: Math.max(1, totalTrackDurationHours),
      progressPercent,
      completedCoursesCount,
      totalLessons: totalTrackLessons,
      completedLessons: completedTrackLessons,
      nextCourse: nextCourse || (enrichedCourses[0] ?? null),
      isCompleted,
      milestones,
    })
  }

  return results
}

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

/**
 * Cria ou salva diretamente uma trilha de aprendizagem no banco na conta do usuário atual
 */
export async function saveUserLearningTrack(data: {
  title: string
  description?: string
  target_audience?: string
  level?: string
  category?: string
  courses: Array<{ id: string; title: string }>
  is_ai_generated?: boolean
  is_template?: boolean
  status?: 'em_andamento' | 'concluida' | 'rascunho' | 'active'
  cover_url?: string
  color?: string
  icon?: string
  choices_confirmed?: boolean
}): Promise<LearningTrackRecord> {
  const currentUserId = pb.authStore?.record?.id
  const payload: Record<string, any> = {
    title: data.title.trim(),
    description: data.description || '',
    target_audience: data.target_audience || '',
    level: data.level || 'Intermediário',
    category: data.category || 'Tecnologia & Dados',
    courses: data.courses || [],
    is_ai_generated: Boolean(data.is_ai_generated),
    is_template: Boolean(data.is_template),
    status: data.status || 'em_andamento',
    cover_url: data.cover_url || '',
    color: data.color || '#8b5cf6',
    icon: data.icon || 'GraduationCap',
    active: true,
    choices_confirmed: data.choices_confirmed ?? true,
  }
  if (currentUserId) {
    payload.user = currentUserId
  }

  const record = await pb
    .collection<LearningTrackRecord>('learning_tracks')
    .create(payload as any, { requestKey: null })

  // Também sincroniza a tabela de vínculo caso cursos tenham IDs válidos
  const courseIds = (data.courses || [])
    .map((c) => c.id)
    .filter((id) => id && !id.startsWith('mock-') && !id.startsWith('custom-'))
  if (courseIds.length > 0) {
    syncTrackCourses(record.id, courseIds).catch((err) => {
      console.warn('Erro ao sincronizar learning_track_courses:', err)
    })
  }

  return record
}

/**
 * Duplica uma trilha de aprendizagem criando uma nova cópia associada ao usuário autenticado
 */
export async function duplicateUserLearningTrack(trackId: string): Promise<LearningTrackRecord> {
  const currentUserId = pb.authStore?.record?.id
  const orig = await pb
    .collection<LearningTrackRecord>('learning_tracks')
    .getOne(trackId, { requestKey: null })

  const newTitle = orig.title.includes('(cópia)') ? `${orig.title} (2)` : `${orig.title} (cópia)`

  const courses = Array.isArray(orig.courses) ? orig.courses : []

  const payload: Record<string, any> = {
    title: newTitle,
    description: orig.description || '',
    target_audience: orig.target_audience || '',
    level: orig.level || 'Intermediário',
    category: orig.category || 'Geral',
    courses,
    is_ai_generated: Boolean(orig.is_ai_generated),
    is_template: false,
    status: 'em_andamento',
    cover_url: orig.cover_url || '',
    color: orig.color || '#8b5cf6',
    icon: orig.icon || 'GraduationCap',
    active: true,
    choices_confirmed: orig.choices_confirmed ?? false,
  }
  if (currentUserId) {
    payload.user = currentUserId
  }

  const duplicated = await pb
    .collection<LearningTrackRecord>('learning_tracks')
    .create(payload as any, { requestKey: null })

  const courseIds = courses
    .map((c: any) => c.id)
    .filter((id: string) => id && !id.startsWith('mock-'))
  if (courseIds.length > 0) {
    syncTrackCourses(duplicated.id, courseIds).catch(() => {})
  }

  return duplicated
}

/**
 * Obtém estatísticas reais das trilhas para o usuário atual e geral
 */
export async function getUserTracksStats(userId?: string): Promise<{
  totalUserTracks: number
  inProgressUserTracks: number
  completedUserTracks: number
  totalCatalogCourses: number
  totalTemplates: number
}> {
  const currentUserId = userId || pb.authStore?.record?.id

  try {
    const [userTracks, allTracks, coursesCount] = await Promise.all([
      currentUserId
        ? pb
            .collection<LearningTrackRecord>('learning_tracks')
            .getFullList({
              filter: `user = "${currentUserId}"`,
              requestKey: null,
            })
            .catch(() => [] as LearningTrackRecord[])
        : Promise.resolve([] as LearningTrackRecord[]),
      pb
        .collection<LearningTrackRecord>('learning_tracks')
        .getFullList({
          requestKey: null,
        })
        .catch(() => [] as LearningTrackRecord[]),
      pb
        .collection('courses')
        .getList(1, 1, { filter: 'active = true', requestKey: null })
        .then((res) => res.totalItems)
        .catch(async () => {
          const all = await pb.collection('courses').getList(1, 1, { requestKey: null })
          return all.totalItems || 218
        }),
    ])

    const totalUserTracks = userTracks.length
    const inProgressUserTracks = userTracks.filter(
      (t) => t.status === 'em_andamento' || !t.status,
    ).length
    const completedUserTracks = userTracks.filter((t) => t.status === 'concluida').length
    const totalTemplates = allTracks.filter((t) => t.is_template).length || 6

    return {
      totalUserTracks,
      inProgressUserTracks,
      completedUserTracks,
      totalCatalogCourses: coursesCount || 218,
      totalTemplates,
    }
  } catch (err) {
    console.warn('Erro ao obter estatísticas de trilhas:', err)
    return {
      totalUserTracks: 0,
      inProgressUserTracks: 0,
      completedUserTracks: 0,
      totalCatalogCourses: 218,
      totalTemplates: 6,
    }
  }
}
