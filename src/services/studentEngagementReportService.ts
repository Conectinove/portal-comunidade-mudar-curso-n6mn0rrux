/**
 * studentEngagementReportService.ts
 * Serviço para relatórios de engajamento individual e em lote dos alunos (Frente 2)
 *
 * - Score 0-100 combinando: aulas assistidas (14d), posts, comentários, ofensiva e dias sem acesso
 * - Limiares de risco:
 *    • Engajado (verde): score >= 70
 *    • Morno (amarelo): score >= 45 e < 70
 *    • Em risco (laranja): score >= 20 e < 45
 *    • Crítico (vermelho): score < 20
 * - Histórico semanal das últimas 8 semanas (aulas assistidas)
 * - Cache (30-45s) com Promise.allSettled
 * - Exportação CSV
 */

import pb from '@/lib/pocketbase/client'
import { fetchWithCache } from '@/lib/queryCache'

export type EngagementRiskLevel = 'engajado' | 'morno' | 'em_risco' | 'critico'

export interface StudentEngagementSummary {
  userId: string
  name: string
  email: string
  avatar?: string
  role: string
  created: string
  lastSeenAt: string
  daysInactive: number
  streak: number
  streakRecord: number
  lessonsCompletedTotal: number
  lessonsCompletedLast14d: number
  postsCount: number
  commentsCount: number
  quizzesCount: number
  totalWatchTimeMinutes: number
  engagementScore: number // 0 a 100
  riskLevel: EngagementRiskLevel
  riskLabel: string
  coursesInProgress: Array<{
    courseId: string
    courseTitle: string
    progressPct: number
    lastLessonTitle?: string
    lastWatchedAt?: string
  }>
  weeklyActivity: Array<{
    weekLabel: string
    weekIndex: number
    lessonsWatched: number
  }>
}

export function computeEngagementScore(params: {
  lessonsLast14d: number
  postsCount: number
  commentsCount: number
  streak: number
  daysInactive: number
}): { score: number; riskLevel: EngagementRiskLevel; riskLabel: string } {
  const { lessonsLast14d, postsCount, commentsCount, streak, daysInactive } = params

  // 1. Componente Aulas últimos 14 dias (peso 35 pontos max): 7 aulas = 35pts
  const lessonsScore = Math.min(35, lessonsLast14d * 5)

  // 2. Componente Ofensiva ativa (peso 25 pontos max): 7 dias = 25pts
  const streakScore = Math.min(25, streak * 3.6)

  // 3. Componente Comunidade (posts + comentários) (peso 20 pontos max)
  const communityScore = Math.min(20, postsCount * 4 + commentsCount * 2)

  // 4. Penalidade de Inatividade (dias sem acesso)
  // 0 dias: +20 pts; 1-3 dias: +15 pts; 4-7 dias: +10 pts; 8-14 dias: +5 pts; >14 dias: 0 pts; >21 dias: penalidade
  let recencyScore = 0
  if (daysInactive <= 1) recencyScore = 20
  else if (daysInactive <= 3) recencyScore = 15
  else if (daysInactive <= 7) recencyScore = 10
  else if (daysInactive <= 14) recencyScore = 5
  else if (daysInactive <= 21) recencyScore = 0
  else recencyScore = -10

  const rawScore = lessonsScore + streakScore + communityScore + recencyScore
  const score = Math.max(0, Math.min(100, Math.round(rawScore)))

  let riskLevel: EngagementRiskLevel = 'critico'
  let riskLabel = 'Crítico'

  if (score >= 70) {
    riskLevel = 'engajado'
    riskLabel = 'Engajado'
  } else if (score >= 45) {
    riskLevel = 'morno'
    riskLabel = 'Morno'
  } else if (score >= 20) {
    riskLevel = 'em_risco'
    riskLabel = 'Em Risco'
  } else {
    riskLevel = 'critico'
    riskLabel = 'Crítico'
  }

  return { score, riskLevel, riskLabel }
}

/**
 * Busca e calcula o relatório de engajamento de todos os alunos em lote
 */
export async function getStudentsEngagementReports(): Promise<StudentEngagementSummary[]> {
  return fetchWithCache(
    'admin:students:engagement_reports:v2',
    async () => {
      // Consultas paralelas em lote com Promise.allSettled
      const [
        usersRes,
        progressRes,
        postsRes,
        commentsRes,
        quizzesRes,
        coursesRes,
        enrollmentsRes,
        lessonsRes,
      ] = await Promise.allSettled([
        pb.collection('users').getFullList({
          filter: 'disabled = false',
          sort: '-created',
          requestKey: null,
        }),
        pb.collection('lesson_progress').getFullList({
          sort: '-updated',
          requestKey: null,
        }),
        pb.collection('posts').getFullList({
          fields: 'id,author,created',
          requestKey: null,
        }),
        pb.collection('comments').getFullList({
          fields: 'id,author,created',
          requestKey: null,
        }),
        pb.collection('quiz_attempts').getFullList({
          fields: 'id,user,score,created',
          requestKey: null,
        }),
        pb.collection('courses').getFullList({
          fields: 'id,title',
          requestKey: null,
        }),
        pb.collection('enrollments').getFullList({
          fields: 'id,student,course,created,updated',
          requestKey: null,
        }),
        pb.collection('classroom_lessons').getFullList({
          fields: 'id,course_id,title',
          requestKey: null,
        }),
      ])

      const users = usersRes.status === 'fulfilled' ? usersRes.value : []
      const lessonProgress = progressRes.status === 'fulfilled' ? progressRes.value : []
      const posts = postsRes.status === 'fulfilled' ? postsRes.value : []
      const comments = commentsRes.status === 'fulfilled' ? commentsRes.value : []
      const quizzes = quizzesRes.status === 'fulfilled' ? quizzesRes.value : []
      const courses = coursesRes.status === 'fulfilled' ? coursesRes.value : []
      const enrollments = enrollmentsRes.status === 'fulfilled' ? enrollmentsRes.value : []
      const lessons = lessonsRes.status === 'fulfilled' ? lessonsRes.value : []

      // Mapa de cursos
      const courseMap = new Map<string, string>()
      courses.forEach((c) => courseMap.set(c.id, c.title || c.name || 'Curso'))

      // Mapas de aulas: metadados por id e lista de aulas por curso (course_id é texto na classroom_lessons)
      const lessonMeta = new Map<string, { courseId?: string; title?: string }>()
      const lessonsByCourse = new Map<string, Array<{ id: string; title?: string }>>()
      lessons.forEach((l) => {
        lessonMeta.set(l.id, { courseId: l.course_id, title: l.title })
        if (l.course_id) {
          const list = lessonsByCourse.get(l.course_id) || []
          list.push({ id: l.id, title: l.title })
          lessonsByCourse.set(l.course_id, list)
        }
      })

      const now = Date.now()
      const fourteenDaysAgo = now - 14 * 24 * 60 * 60 * 1000

      // Data de conclusão preferencial: completed_at > updated > created
      const completionMs = (p: any): number =>
        new Date(p.completed_at || p.updated || p.created || 0).getTime()

      // Mapas de agregação por usuário
      const progressByUser = new Map<string, any[]>()
      lessonProgress.forEach((p) => {
        if (!p.user) return
        const list = progressByUser.get(p.user) || []
        list.push(p)
        progressByUser.set(p.user, list)
      })

      const postsByUser = new Map<string, number>()
      posts.forEach((p) => {
        if (!p.author) return
        postsByUser.set(p.author, (postsByUser.get(p.author) || 0) + 1)
      })

      const commentsByUser = new Map<string, number>()
      comments.forEach((c) => {
        if (!c.author) return
        commentsByUser.set(c.author, (commentsByUser.get(c.author) || 0) + 1)
      })

      const quizzesByUser = new Map<string, number>()
      quizzes.forEach((q) => {
        if (!q.user) return
        quizzesByUser.set(q.user, (quizzesByUser.get(q.user) || 0) + 1)
      })

      const enrollmentsByUser = new Map<string, any[]>()
      enrollments.forEach((e) => {
        if (!e.student) return
        const list = enrollmentsByUser.get(e.student) || []
        list.push(e)
        enrollmentsByUser.set(e.student, list)
      })

      const reports: StudentEngagementSummary[] = []

      // Filtra apenas estudantes/alunos (exclui admin_master para a lista)
      const studentsList = users.filter((u) => u.role !== 'admin_master')

      for (const u of studentsList) {
        const uProg = progressByUser.get(u.id) || []
        const uPosts = postsByUser.get(u.id) || 0
        const uComments = commentsByUser.get(u.id) || 0
        const uQuizzes = quizzesByUser.get(u.id) || 0
        const uEnrollments = enrollmentsByUser.get(u.id) || []

        // Inatividade
        let latestActivityMs = u.created ? new Date(u.created).getTime() : now
        if (u.last_seen_at) {
          latestActivityMs = Math.max(latestActivityMs, new Date(u.last_seen_at).getTime())
        }
        uProg.forEach((p) => {
          const t = Math.max(
            new Date(p.updated || p.created || 0).getTime(),
            p.completed_at ? new Date(p.completed_at).getTime() : 0,
          )
          if (t > latestActivityMs) latestActivityMs = t
        })

        const daysInactive = Math.max(
          0,
          Math.floor((now - latestActivityMs) / (24 * 60 * 60 * 1000)),
        )

        // Aulas concluídas
        const completedLessons = uProg.filter((p) => p.status === 'concluida')
        const lessonsCompletedTotal = completedLessons.length

        // Aulas assistidas nos últimos 14 dias
        const lessonsCompletedLast14d = completedLessons.filter(
          (p) => completionMs(p) >= fourteenDaysAgo,
        ).length

        // Tempo total assistido (estimado em minutos: ~15min por aula concluída + segundos assistidos se houver)
        const totalWatchTimeMinutes = uProg.reduce((acc, p) => {
          const duration = Number(p.seconds_watched || (p.status === 'concluida' ? 900 : 300))
          return acc + Math.round(duration / 60)
        }, 0)

        // Ofensiva
        const streak = Number(u.streak || 0)
        const streakRecord = Math.max(streak, Number(u.max_streak || u.best_streak || streak))

        // Cálculo do Score e Risco
        const { score, riskLevel, riskLabel } = computeEngagementScore({
          lessonsLast14d: lessonsCompletedLast14d,
          postsCount: uPosts,
          commentsCount: uComments,
          streak,
          daysInactive,
        })

        // Cursos em andamento: progresso real = aulas concluídas / aulas do curso (via course_id)
        const completedIds = new Set(completedLessons.map((p) => p.lesson))
        const coursesInProgress = uEnrollments.map((enr) => {
          const cTitle = courseMap.get(enr.course) || 'Curso'
          const courseLessons = lessonsByCourse.get(enr.course) || []
          const done = courseLessons.filter((l) => completedIds.has(l.id)).length
          const progressPct =
            courseLessons.length > 0 ? Math.round((done / courseLessons.length) * 100) : 0

          const lastCompleted = completedLessons
            .filter((p) => lessonMeta.get(p.lesson)?.courseId === enr.course)
            .sort((a, b) => completionMs(b) - completionMs(a))[0]

          return {
            courseId: enr.course,
            courseTitle: cTitle,
            progressPct,
            lastLessonTitle: lastCompleted
              ? lessonMeta.get(lastCompleted.lesson)?.title
              : undefined,
            lastWatchedAt:
              lastCompleted?.completed_at || lastCompleted?.updated || enr.updated || enr.created,
          }
        })

        // Atividade semanal nas últimas 8 semanas (aulas assistidas)
        const weeklyActivity: Array<{
          weekLabel: string
          weekIndex: number
          lessonsWatched: number
        }> = []

        for (let w = 7; w >= 0; w--) {
          const weekStart = now - (w * 7 + 7) * 24 * 60 * 60 * 1000
          const weekEnd = now - w * 7 * 24 * 60 * 60 * 1000
          const dStart = new Date(weekStart)
          const label = `Sem ${8 - w} (${dStart.getDate()}/${dStart.getMonth() + 1})`

          const count = completedLessons.filter((p) => {
            const t = completionMs(p)
            return t >= weekStart && t < weekEnd
          }).length

          weeklyActivity.push({
            weekLabel: label,
            weekIndex: 8 - w,
            lessonsWatched: count,
          })
        }

        reports.push({
          userId: u.id,
          name: u.name || u.username || 'Aluno',
          email: u.email || '',
          avatar: u.avatar,
          role: u.role || 'estudante',
          created: u.created,
          lastSeenAt: new Date(latestActivityMs).toISOString(),
          daysInactive,
          streak,
          streakRecord,
          lessonsCompletedTotal,
          lessonsCompletedLast14d,
          postsCount: uPosts,
          commentsCount: uComments,
          quizzesCount: uQuizzes,
          totalWatchTimeMinutes,
          engagementScore: score,
          riskLevel,
          riskLabel,
          coursesInProgress,
          weeklyActivity,
        })
      }

      // Ordena por score crescente (prioriza alunos que precisam de atenção)
      return reports.sort((a, b) => a.engagementScore - b.engagementScore)
    },
    { ttlMs: 30 * 1000 },
  )
}

/**
 * Converte a lista de relatórios para CSV em PT-BR
 */
export function exportEngagementReportsToCsv(reports: StudentEngagementSummary[]): string {
  const headers = [
    'ID Aluno',
    'Nome Completo',
    'E-mail',
    'Nível de Engajamento',
    'Score (0-100)',
    'Dias sem Acesso',
    'Último Acesso',
    'Aulas (Últimos 14d)',
    'Aulas Concluídas Total',
    'Tempo Assistido (min)',
    'Ofensiva Atual (dias)',
    'Recorde Ofensiva (dias)',
    'Posts no Feed',
    'Comentários',
    'Quizzes Feitos',
  ]

  const rows = reports.map((r) => [
    `"${r.userId}"`,
    `"${r.name.replace(/"/g, '""')}"`,
    `"${r.email.replace(/"/g, '""')}"`,
    `"${r.riskLabel}"`,
    r.engagementScore,
    r.daysInactive,
    `"${new Date(r.lastSeenAt).toLocaleDateString('pt-BR')}"`,
    r.lessonsCompletedLast14d,
    r.lessonsCompletedTotal,
    r.totalWatchTimeMinutes,
    r.streak,
    r.streakRecord,
    r.postsCount,
    r.commentsCount,
    r.quizzesCount,
  ])

  return [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n')
}
