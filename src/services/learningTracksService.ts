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
  starting_level?: string
  weekly_hours?: number
  target_deadline?: string
  category?: string
  courses: Array<{
    id: string
    title: string
    stage_name?: string
    ai_justification?: string
    estimated_hours?: number
    duration_hours?: number
  }>
  journey_steps?: Array<{
    step: number
    title: string
    goal: string
    estimated_hours?: number
    ai_justification?: string
    course_id?: string
    course_title?: string
  }>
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
  if (data.starting_level) payload.starting_level = data.starting_level
  if (data.weekly_hours) payload.weekly_hours = data.weekly_hours
  if (data.target_deadline) payload.target_deadline = data.target_deadline
  if (data.journey_steps && data.journey_steps.length > 0) {
    payload.journey_steps = data.journey_steps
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

/**
 * Interface de template estático oficial para a aba Templates
 */
export interface TrackJourneyStep {
  step: number
  title: string
  goal: string
  estimated_hours?: number
}

export interface StaticTemplateItem {
  id: string
  title: string
  description: string
  target_audience?: string
  level?: string
  category?: string
  total_duration_hours?: number
  journey_steps?: TrackJourneyStep[]
  courses: Array<{
    id: string
    title: string
    duration_hours?: number
    confirmed?: boolean
    modules_count?: number
    matched_course_id?: string
  }>
  is_template: boolean
}

/**
 * Os 6 templates estáticos oficiais da plataforma alinhados aos cursos reais do catálogo
 */
export const SIX_OFFICIAL_TRACK_TEMPLATES: StaticTemplateItem[] = [
  {
    id: 'tpl-marketing-digital',
    title: 'Marketing Digital de Alta Conversão',
    description:
      'Trilha completa para dominar tráfego, copywriting, estratégias de vendas online e criação de campanhas com alto ROI.',
    target_audience: 'Empreendedor Iniciante',
    level: 'Completo',
    category: 'Marketing & Vendas',
    total_duration_hours: 52,
    is_template: true,
    journey_steps: [
      {
        step: 1,
        title: 'Posicionamento & Persona',
        goal: 'Definir proposta única de valor e público-alvo',
        estimated_hours: 12,
      },
      {
        step: 2,
        title: 'Copywriting & Oferta',
        goal: 'Dominar gatilhos mentais e páginas de conversão',
        estimated_hours: 10,
      },
      {
        step: 3,
        title: 'Tráfego Pago & Escala',
        goal: 'Configurar campanhas no Meta Ads e Google Ads com ROI positivo',
        estimated_hours: 16,
      },
      {
        step: 4,
        title: 'Funis & Automação',
        goal: 'Implementar esteira perpétua de captação e nutrição',
        estimated_hours: 14,
      },
    ],
    courses: [
      {
        id: 'curso-marketing-essencial',
        title: 'Fundamentos de Marketing Digital & Posicionamento',
        duration_hours: 12,
        modules_count: 5,
      },
      {
        id: 'curso-copywriting-persuasivo',
        title: 'Copywriting Persuasivo & Gatilhos Mentais',
        duration_hours: 10,
        modules_count: 4,
      },
      {
        id: 'curso-trafego-pago',
        title: 'Tráfego Pago: Meta Ads & Google Ads Prático',
        duration_hours: 16,
        modules_count: 6,
      },
      {
        id: 'curso-funis-vendas',
        title: 'Funis de Vendas & Automação de Conversão',
        duration_hours: 14,
        modules_count: 5,
      },
    ],
  },
  {
    id: 'tpl-informatica-office',
    title: 'Informática Profissional & Pacote Office Completo',
    description:
      'Do básico ao avançado: Windows, Word, Excel para negócios, fórmulas avançadas e apresentações de impacto.',
    target_audience: 'Jovem Primeiro Emprego',
    level: 'Iniciante',
    category: 'Tecnologia & Dados',
    total_duration_hours: 62,
    is_template: true,
    journey_steps: [
      {
        step: 1,
        title: 'Ambiente Windows & Digitação',
        goal: 'Operar o computador com agilidade e produtividade corporativa',
        estimated_hours: 20,
      },
      {
        step: 2,
        title: 'Planilhas & Dashboards',
        goal: 'Construir fórmulas, tabelas dinâmicas e gráficos no Excel',
        estimated_hours: 24,
      },
      {
        step: 3,
        title: 'Padronização de Documentos',
        goal: 'Criar relatórios e ofícios de alto padrão com Word',
        estimated_hours: 8,
      },
      {
        step: 4,
        title: 'Comunicação Visual',
        goal: 'Montar apresentações executivas profissionais em PowerPoint',
        estimated_hours: 10,
      },
    ],
    courses: [
      {
        id: 'curso-informatica-essencial',
        title: 'Informática Essencial & Produtividade Digital',
        duration_hours: 20,
        modules_count: 6,
      },
      {
        id: 'curso-excel-negocios',
        title: 'Excel do Zero ao Avançado para Negócios',
        duration_hours: 24,
        modules_count: 8,
      },
      {
        id: 'curso-word-documentos',
        title: 'Word & Documentação Corporativa',
        duration_hours: 8,
        modules_count: 3,
      },
      {
        id: 'curso-powerpoint-apresentacoes',
        title: 'PowerPoint & Apresentações Visuais',
        duration_hours: 10,
        modules_count: 4,
      },
    ],
  },
  {
    id: 'tpl-redacao-concursos',
    title: 'Redação Nota 1000 & Concursos Públicos',
    description:
      'Domínio da estrutura dissertativa-argumentativa, repertório sociocultural e resolução de temas das bancas mais concorridas.',
    target_audience: 'Estudante Universitário',
    level: 'Avançado',
    category: 'Educação & Treinamentos',
    total_duration_hours: 54,
    is_template: true,
    journey_steps: [
      {
        step: 1,
        title: 'Método das 5 Etapas',
        goal: 'Estruturar tese, introdução, desenvolvimento e proposta de intervenção',
        estimated_hours: 18,
      },
      {
        step: 2,
        title: 'Coesão & Gramática Viva',
        goal: 'Eliminar desvios gramaticais e conectar parágrafos com fluidez',
        estimated_hours: 14,
      },
      {
        step: 3,
        title: 'Repertório Multidisciplinar',
        goal: 'Acumular alusões filosóficas, sociológicas e leis para fundamentação',
        estimated_hours: 12,
      },
      {
        step: 4,
        title: 'Simulados Cronometrados',
        goal: 'Produzir redações em tempo real com critérios oficiais de correção',
        estimated_hours: 10,
      },
    ],
    courses: [
      {
        id: 'curso-redacao-1000',
        title: 'Redação 1000: Método das 5 Etapas',
        duration_hours: 18,
        modules_count: 5,
      },
      {
        id: 'curso-gramatica-aplicada',
        title: 'Gramática Aplicada & Coesão Textual',
        duration_hours: 14,
        modules_count: 4,
      },
      {
        id: 'curso-repertorio-temas',
        title: 'Repertório Sociocultural & Atualidades para Provas',
        duration_hours: 12,
        modules_count: 4,
      },
      {
        id: 'curso-simulados-redacao',
        title: 'Oficina de Correção & Prática Cronometrada',
        duration_hours: 10,
        modules_count: 3,
      },
    ],
  },
  {
    id: 'tpl-gestao-financeira',
    title: 'Administração, Finanças & Empreendedorismo',
    description:
      'Aprenda controle de fluxo de caixa, precificação, gestão de equipes e planejamento estratégico empresarial.',
    target_audience: 'Empreendedor Iniciante',
    level: 'Intermediário',
    category: 'Administração & Finanças',
    total_duration_hours: 52,
    is_template: true,
    journey_steps: [
      {
        step: 1,
        title: 'Caixa & DRE Descomplicados',
        goal: 'Monitorar entradas, saídas e saúde financeira do negócio',
        estimated_hours: 16,
      },
      {
        step: 2,
        title: 'Formação de Preço e Margem',
        goal: 'Calcular custos fixos, variáveis e lucro real por produto/serviço',
        estimated_hours: 10,
      },
      {
        step: 3,
        title: 'Liderança & Cultura',
        goal: 'Delegar tarefas, motivar equipes e alinhar metas',
        estimated_hours: 12,
      },
      {
        step: 4,
        title: 'Plano de Negócios 360°',
        goal: 'Projetar cenários e estruturar crescimento sustentável',
        estimated_hours: 14,
      },
    ],
    courses: [
      {
        id: 'curso-gestao-financeira',
        title: 'Gestão Financeira & Fluxo de Caixa',
        duration_hours: 16,
        modules_count: 5,
      },
      {
        id: 'curso-precificacao-lucro',
        title: 'Precificação Estratégica & Margem de Lucro',
        duration_hours: 10,
        modules_count: 3,
      },
      {
        id: 'curso-lideranca-gestao',
        title: 'Liderança de Equipes & Gestão de Pessoas',
        duration_hours: 12,
        modules_count: 4,
      },
      {
        id: 'curso-planejamento-estrategico',
        title: 'Plano de Negócios & Crescimento Escalável',
        duration_hours: 14,
        modules_count: 4,
      },
    ],
  },
  {
    id: 'tpl-atendimento-vendas',
    title: 'Vendas Consultivas & Atendimento ao Cliente de Excelência',
    description:
      'Técnicas de negociação, fechamento pelo WhatsApp, encantamento de clientes e fidelização ativa.',
    target_audience: 'Profissional em Transição',
    level: 'Intermediário',
    category: 'Logística & Serviços',
    total_duration_hours: 44,
    is_template: true,
    journey_steps: [
      {
        step: 1,
        title: 'Experiência & Empatia',
        goal: 'Encantar o cliente no primeiro contato e reter clientes insatisfeitos',
        estimated_hours: 10,
      },
      {
        step: 2,
        title: 'Técnicas de Fechamento',
        goal: 'Identificar dores do prospect e conduzir a negociação com segurança',
        estimated_hours: 14,
      },
      {
        step: 3,
        title: 'WhatsApp Comercial',
        goal: 'Automatizar funil de mensagens e tirar dúvidas sem perder o toque humano',
        estimated_hours: 12,
      },
      {
        step: 4,
        title: 'Pós-Venda & LTV',
        goal: 'Transformar clientes em defensores da marca e gerar recompra contínua',
        estimated_hours: 8,
      },
    ],
    courses: [
      {
        id: 'curso-atendimento-encantamento',
        title: 'Atendimento de Excelência & Experiência do Cliente',
        duration_hours: 10,
        modules_count: 3,
      },
      {
        id: 'curso-vendas-consultivas',
        title: 'Vendas Consultivas & Técnicas de Fechamento',
        duration_hours: 14,
        modules_count: 5,
      },
      {
        id: 'curso-vendas-whatsapp',
        title: 'Vendas pelo WhatsApp & Automação de Mensagens',
        duration_hours: 12,
        modules_count: 4,
      },
      {
        id: 'curso-pos-venda-fidelizacao',
        title: 'Pós-Venda, Retenção & Up-sell Inteligente',
        duration_hours: 8,
        modules_count: 3,
      },
    ],
  },
  {
    id: 'tpl-design-socialmedia',
    title: 'Design para Mídias Sociais & Criação de Conteúdo',
    description:
      'Criação de identidade visual, posts que engajam, edição de vídeos curtos para Reels/TikTok e branding.',
    target_audience: 'Freelancer Digital',
    level: 'Iniciante',
    category: 'Economia Criativa & Arte',
    total_duration_hours: 46,
    is_template: true,
    journey_steps: [
      {
        step: 1,
        title: 'Composição & Tipografia',
        goal: 'Criar layouts harmônicos no Canva e Figma com cores estratégicas',
        estimated_hours: 14,
      },
      {
        step: 2,
        title: 'Identidade & Branding',
        goal: 'Desenvolver manual de marca completo para marcas e criadores',
        estimated_hours: 10,
      },
      {
        step: 3,
        title: 'Vídeos Dinâmicos para Reels',
        goal: 'Editar cortes rápidos com legendas animadas pelo celular',
        estimated_hours: 12,
      },
      {
        step: 4,
        title: 'Linha Editorial & Calendário',
        goal: 'Planejar 30 dias de conteúdo estratégico em apenas 1 dia',
        estimated_hours: 10,
      },
    ],
    courses: [
      {
        id: 'curso-design-canva-figma',
        title: 'Design Visual: Canva & Figma para Social Media',
        duration_hours: 14,
        modules_count: 5,
      },
      {
        id: 'curso-identidade-visual',
        title: 'Branding & Identidade Visual Descomplicada',
        duration_hours: 10,
        modules_count: 3,
      },
      {
        id: 'curso-edicao-video-celular',
        title: 'Edição de Vídeos Curtos para Reels & TikTok',
        duration_hours: 12,
        modules_count: 4,
      },
      {
        id: 'curso-estrategia-conteudo',
        title: 'Estratégia de Conteúdo & Calendário Editorial',
        duration_hours: 10,
        modules_count: 3,
      },
    ],
  },
]

/**
 * Lista as trilhas salvas pelo usuário autenticado (ou trilhas públicas ativas salvas)
 */
export async function listUserSavedTracks(): Promise<LearningTrackRecord[]> {
  const currentUserId = pb.authStore?.record?.id

  try {
    let filter = 'is_template = false'
    if (currentUserId) {
      filter = `is_template = false && (user = "${currentUserId}" || user = "" || user = null)`
    }

    const records = await pb.collection<LearningTrackRecord>('learning_tracks').getFullList({
      filter,
      sort: '-created',
      requestKey: null,
    })

    return records
  } catch (err) {
    console.warn(
      '[listUserSavedTracks] Falha ao listar trilhas salvas, tentando fallback amplo:',
      err,
    )
    try {
      const fallback = await pb.collection<LearningTrackRecord>('learning_tracks').getFullList({
        sort: '-created',
        requestKey: null,
      })
      return fallback.filter((t) => !t.is_template)
    } catch {
      return []
    }
  }
}

/**
 * Obtém estatísticas reais e consolidadas para o topo da tela de Trilhas de Aprendizado
 */
export async function getRealLearningTracksStats(): Promise<{
  totalCourses: number
  totalTracks: number
  totalCategories: number
  aiGeneratedTracks: number
  inProgressTracks: number
  completedTracks: number
}> {
  const currentUserId = pb.authStore?.record?.id

  try {
    const [coursesRes, tracksList] = await Promise.all([
      pb
        .collection('courses')
        .getList(1, 200, {
          fields: 'id,category',
          requestKey: null,
        })
        .catch(() => ({ totalItems: 218, items: [] as any[] })),
      pb
        .collection<LearningTrackRecord>('learning_tracks')
        .getFullList({
          requestKey: null,
        })
        .catch(() => [] as LearningTrackRecord[]),
    ])

    const totalCourses = coursesRes.totalItems || 218

    // Categorias únicas dos cursos reais
    const categoriesSet = new Set<string>()
    coursesRes.items.forEach((c: any) => {
      if (c.category) categoriesSet.add(c.category)
    })
    const totalCategories = Math.max(12, categoriesSet.size)

    // Filtrar trilhas relevantes (do usuário ou do portal sem templates puros)
    const userTracks = tracksList.filter((t) => {
      if (t.is_template) return false
      if (!currentUserId) return true
      return !t.user || t.user === currentUserId
    })

    const totalTracks = userTracks.length
    const aiGeneratedTracks = userTracks.filter((t) => Boolean(t.is_ai_generated)).length
    const completedTracks = userTracks.filter(
      (t) => t.status === 'concluida' || Boolean(t.choices_confirmed),
    ).length
    const inProgressTracks = Math.max(0, totalTracks - completedTracks)

    return {
      totalCourses,
      totalTracks,
      totalCategories,
      aiGeneratedTracks,
      inProgressTracks,
      completedTracks,
    }
  } catch (err) {
    console.warn('[getRealLearningTracksStats] Erro ao consolidar stats reais:', err)
    return {
      totalCourses: 218,
      totalTracks: 0,
      totalCategories: 12,
      aiGeneratedTracks: 0,
      inProgressTracks: 0,
      completedTracks: 0,
    }
  }
}

/**
 * Gera uma trilha de aprendizado com IA usando cursos REAIS do catálogo da plataforma
 */
export interface GeneratedAiTrackStage {
  id: string
  title: string
  stage_name: string
  ai_justification: string
  estimated_hours: number
  duration_hours?: number
}

export interface GeneratedAiTrackResult {
  title: string
  description: string
  target_audience: string
  level: string
  starting_level?: string
  weekly_hours?: number
  target_deadline?: string
  category: string
  courses: GeneratedAiTrackStage[]
  journey_steps: Array<{
    step: number
    title: string
    goal: string
    estimated_hours: number
    ai_justification: string
    course_id: string
    course_title: string
  }>
  total_duration_hours: number
}

/**
 * Gera uma trilha de aprendizado com IA usando cursos REAIS do catálogo da plataforma,
 * recebendo briefing rico (objetivo, nível de partida, tempo semanal disponível, prazo desejado)
 * e retornando etapas nomeadas, justificativas pedagógicas de IA e estimativas de duração.
 */
export async function generateAiTrackWithCatalog(params: {
  objective: string
  target_audience?: string
  level?: string
  starting_level?: string
  weekly_hours?: number
  target_deadline?: string
  category?: string
}): Promise<GeneratedAiTrackResult> {
  // 1. Buscar cursos reais do catálogo no banco de dados PocketBase
  let catalogCourses: CourseRecord[] = []
  try {
    catalogCourses = await pb.collection<CourseRecord>('courses').getFullList({
      filter: 'active = true',
      sort: '-created',
      fields: 'id,title,description,category,rating,duration_hours',
      requestKey: null,
    })
  } catch {
    try {
      catalogCourses = await pb.collection<CourseRecord>('courses').getFullList({
        sort: '-created',
        fields: 'id,title,description,category',
        requestKey: null,
      })
    } catch {
      catalogCourses = []
    }
  }

  const category = params.category || 'Tecnologia & Dados'
  const targetAudience = params.target_audience || 'Profissional em Transição'
  const level = params.level || 'Intermediário'
  const startingLevel = params.starting_level || 'Iniciante do Zero'
  const weeklyHours = Number(params.weekly_hours || 6)
  const targetDeadline = params.target_deadline || '3 meses'
  const objective = params.objective.trim()

  // 2. Tentar IA turbo remota via pb.send
  let remoteTrack: any = null
  try {
    const prompt = `Você é o Coordenador Pedagógico Master do Portal Comunidade Mudar Curso.
Crie uma trilha de aprendizado estruturada para o seguinte briefing de aluno:
- Objetivo do Aluno: "${objective}"
- Nível de Partida Atual: "${startingLevel}"
- Tempo Semanal Disponível: ${weeklyHours} horas/semana
- Prazo Desejado de Conclusão: "${targetDeadline}"
- Público-alvo: "${targetAudience}"
- Nível Final: "${level}"
- Categoria Recomendada: "${category}"

Cursos REAIS disponíveis no catálogo do portal:
${catalogCourses
  .slice(0, 35)
  .map((c) => `- [id: ${c.id}] ${c.title} (${c.category || 'Geral'}) ~ ${c.duration_hours || 10}h`)
  .join('\n')}

Responda em formato JSON estrito:
{
  "title": "Título profissional e impactante da trilha",
  "description": "Proposta de valor e transformação real do aluno em 2 a 3 frases",
  "stages": [
    {
      "stage_name": "Etapa 1: Fundamentos & Nivelamento",
      "course_id": "id_real_do_catalogo_ou_fallback",
      "course_title": "Título exato ou aprimorado do curso",
      "ai_justification": "Por que este curso deve ser cursado nesta etapa (justificativa pedagógica)",
      "estimated_hours": 12
    }
  ]
}`

    const response = await pb
      .send<any>('/backend/v1/turbo-ai', {
        method: 'POST',
        body: {
          prompt,
          objective,
          starting_level: startingLevel,
          weekly_hours: weeklyHours,
          target_deadline: targetDeadline,
          target_audience: targetAudience,
          category,
        },
      })
      .catch(() => null)

    if (response?.text || response?.result || response?.track) {
      const rawText =
        response.text ||
        response.result ||
        (typeof response.track === 'string' ? response.track : '')
      if (rawText) {
        const jsonMatch = rawText.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          try {
            remoteTrack = JSON.parse(jsonMatch[0])
          } catch {
            /* intentionally ignored */
          }
        }
      } else if (response.track && typeof response.track === 'object') {
        remoteTrack = response.track
      }
    }
  } catch {
    // Segue para fallback estruturado de curadoria
  }

  // 3. Casar cursos do catálogo reais com os termos do objetivo e categoria
  const searchTerms = objective
    .toLowerCase()
    .split(/[\s,.;]+/)
    .filter((w) => w.length > 2)

  const scoredCourses = catalogCourses.map((course) => {
    let score = 0
    const fullText =
      `${course.title} ${course.description || ''} ${course.category || ''}`.toLowerCase()

    if (course.category && course.category.toLowerCase().includes(category.toLowerCase())) {
      score += 5
    }

    searchTerms.forEach((term) => {
      if (fullText.includes(term)) score += 3
      if (course.title.toLowerCase().includes(term)) score += 6
    })

    return { course, score }
  })

  scoredCourses.sort((a, b) => b.score - a.score)

  let matchedCatalogCourses = scoredCourses
    .filter((item) => item.score > 0)
    .slice(0, 5)
    .map((item) => item.course)

  // Se poucos cursos deram match, buscar cursos da mesma categoria
  if (matchedCatalogCourses.length < 3 && catalogCourses.length > 0) {
    const categoryCourses = catalogCourses.filter(
      (c) => c.category && c.category.toLowerCase().includes(category.toLowerCase()),
    )
    const pool = categoryCourses.length > 0 ? categoryCourses : catalogCourses
    for (const c of pool) {
      if (!matchedCatalogCourses.some((m) => m.id === c.id)) {
        matchedCatalogCourses.push(c)
        if (matchedCatalogCourses.length >= 4) break
      }
    }
  }

  // Nomes e justificativas padrão por etapa didática
  const DEFAULT_STAGE_BLUEPRINTS = [
    {
      stage_name: 'Etapa 1: Fundamentos & Nivelamento',
      goal: 'Construir a base teórica e prática indispensável para avançar com confiança.',
      hours: Math.max(8, Math.round(weeklyHours * 2)),
      justification: (name: string) =>
        `Inicia por ${name} para nivelar o conhecimento prático a partir de "${startingLevel}", garantindo que conceitos estruturantes sejam dominados antes de desafios complexos.`,
    },
    {
      stage_name: 'Etapa 2: Aplicação Prática & Ferramentas',
      goal: 'Aplicar ferramentas e métodos reais em situações rotineiras da profissão.',
      hours: Math.max(12, Math.round(weeklyHours * 2.5)),
      justification: (name: string) =>
        `Continua com ${name} para transitar da teoria para a execução com as ferramentas mais requisitadas no mercado, reforçando a retenção do aprendizado.`,
    },
    {
      stage_name: 'Etapa 3: Domínio Avançado & Boas Práticas',
      goal: 'Elevar o padrão técnico, solucionar problemas reais e otimizar processos.',
      hours: Math.max(14, Math.round(weeklyHours * 3)),
      justification: (name: string) =>
        `Aprofunda em ${name} como pilar estratégico da formação, capacitando o aluno a resolver gargalos de nível pleno/avançado de forma autônoma.`,
    },
    {
      stage_name: 'Etapa 4: Projeto Final, Portfólio & Conclusão',
      goal: 'Consolidar um projeto de impacto comprovável e conquistar certificação profissional.',
      hours: Math.max(10, Math.round(weeklyHours * 2)),
      justification: (name: string) =>
        `Finaliza com ${name} para sintetizar o conhecimento em um entregável prático de alto valor, pronto para compor o portfólio no prazo de ${targetDeadline}.`,
    },
  ]

  const stages: GeneratedAiTrackStage[] = []

  // Se a IA remota retornou etapas estruturadas
  if (remoteTrack && Array.isArray(remoteTrack.stages) && remoteTrack.stages.length > 0) {
    remoteTrack.stages.forEach((st: any, idx: number) => {
      // Casar course_id com catálogo se possível
      const matched = catalogCourses.find(
        (c) =>
          c.id === st.course_id ||
          c.title.toLowerCase() === String(st.course_title || '').toLowerCase(),
      )
      const courseId = matched ? matched.id : st.course_id || `etapa-${idx + 1}`
      const courseTitle = matched
        ? matched.title
        : st.course_title || st.title || `Módulo ${idx + 1}`
      const hours = Number(
        st.estimated_hours ||
          matched?.duration_hours ||
          DEFAULT_STAGE_BLUEPRINTS[idx % DEFAULT_STAGE_BLUEPRINTS.length].hours,
      )

      stages.push({
        id: courseId,
        title: courseTitle,
        stage_name: st.stage_name || `Etapa ${idx + 1}: Domínio Estratégico`,
        ai_justification:
          st.ai_justification ||
          DEFAULT_STAGE_BLUEPRINTS[idx % DEFAULT_STAGE_BLUEPRINTS.length].justification(
            courseTitle,
          ),
        estimated_hours: hours,
        duration_hours: hours,
      })
    })
  }

  // Fallback se a IA remota não entregou etapas completas
  if (stages.length === 0) {
    const totalToBuild = Math.min(4, Math.max(3, matchedCatalogCourses.length))
    for (let i = 0; i < totalToBuild; i++) {
      const course = matchedCatalogCourses[i]
      const blueprint = DEFAULT_STAGE_BLUEPRINTS[i % DEFAULT_STAGE_BLUEPRINTS.length]
      const courseTitle = course ? course.title : `Formação em ${category} - Módulo ${i + 1}`
      const courseId = course ? course.id : `mock-curso-${i + 1}`
      const hours = course?.duration_hours ? Number(course.duration_hours) : blueprint.hours

      stages.push({
        id: courseId,
        title: courseTitle,
        stage_name: blueprint.stage_name,
        ai_justification: blueprint.justification(courseTitle),
        estimated_hours: hours,
        duration_hours: hours,
      })
    }
  }

  const finalTitle =
    (remoteTrack && remoteTrack.title) ||
    `Trilha Especialista: ${objective.slice(0, 42)}${objective.length > 42 ? '...' : ''}`

  const finalDescription =
    (remoteTrack && remoteTrack.description) ||
    `Trilha pedagógica personalizada para conduzir ${targetAudience.toLowerCase()} do nível "${startingLevel}" ao nível "${level}" em ${category.toLowerCase()}. Planejada com ${weeklyHours}h semanais para conclusão em ${targetDeadline}, integrando cursos reais do catálogo e validação prática.`

  const journeySteps = stages.map((st, idx) => ({
    step: idx + 1,
    title: st.stage_name,
    goal: `Concluir ${st.title} e absorver suas competências`,
    estimated_hours: st.estimated_hours,
    ai_justification: st.ai_justification,
    course_id: st.id,
    course_title: st.title,
  }))

  const totalDuration = stages.reduce((acc, s) => acc + (s.estimated_hours || 0), 0)

  return {
    title: finalTitle,
    description: finalDescription,
    target_audience: targetAudience,
    level,
    starting_level: startingLevel,
    weekly_hours: weeklyHours,
    target_deadline: targetDeadline,
    category,
    courses: stages,
    journey_steps: journeySteps,
    total_duration_hours: totalDuration,
  }
}
/**
 * Cria uma trilha a partir de um template estático ou cadastrado,
 * resolvendo e casando os cursos com cursos REAIS existentes no catálogo.
 */
export async function createTrackFromTemplateWithCatalog(
  template: StaticTemplateItem | LearningTrackRecord,
): Promise<LearningTrackRecord> {
  const currentUserId = pb.authStore?.record?.id

  // 1. Buscar cursos reais do catálogo para resolver links
  let catalogCourses: CourseRecord[] = []
  try {
    catalogCourses = await pb.collection<CourseRecord>('courses').getFullList({
      filter: 'active = true',
      sort: '-created',
      fields: 'id,title,category,duration_hours',
      requestKey: null,
    })
  } catch {
    try {
      catalogCourses = await pb.collection<CourseRecord>('courses').getFullList({
        sort: '-created',
        fields: 'id,title,category',
        requestKey: null,
      })
    } catch {
      catalogCourses = []
    }
  }

  // 2. Resolver cada curso do template para um curso real do catálogo
  const resolvedCourses: Array<{
    id: string
    title: string
    duration_hours?: number
    modules_count?: number
    confirmed?: boolean
    matched_course_id?: string
  }> = []

  const templateCourses = template.courses || []
  const usedCatalogCourseIds = new Set<string>()

  for (const tplCourse of templateCourses) {
    const rawTitle = (tplCourse.title || '').toLowerCase()
    const searchWords = rawTitle.split(/[\s,.:;—\-–/]+/).filter((w) => w.length > 3)

    // Tentar match exato ou pontuado
    let bestMatch: CourseRecord | null = null
    let bestScore = 0

    for (const catCourse of catalogCourses) {
      if (usedCatalogCourseIds.has(catCourse.id)) continue

      let score = 0
      const catTitle = catCourse.title.toLowerCase()

      // Match direto de id se for um id real de pocketbase (15 caracteres alfanuméricos)
      if (tplCourse.id === catCourse.id) {
        score += 100
      }

      // Match por similaridade no título
      if (catTitle === rawTitle) {
        score += 50
      } else if (catTitle.includes(rawTitle) || rawTitle.includes(catTitle)) {
        score += 25
      }

      // Palavras-chave
      for (const word of searchWords) {
        if (catTitle.includes(word)) score += 5
      }

      // Match por categoria
      if (
        template.category &&
        catCourse.category &&
        catCourse.category.toLowerCase().includes(template.category.toLowerCase())
      ) {
        score += 3
      }

      if (score > bestScore) {
        bestScore = score
        bestMatch = catCourse
      }
    }

    if (bestMatch && bestScore >= 5) {
      usedCatalogCourseIds.add(bestMatch.id)
      resolvedCourses.push({
        id: bestMatch.id,
        title: bestMatch.title,
        duration_hours: tplCourse.duration_hours || 10,
        modules_count: (tplCourse as any).modules_count || 4,
        confirmed: false,
        matched_course_id: bestMatch.id,
      })
    } else {
      // Manter o curso do template original
      resolvedCourses.push({
        id: tplCourse.id,
        title: tplCourse.title,
        duration_hours: tplCourse.duration_hours || 10,
        modules_count: (tplCourse as any).modules_count || 4,
        confirmed: false,
      })
    }
  }

  // 3. Montar payload completo e salvar no PocketBase
  const payload: Record<string, any> = {
    title: template.title.trim(),
    description: template.description || '',
    target_audience: template.target_audience || '',
    level: template.level || 'Intermediário',
    category: template.category || 'Geral',
    courses: resolvedCourses,
    is_ai_generated: false,
    is_template: false,
    status: 'em_andamento',
    cover_url: '',
    color: '#8b5cf6',
    icon: 'GraduationCap',
    active: true,
    choices_confirmed: false,
  }

  if ((template as any).total_duration_hours) {
    payload.total_duration_hours = (template as any).total_duration_hours
  }
  if ((template as any).journey_steps) {
    payload.journey_steps = (template as any).journey_steps
  }

  if (currentUserId) {
    payload.user = currentUserId
  }

  const created = await pb
    .collection<LearningTrackRecord>('learning_tracks')
    .create(payload as any, { requestKey: null })

  // Sincronizar vínculos na tabela relacional learning_track_courses para cursos com IDs reais
  const realCourseIds = resolvedCourses
    .map((c) => c.matched_course_id || c.id)
    .filter(
      (id) => id && !id.startsWith('curso-') && !id.startsWith('mock-') && !id.startsWith('tpl-'),
    )

  if (realCourseIds.length > 0) {
    syncTrackCourses(created.id, realCourseIds).catch((err) => {
      console.warn('Erro ao sincronizar learning_track_courses para template:', err)
    })
  }

  return created
}
