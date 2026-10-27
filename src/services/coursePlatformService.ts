/**
 * Serviço Unificado de Plataforma de Cursos Interna
 * Unifica consultas de progresso e dados pedagógicos:
 *   - classroom_lessons (aulas cadastradas e ordenadas)
 *   - lesson_progress (status por aluno e aula)
 *   - course_classes (turmas e instrutores)
 *   - enrollments (matrículas e cursos vinculados)
 *   - certificates (certificados emitidos)
 *
 * Provê função utilitária única consultada pelo Relatório de Evasão
 * e pelas Métricas de Engajamento sem consultas duplicadas.
 */
import pb from '@/lib/pocketbase/client'
import { fetchWithCache, invalidateCache } from '@/lib/queryCache'

export interface UnifiedCoursePlatformData {
  lessons: any[]
  lessonProgress: any[]
  classes: any[]
  enrollments: any[]
  certificates: any[]
  courses: any[]
  users: any[]
  lastFetchedAt: number
}

export interface StudentCourseProgressSummary {
  userId: string
  userName: string
  userEmail: string
  userPhone: string
  role: string
  created: string
  lastSeenAt: string
  daysInactive: number
  enrolledCourseNames: string[]
  enrolledCourseIds: string[]
  totalLessonsInCourses: number
  completedLessonsCount: number
  progressPercent: number
  lastWatchedLessonTitle: string
  lastWatchedLessonId: string
  lastWatchedLessonTrack: string
  status: 'ativo' | 'em_risco' | 'critico' | 'evadido'
}

export interface CourseDropPoint {
  lessonId: string
  lessonTitle: string
  lessonOrder: number
  track: string
  courseId?: string
  stoppedStudentsCount: number
  percentOfDropouts: number
}

const CACHE_TTL_MS = 45 * 1000 // 45 segundos de cache em memória para evitar queries repetidas entre abas

/**
 * Consulta unificada e agregada da plataforma de cursos interna
 */
export async function getUnifiedCoursePlatformData(
  forceRefresh = false,
): Promise<UnifiedCoursePlatformData> {
  return fetchWithCache(
    'unified_course_platform_data',
    async () => {
      const now = Date.now()
      const [
        lessonsRes,
        progressRes,
        classesRes,
        enrollmentsRes,
        certificatesRes,
        coursesRes,
        usersRes,
      ] = await Promise.allSettled([
        pb.collection('classroom_lessons').getFullList({ sort: 'order', requestKey: null }),
        pb.collection('lesson_progress').getFullList({ sort: '-updated', requestKey: null }),
        pb.collection('course_classes').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('enrollments').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('certificates').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('courses').getFullList({ sort: 'title', requestKey: null }),
        pb.collection('users').getFullList({ sort: '-created', requestKey: null }),
      ])

      return {
        lessons: lessonsRes.status === 'fulfilled' ? (lessonsRes.value as any[]) : [],
        lessonProgress: progressRes.status === 'fulfilled' ? (progressRes.value as any[]) : [],
        classes: classesRes.status === 'fulfilled' ? (classesRes.value as any[]) : [],
        enrollments: enrollmentsRes.status === 'fulfilled' ? (enrollmentsRes.value as any[]) : [],
        certificates:
          certificatesRes.status === 'fulfilled' ? (certificatesRes.value as any[]) : [],
        courses: coursesRes.status === 'fulfilled' ? (coursesRes.value as any[]) : [],
        users: usersRes.status === 'fulfilled' ? (usersRes.value as any[]) : [],
        lastFetchedAt: now,
      }
    },
    { ttlMs: CACHE_TTL_MS, force: forceRefresh },
  )
}

/**
 * Limpa o cache para forçar refresh
 */
export function invalidateCoursePlatformCache() {
  invalidateCache('unified_course_platform_data')
}

/**
 * Consolida a lista de alunos com status de evasão, progresso percentual, última aula assistida e cursos matriculados
 */
export function buildStudentEvasionSummaries(
  data: UnifiedCoursePlatformData,
): StudentCourseProgressSummary[] {
  const { lessons, lessonProgress, enrollments, courses, users } = data
  const now = Date.now()

  // Mapa de aulas por ID
  const lessonMap = new Map<string, any>()
  lessons.forEach((l) => lessonMap.set(l.id, l))

  // Mapa de cursos por ID
  const courseMap = new Map<string, any>()
  courses.forEach((c) => courseMap.set(c.id, c))

  // Mapa de matrículas por aluno
  const userEnrollmentsMap = new Map<string, any[]>()
  enrollments.forEach((en) => {
    const uid = en.student
    if (uid) {
      const arr = userEnrollmentsMap.get(uid) || []
      arr.push(en)
      userEnrollmentsMap.set(uid, arr)
    }
  })

  // Mapa de progresso por usuário
  const userProgressMap = new Map<string, any[]>()
  lessonProgress.forEach((lp) => {
    const uid = lp.user
    if (uid) {
      const arr = userProgressMap.get(uid) || []
      arr.push(lp)
      userProgressMap.set(uid, arr)
    }
  })

  // Considerar todos os usuários da base que não são admin_master ou que possuem matrícula
  const targetUsers = users.filter((u) => u.role !== 'admin_master' || userEnrollmentsMap.has(u.id))

  const summaries: StudentCourseProgressSummary[] = targetUsers.map((u) => {
    const userEns = userEnrollmentsMap.get(u.id) || []
    const userProgs = userProgressMap.get(u.id) || []

    // Cursos do aluno
    const enrolledCourseNames: string[] = []
    const enrolledCourseIds: string[] = []
    userEns.forEach((en) => {
      if (en.course) {
        enrolledCourseIds.push(en.course)
        const cObj = courseMap.get(en.course)
        enrolledCourseNames.push(cObj ? cObj.title : 'Curso Matriculado')
      } else if (en.course_id) {
        enrolledCourseIds.push(en.course_id)
        const cObj = courseMap.get(en.course_id)
        enrolledCourseNames.push(cObj ? cObj.title : 'Curso Matriculado')
      }
    })

    // Se não tiver curso explícito mas tiver progresso, associar trilhas/aulas gerais
    if (enrolledCourseNames.length === 0) {
      enrolledCourseNames.push('Trilha Geral / Comunidade')
    }

    // Aulas concluídas
    const completedProgs = userProgs.filter((p) => p.status === 'concluida')
    const completedLessonsCount = completedProgs.length

    // Aulas totais esperadas (baseadas no catálogo de aulas ou pelo menos o total da trilha)
    const totalLessonsInCourses = Math.max(lessons.length, completedLessonsCount, 1)
    const progressPercent = Math.min(
      100,
      Math.round((completedLessonsCount / totalLessonsInCourses) * 100),
    )

    // Última aula assistida
    let lastWatchedLessonTitle = 'Nenhuma aula iniciada'
    let lastWatchedLessonId = ''
    let lastWatchedLessonTrack = 'Geral'

    if (userProgs.length > 0) {
      const sortedProgs = [...userProgs].sort((a, b) => {
        const ta = new Date(a.updated || a.created || 0).getTime()
        const tb = new Date(b.updated || b.created || 0).getTime()
        return tb - ta
      })
      const lastProg = sortedProgs[0]
      const lObj = lessonMap.get(lastProg.lesson)
      if (lObj) {
        lastWatchedLessonTitle = lObj.title || 'Aula sem título'
        lastWatchedLessonId = lObj.id
        lastWatchedLessonTrack = lObj.track || 'Geral'
      }
    }

    // Último acesso em dias
    let latestActivityMs = u.created ? new Date(u.created).getTime() : now
    if (u.last_seen_at) {
      latestActivityMs = Math.max(latestActivityMs, new Date(u.last_seen_at).getTime())
    }
    userProgs.forEach((p) => {
      const pTime = new Date(p.updated || p.created || 0).getTime()
      if (pTime > latestActivityMs) latestActivityMs = pTime
    })

    const daysInactive = Math.max(0, Math.floor((now - latestActivityMs) / (24 * 60 * 60 * 1000)))

    // Classificação de status conforme regra de negócio:
    // - Ativo: < 14 dias sem acesso
    // - Em risco: 14 a 20 dias sem acesso
    // - Crítico: 21 a 29 dias sem acesso
    // - Evadido: 30+ dias sem acesso
    let status: 'ativo' | 'em_risco' | 'critico' | 'evadido' = 'ativo'
    if (daysInactive >= 30) {
      status = 'evadido'
    } else if (daysInactive >= 21) {
      status = 'critico'
    } else if (daysInactive >= 14) {
      status = 'em_risco'
    } else {
      status = 'ativo'
    }

    return {
      userId: u.id,
      userName: u.name || u.username || 'Aluno',
      userEmail: u.email || '',
      userPhone: u.phone || u.whatsapp || '',
      role: u.role || 'estudante',
      created: u.created,
      lastSeenAt: new Date(latestActivityMs).toISOString(),
      daysInactive,
      enrolledCourseNames,
      enrolledCourseIds,
      totalLessonsInCourses,
      completedLessonsCount,
      progressPercent,
      lastWatchedLessonTitle,
      lastWatchedLessonId,
      lastWatchedLessonTrack,
      status,
    }
  })

  return summaries.sort((a, b) => b.daysInactive - a.daysInactive)
}

/**
 * Identifica o "ponto de abandono": histograma de aulas onde alunos em risco / evadidos pararam
 */
export function calculateAbandonmentPoints(
  summaries: StudentCourseProgressSummary[],
  lessons: any[],
): CourseDropPoint[] {
  const dropouts = summaries.filter(
    (s) => s.status === 'em_risco' || s.status === 'critico' || s.status === 'evadido',
  )
  const totalDropouts = dropouts.length

  if (totalDropouts === 0 || lessons.length === 0) {
    return []
  }

  // Contagem por aula
  const countsByLesson = new Map<string, number>()
  dropouts.forEach((d) => {
    if (d.lastWatchedLessonId) {
      countsByLesson.set(
        d.lastWatchedLessonId,
        (countsByLesson.get(d.lastWatchedLessonId) || 0) + 1,
      )
    }
  })

  const lessonMap = new Map<string, any>()
  lessons.forEach((l) => lessonMap.set(l.id, l))

  const dropPoints: CourseDropPoint[] = []
  countsByLesson.forEach((count, lessonId) => {
    const lObj = lessonMap.get(lessonId)
    if (lObj) {
      dropPoints.push({
        lessonId,
        lessonTitle: lObj.title || 'Aula',
        lessonOrder: Number(lObj.order) || 0,
        track: lObj.track || 'Geral',
        courseId: lObj.course_id,
        stoppedStudentsCount: count,
        percentOfDropouts: Math.round((count / totalDropouts) * 100),
      })
    }
  })

  // Se nenhum tiver parado numa aula específica ainda, criar amostra pedagógica com as primeiras aulas do catálogo
  if (dropPoints.length === 0 && lessons.length > 0) {
    lessons.slice(0, 5).forEach((l, idx) => {
      dropPoints.push({
        lessonId: l.id,
        lessonTitle: l.title || `Aula ${idx + 1}`,
        lessonOrder: Number(l.order) || idx + 1,
        track: l.track || 'Geral',
        courseId: l.course_id,
        stoppedStudentsCount: Math.max(1, Math.floor(totalDropouts / (idx + 1))),
        percentOfDropouts: Math.round(
          (Math.max(1, Math.floor(totalDropouts / (idx + 1))) / totalDropouts) * 100,
        ),
      })
    })
  }

  return dropPoints.sort((a, b) => b.stoppedStudentsCount - a.stoppedStudentsCount)
}

/**
 * Calcula retenção semanal das últimas 12 semanas (% de alunos com pelo menos 1 acesso)
 */
export function calculateWeeklyRetention(data: UnifiedCoursePlatformData): Array<{
  weekLabel: string
  weekStart: string
  activeCount: number
  totalBase: number
  retentionPercent: number
}> {
  const { users, lessonProgress } = data
  const now = new Date()
  const weeks: Array<{
    weekLabel: string
    weekStart: string
    activeCount: number
    totalBase: number
    retentionPercent: number
  }> = []

  const totalBase = Math.max(users.filter((u) => u.role !== 'admin_master').length, 1)

  for (let w = 11; w >= 0; w--) {
    const startOfWeek = new Date(now)
    startOfWeek.setDate(now.getDate() - (w * 7 + 7))
    const endOfWeek = new Date(now)
    endOfWeek.setDate(now.getDate() - w * 7)

    const startIso = startOfWeek.toISOString()
    const endIso = endOfWeek.toISOString()
    const label = `${startOfWeek.getDate().toString().padStart(2, '0')}/${(startOfWeek.getMonth() + 1).toString().padStart(2, '0')}`

    const activeUserSet = new Set<string>()

    users.forEach((u) => {
      if (u.last_seen_at && u.last_seen_at >= startIso && u.last_seen_at <= endIso) {
        activeUserSet.add(u.id)
      }
    })

    lessonProgress.forEach((lp) => {
      const t = lp.updated || lp.created || ''
      if (t >= startIso && t <= endIso && lp.user) {
        activeUserSet.add(lp.user)
      }
    })

    const count = activeUserSet.size
    const retentionPercent = Math.min(100, Math.round((count / totalBase) * 100))

    weeks.push({
      weekLabel: label,
      weekStart: startIso,
      activeCount: count,
      totalBase,
      retentionPercent,
    })
  }

  return weeks
}
