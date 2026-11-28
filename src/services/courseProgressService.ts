import pb from '@/lib/pocketbase/client'

export interface CourseProgressItem {
  courseId: string
  courseTitle: string
  courseSlug?: string
  totalLessons: number
  completedLessons: number
  progressPercent: number
  totalDurationMinutes: number
  completedDurationMinutes: number
  lastActivityDate?: string
  status: 'nao_iniciado' | 'em_andamento' | 'concluido'
  nextLessons: Array<{ id: string; title: string; order: number; durationMinutes?: number }>
}

export interface StudentCourseProgressReport {
  studentId: string
  studentName: string
  studentEmail?: string
  totalEnrolledCourses: number
  averageProgressPercent: number
  totalCompletedCourses: number
  totalTimeDedicatedMinutes: number
  totalXp?: number
  totalCertificates?: number
  courses: CourseProgressItem[]
}

export interface CourseStudentProgressAdminItem {
  studentId: string
  studentName: string
  studentEmail: string
  progressPercent: number
  completedLessons: number
  totalLessons: number
  lastActivityDate?: string
  status: 'nao_iniciado' | 'em_andamento' | 'concluido'
  hasCertificate: boolean
}

/**
 * Carrega a lista detalhada de progresso em cursos para um aluno específico.
 * Usa:
 * - enrollments do aluno para descobrir os cursos matriculados
 * - classroom_lessons para a grade completa de aulas de cada curso
 * - lesson_progress para saber quais aulas foram concluídas pelo aluno
 */
export async function getStudentCourseProgress(
  studentId: string,
): Promise<StudentCourseProgressReport> {
  const emptyReport: StudentCourseProgressReport = {
    studentId,
    studentName: 'Aluno(a)',
    totalEnrolledCourses: 0,
    averageProgressPercent: 0,
    totalCompletedCourses: 0,
    totalTimeDedicatedMinutes: 0,
    courses: [],
  }

  if (!studentId) return emptyReport

  try {
    // 1. Dados do aluno, XP e Certificados
    let studentName = 'Aluno(a)'
    let studentEmail: string | undefined
    let totalXp = 0
    let totalCertificates = 0
    try {
      const u = await pb.collection('users').getOne(studentId, { requestKey: null })
      if (u) {
        studentName = u.name || studentName
        studentEmail = u.email
        totalXp = Number((u as any).xp_total || (u as any).xp_month || 0)
      }
    } catch {
      /* fallback */
    }

    try {
      const certs = await pb.collection('course_certificates').getList(1, 1, {
        filter: `user = "${studentId}"`,
        requestKey: null,
      })
      totalCertificates = certs.totalItems
    } catch {
      /* fallback */
    }

    // 2. Matrículas do aluno
    const enrollments = await pb
      .collection('enrollments')
      .getFullList({
        filter: `student = "${studentId}"`,
        expand: 'course,class',
        requestKey: null,
      })
      .catch(() => [] as any[])

    // Coleta IDs únicos de cursos
    const courseIds = new Set<string>()
    const courseMetaMap = new Map<string, { title: string; slug?: string }>()

    for (const enr of enrollments) {
      const cId = enr.course || enr.expand?.course?.id
      if (cId) {
        courseIds.add(cId)
        if (enr.expand?.course?.title) {
          courseMetaMap.set(cId, {
            title: enr.expand.course.title,
            slug: enr.expand.course.slug,
          })
        }
      }
    }

    // Se não tiver matrícula formal, buscar cursos ativos do catálogo para exibir ao menos os padrões
    if (courseIds.size === 0) {
      const catalogCourses = await pb
        .collection('courses')
        .getList(1, 4, {
          filter: 'active = true || is_published = true',
          sort: 'title',
          requestKey: null,
        })
        .catch(() => ({ items: [] as any[] }))

      for (const c of catalogCourses.items) {
        courseIds.add(c.id)
        courseMetaMap.set(c.id, { title: c.title, slug: c.slug })
      }
    }

    // 3. Buscar progresso de aulas concluídas pelo aluno
    const completedProgressList = await pb
      .collection('lesson_progress')
      .getFullList({
        filter: `user = "${studentId}" && status = "concluida"`,
        sort: '-completed_at,-updated',
        requestKey: null,
      })
      .catch(() => [] as any[])

    const completedLessonIds = new Set<string>()
    const lessonCompletionDate = new Map<string, string>()

    for (const p of completedProgressList) {
      const lid = p.lesson
      if (lid) {
        completedLessonIds.add(lid)
        const dt = (p.completed_at || p.updated || p.created || '').slice(0, 10)
        if (dt) lessonCompletionDate.set(lid, dt)
      }
    }

    // 4. Para cada curso, buscar as aulas da grade (classroom_lessons)
    const courseItems: CourseProgressItem[] = []
    let totalTimeMinutes = 0

    for (const cId of Array.from(courseIds)) {
      let meta = courseMetaMap.get(cId)
      if (!meta) {
        try {
          const cRec = await pb.collection('courses').getOne(cId, { requestKey: null })
          meta = { title: cRec.title || 'Curso', slug: cRec.slug }
          courseMetaMap.set(cId, meta)
        } catch {
          meta = { title: 'Curso Especial' }
        }
      }

      // Buscar aulas vinculadas ao curso (course_id ou course)
      const lessons = await pb
        .collection('classroom_lessons')
        .getFullList({
          filter: `published = true && (course_id = "${cId}" || course_id ~ "${cId}")`,
          sort: 'order',
          requestKey: null,
        })
        .catch(() => [] as any[])

      const totalLessons = lessons.length
      let completedLessons = 0
      let totalDuration = 0
      let completedDuration = 0
      let latestActivity = ''
      const pendingLessons: CourseProgressItem['nextLessons'] = []

      for (const l of lessons) {
        const dur = Number(l.duration_minutes || 15)
        totalDuration += dur

        const isDone = completedLessonIds.has(l.id)
        if (isDone) {
          completedLessons++
          completedDuration += dur
          const dStr = lessonCompletionDate.get(l.id) || ''
          if (dStr && (!latestActivity || dStr > latestActivity)) {
            latestActivity = dStr
          }
        } else {
          if (pendingLessons.length < 5) {
            pendingLessons.push({
              id: l.id,
              title: l.title || 'Aula Regular',
              order: Number(l.order || 1),
              durationMinutes: dur,
            })
          }
        }
      }

      totalTimeMinutes += completedDuration

      const progressPercent =
        totalLessons > 0 ? Math.min(100, Math.round((completedLessons / totalLessons) * 100)) : 0

      const status: CourseProgressItem['status'] =
        totalLessons === 0
          ? 'nao_iniciado'
          : completedLessons === 0
            ? 'nao_iniciado'
            : completedLessons >= totalLessons
              ? 'concluido'
              : 'em_andamento'

      courseItems.push({
        courseId: cId,
        courseTitle: meta.title,
        courseSlug: meta.slug,
        totalLessons,
        completedLessons,
        progressPercent,
        totalDurationMinutes: totalDuration,
        completedDurationMinutes: completedDuration,
        lastActivityDate: latestActivity || undefined,
        status,
        nextLessons: pendingLessons,
      })
    }

    // Ordena: em andamento primeiro, depois concluídos, depois não iniciados
    courseItems.sort((a, b) => {
      const order = { em_andamento: 0, nao_iniciado: 1, concluido: 2 }
      return order[a.status] - order[b.status] || b.progressPercent - a.progressPercent
    })

    const totalCourses = courseItems.length
    const avgProgress =
      totalCourses > 0
        ? Math.round(courseItems.reduce((acc, c) => acc + c.progressPercent, 0) / totalCourses)
        : 0
    const completedCount = courseItems.filter((c) => c.status === 'concluido').length

    return {
      studentId,
      studentName,
      studentEmail,
      totalEnrolledCourses: totalCourses,
      averageProgressPercent: avgProgress,
      totalCompletedCourses: completedCount,
      totalTimeDedicatedMinutes: totalTimeMinutes,
      totalXp,
      totalCertificates,
      courses: courseItems,
    }
  } catch (err) {
    console.warn('[courseProgressService] Erro ao carregar progresso:', err)
    return emptyReport
  }
}

/**
 * Carrega a visão de progresso de todos os alunos para um curso no Admin.
 */
/**
 * Alias semântico para relatório completo de progresso do aluno.
 */
export async function getStudentComprehensiveProgressReport(
  studentId: string,
): Promise<StudentCourseProgressReport> {
  return getStudentCourseProgress(studentId)
}

/**
 * Alias semântico para relatório de progresso do curso/turma no Admin.
 */
export async function getCourseCohortProgressReport(courseId: string): Promise<{
  courseTitle: string
  totalLessons: number
  students: CourseStudentProgressAdminItem[]
}> {
  return getCourseStudentsProgressAdmin(courseId)
}

export async function getCourseStudentsProgressAdmin(courseId: string): Promise<{
  courseTitle: string
  totalLessons: number
  students: CourseStudentProgressAdminItem[]
}> {
  if (!courseId) return { courseTitle: '', totalLessons: 0, students: [] }

  try {
    // 1. Dados do curso
    let courseTitle = 'Curso'
    try {
      const c = await pb.collection('courses').getOne(courseId, { requestKey: null })
      courseTitle = c.title || courseTitle
    } catch {
      /* fallback */
    }

    // 2. Aulas do curso
    const lessons = await pb
      .collection('classroom_lessons')
      .getFullList({
        filter: `published = true && (course_id = "${courseId}" || course_id ~ "${courseId}")`,
        sort: 'order',
        requestKey: null,
      })
      .catch(() => [] as any[])
    const totalLessons = lessons.length
    const lessonIds = new Set(lessons.map((l) => l.id))

    // 3. Matrículas no curso
    const enrollments = await pb
      .collection('enrollments')
      .getFullList({
        filter: `course = "${courseId}"`,
        expand: 'student',
        requestKey: null,
      })
      .catch(() => [] as any[])

    // Certificados emitidos neste curso
    const certs = await pb
      .collection('course_certificates')
      .getFullList({
        filter: `course = "${courseId}"`,
        requestKey: null,
      })
      .catch(() => [] as any[])
    const certifiedUserIds = new Set(certs.map((c) => c.user))

    const students: CourseStudentProgressAdminItem[] = []

    for (const enr of enrollments) {
      const sId = enr.student || enr.expand?.student?.id
      if (!sId) continue

      const sName = enr.expand?.student?.name || 'Aluno'
      const sEmail = enr.expand?.student?.email || ''

      // Aulas concluídas deste aluno
      let completedCount = 0
      let lastDate: string | undefined

      if (totalLessons > 0) {
        try {
          const progresses = await pb.collection('lesson_progress').getFullList({
            filter: `user = "${sId}" && status = "concluida"`,
            sort: '-updated,-completed_at',
            requestKey: null,
          })
          for (const p of progresses) {
            if (lessonIds.has(p.lesson)) {
              completedCount++
              const dt = (p.completed_at || p.updated || p.created || '').slice(0, 10)
              if (dt && (!lastDate || dt > lastDate)) {
                lastDate = dt
              }
            }
          }
        } catch {
          /* fallback */
        }
      }

      const progressPercent =
        totalLessons > 0 ? Math.min(100, Math.round((completedCount / totalLessons) * 100)) : 0
      const status: CourseStudentProgressAdminItem['status'] =
        completedCount === 0
          ? 'nao_iniciado'
          : completedCount >= totalLessons && totalLessons > 0
            ? 'concluido'
            : 'em_andamento'

      students.push({
        studentId: sId,
        studentName: sName,
        studentEmail: sEmail,
        progressPercent,
        completedLessons: completedCount,
        totalLessons,
        lastActivityDate: lastDate || enr.updated?.slice(0, 10) || enr.created?.slice(0, 10),
        status,
        hasCertificate: certifiedUserIds.has(sId),
      })
    }

    students.sort((a, b) => b.progressPercent - a.progressPercent)

    return { courseTitle, totalLessons, students }
  } catch (err) {
    console.warn('[getCourseStudentsProgressAdmin] Erro:', err)
    return { courseTitle: '', totalLessons: 0, students: [] }
  }
}
