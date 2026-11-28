import pb from '@/lib/pocketbase/client'

export interface WeekLessonItem {
  id: string
  title: string
  className: string
  classId: string
  date: string
  status: 'agendada' | 'em_andamento' | 'concluida'
  attendanceStatus?: 'present' | 'absent' | 'late' | 'pendente'
  recordingUrl?: string
}

export interface StudentGoalSummary {
  id: string
  title: string
  status: string
  category?: string
  evidence_status?: string
  evidence_text?: string
  evidence_url?: string
}

export interface CommunityEngagementBreakdown {
  forumThreads: number
  pollVotes: number
  videoFeedbacks: number
  flashcardsCount: number
  certificatesCount: number
  attendanceCount: number
  typingSessionsCount: number
  materialsDownloadedCount: number
  feedPosts: number
  moodEntries: number
  courseReviewsCount?: number
  lessonSubmissionsCount?: number
}

export interface StudentPerformanceData {
  // Frequência
  attendanceRate: number | null // null se não houver registros
  presentCount: number
  absentCount: number
  lateCount: number
  totalAttendanceRecords: number

  // Aulas concluídas vs planejadas
  completedLessonsCount: number
  totalLessonsCount: number

  // Gamificação / XP / Ranking
  xpTotal: number | null
  xpMonth: number | null
  rankingPosition: number | null
  streak: number | null

  // Metas da jornada
  totalGoals: number
  completedGoals: number
  goals: StudentGoalSummary[]

  // Simulados
  quizAttemptsCount: number
  quizAverageScore: number | null
  quizBestScore: number | null
  quizRecentTrendDelta: number | null // últimas tentativas vs média geral (pontos percentuais)
  quizRecentTrendDirection: 'up' | 'down' | 'flat' | null
  quizAccuracyRate: number | null // taxa de acerto média (%)
  quizAvgDurationSeconds: number | null // tempo médio em segundos (quando disponível)
  quizBestByType: Array<{ quizTitle: string; bestScore: number; attempts: number }>
  quizRecentAttempts: Array<{
    id: string
    date: string
    title: string
    score: number
    percentage: number
  }>

  // Badges
  earnedBadgesCount: number
  badges: Array<{ id: string; name: string; icon?: string; color?: string; earned_at?: string }>

  // NPS
  lastNpsScore: number | null
  lastNpsDate: string | null

  // Digitação (Typing Lab)
  typingBestWpm: number | null
  typingAvgWpm: number | null
  typingAvgAccuracy: number | null
  typingTotalSessions: number
  typingMinutesPracticed: number
  typingPerfectSessions: number

  // KPIs derivados de digitação (0.0.340)
  typingTrendDelta: number | null // última semana vs média geral, em pontos de WPM
  typingTrendDirection: 'up' | 'down' | 'flat' | null
  typingBestAccuracy: number | null
  typingStreakDays: number // sequência de dias praticados
  typingWeeklyAvg: Array<{ weekLabel: string; avgWpm: number; sessions: number }>

  typingSessions: Array<{
    id: string
    wpm: number
    accuracy: number
    date: string
    licao: string
    durationSeconds: number
  }>

  // Aulas da semana
  weekLessons: WeekLessonItem[]

  // Novos KPIs expandidos (Frente 4)
  externalCertificationsCount: number
  totalWorkloadHoursCertifications: number
  certificationsList: Array<{
    id: string
    title: string
    issuer: string
    issue_date: string
    workload_hours: number
    credential_url?: string
  }>
  courseAverageProgressPercent: number | null
  coursesEnrolledCount: number
  coursesCompletedCount: number
  coursesProgressList: import('./courseProgressService').CourseProgressItem[]
  level?: number | null
  userRole?: string
  typingGoalAchieved: boolean
  typingGoalTargetWpm: number | null
  typingGoalTargetAccuracy: number | null
  feedPostsCount: number
  feedCommentsCount: number
  feedLikesCount: number
  pollVotesCount: number
  forumThreadsCount: number
  videoFeedbacksCount: number
  flashcardsCount: number
  courseCertificatesCount: number
  studyMaterialsDownloadedCount: number
  presenceRecordsCount: number
  lastMoodEmoji: string | null
  lastMoodNote: string | null
  courseReviewsCount: number
  lessonSubmissionsCount: number
  communityEngagementScore: {
    total: number
    level: string
    breakdown: CommunityEngagementBreakdown
  }
  rewardsClaimedCount: number
  completedMissionsCount: number

  // Frente 4: Desafios, Ranking no Período e Evolução de XP
  challengesSummary: {
    totalParticipations: number
    completedCount: number
    claimedCount: number
    totalXpEarned: number
    list: Array<{
      id: string
      title: string
      progress: number
      target_value: number
      unit_label?: string
      completed: boolean
      reward_claimed: boolean
      xp_reward: number
    }>
  }
  xpEvolution: Array<{
    date: string
    amount: number
    accumulated: number
    reason: string
  }>
  xpPeriodEarned: number
}

export async function getStudentPerformance(studentId: string): Promise<StudentPerformanceData> {
  const result: StudentPerformanceData = {
    attendanceRate: null,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    totalAttendanceRecords: 0,
    completedLessonsCount: 0,
    totalLessonsCount: 0,
    xpTotal: null,
    xpMonth: null,
    rankingPosition: null,
    streak: null,
    totalGoals: 0,
    completedGoals: 0,
    goals: [],
    quizAttemptsCount: 0,
    quizAverageScore: null,
    quizBestScore: null,
    quizRecentTrendDelta: null,
    quizRecentTrendDirection: null,
    quizAccuracyRate: null,
    quizAvgDurationSeconds: null,
    quizBestByType: [],
    quizRecentAttempts: [],
    earnedBadgesCount: 0,
    badges: [],
    lastNpsScore: null,
    lastNpsDate: null,
    typingBestWpm: null,
    typingAvgWpm: null,
    typingAvgAccuracy: null,
    typingTotalSessions: 0,
    typingMinutesPracticed: 0,
    typingPerfectSessions: 0,
    typingTrendDelta: null,
    typingTrendDirection: null,
    typingBestAccuracy: null,
    typingStreakDays: 0,
    typingWeeklyAvg: [],
    typingSessions: [],
    weekLessons: [],
    externalCertificationsCount: 0,
    totalWorkloadHoursCertifications: 0,
    certificationsList: [],
    courseAverageProgressPercent: null,
    coursesEnrolledCount: 0,
    coursesCompletedCount: 0,
    coursesProgressList: [],
    typingGoalAchieved: false,
    typingGoalTargetWpm: null,
    typingGoalTargetAccuracy: null,
    feedPostsCount: 0,
    feedCommentsCount: 0,
    feedLikesCount: 0,
    pollVotesCount: 0,
    forumThreadsCount: 0,
    videoFeedbacksCount: 0,
    flashcardsCount: 0,
    courseCertificatesCount: 0,
    studyMaterialsDownloadedCount: 0,
    presenceRecordsCount: 0,
    lastMoodEmoji: null,
    lastMoodNote: null,
    courseReviewsCount: 0,
    lessonSubmissionsCount: 0,
    communityEngagementScore: {
      total: 0,
      level: 'Iniciante',
      breakdown: {
        forumThreads: 0,
        pollVotes: 0,
        videoFeedbacks: 0,
        flashcardsCount: 0,
        certificatesCount: 0,
        attendanceCount: 0,
        typingSessionsCount: 0,
        materialsDownloadedCount: 0,
        feedPosts: 0,
        moodEntries: 0,
        courseReviewsCount: 0,
        lessonSubmissionsCount: 0,
      },
    },
    rewardsClaimedCount: 0,
    completedMissionsCount: 0,
    challengesSummary: {
      totalParticipations: 0,
      completedCount: 0,
      claimedCount: 0,
      totalXpEarned: 0,
      list: [],
    },
    xpEvolution: [],
    xpPeriodEarned: 0,
  }

  if (!studentId) return result

  try {
    // 1. Dados do Usuário (XP, Streak)
    const userPromise = pb
      .collection('users')
      .getOne(studentId)
      .then((u: any) => {
        result.xpTotal = u.xp_total !== undefined && u.xp_total !== null ? Number(u.xp_total) : null
        result.xpMonth = u.xp_month !== undefined && u.xp_month !== null ? Number(u.xp_month) : null
        result.streak = u.streak !== undefined && u.streak !== null ? Number(u.streak) : null
        result.level = u.level !== undefined && u.level !== null ? Number(u.level) : 1
        result.userRole = u.role || 'aluno'
      })
      .catch(() => {})

    // 2. Posição no Ranking (ordenar por -xp_total)
    const rankingPromise = pb
      .collection('users')
      .getList(1, 100, {
        sort: '-xp_total',
        filter: 'disabled = false',
        fields: 'id,xp_total',
      })
      .then((res) => {
        const idx = res.items.findIndex((item) => item.id === studentId)
        if (idx !== -1) {
          result.rankingPosition = idx + 1
        }
      })
      .catch(() => {})

    // 3. Matrículas do aluno para encontrar as turmas
    const enrollmentsPromise = pb
      .collection('enrollments')
      .getFullList({
        filter: `student = "${studentId}"`,
      })
      .catch(() => [] as any[])

    // 3.1 Progresso Consolidado de Cursos
    const coursesProgressPromise = import('./courseProgressService')
      .then((m) => m.getStudentCourseProgress(studentId))
      .catch(() => null)

    // 4. Presença do aluno (attendance_records)
    const attendancePromise = pb
      .collection('attendance_records')
      .getFullList({
        filter: `user = "${studentId}"`,
        sort: '-date',
      })
      .catch(() => [] as any[])

    // 5. Metas (monthly_goals e student_goals)
    const monthlyGoalsPromise = pb
      .collection('monthly_goals')
      .getFullList({
        filter: `user = "${studentId}"`,
        sort: '-created',
      })
      .catch(() => [] as any[])

    const studentGoalsPromise = pb
      .collection('student_goals')
      .getFullList({
        filter: `student = "${studentId}"`,
        sort: '-created',
      })
      .catch(() => [] as any[])

    // 6. Simulados (quiz_attempts)
    const quizPromise = pb
      .collection('quiz_attempts')
      .getFullList({
        filter: `user = "${studentId}"`,
        expand: 'quiz',
        sort: '-created',
      })
      .catch(() => [] as any[])

    // 7. Badges conquistados (user_badges)
    const badgesPromise = pb
      .collection('user_badges')
      .getFullList({
        filter: `user = "${studentId}"`,
        expand: 'badge',
        sort: '-earned_at,-created',
      })
      .catch(() => [] as any[])

    // 8. Último NPS respondido
    const npsPromise = pb
      .collection('nps_responses')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
        sort: '-created',
      })
      .catch(() => ({ items: [] as any[] }))

    // 9. Progresso de aulas (lesson_progress)
    const lessonProgressPromise = pb
      .collection('lesson_progress')
      .getFullList({
        filter: `user = "${studentId}" && status = "concluida"`,
      })
      .catch(() => [] as any[])

    // 10. Sessões de digitação do aluno (typing_sessions)
    // Critério confiável (verificado em produção): duration_seconds>=5 && correct_chars>0 —
    // NUNCA o campo completed (todas as linhas reais têm completed=false).
    const typingSessionsPromise = pb
      .collection('typing_sessions')
      .getFullList({
        filter: `user = "${studentId}" && duration_seconds >= 5 && correct_chars > 0`,
        sort: '-created',
      })
      .catch(async () => {
        // Fallback: se user for outro campo ou falhar por auth
        return [] as any[]
      })

    // 11. Certificações externas (external_certifications)
    const certsPromise = pb
      .collection('external_certifications')
      .getFullList({
        filter: `user = "${studentId}"`,
        sort: '-issue_date,-created',
      })
      .catch(() => [] as any[])

    // 12. Metas de digitação personalizadas (user_typing_goals)
    const typingGoalsPromise = pb
      .collection('user_typing_goals')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
        sort: '-created',
      })
      .catch(() => ({ items: [] as any[] }))

    // 13. Participação no feed (posts, post_comments, post_likes)
    const feedPostsPromise = pb
      .collection('posts')
      .getList(1, 1, {
        filter: `author = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    const feedCommentsPromise = pb
      .collection('post_comments')
      .getList(1, 1, {
        filter: `author = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    const feedLikesPromise = pb
      .collection('post_likes')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    // 13b. Novas fontes da Comunidade: Votos em enquetes (poll_votes)
    const pollVotesPromise = pb
      .collection('poll_votes')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    // 13c. Tópicos no fórum de cursos (course_forum_threads)
    const forumThreadsPromise = pb
      .collection('course_forum_threads')
      .getList(1, 1, {
        filter: `author = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    // 13d. Feedbacks em vídeos de aulas (video_feedback)
    const videoFeedbackPromise = pb
      .collection('video_feedback')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    // 13e. Registro de humor/humores (moods)
    const moodsPromise = pb
      .collection('moods')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
        sort: '-created',
      })
      .catch(() => ({ items: [] as any[], totalItems: 0 }))

    // 13f. Flashcards criados/estudados pelo aluno (user_flashcards)
    const flashcardsPromise = pb
      .collection('user_flashcards')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    // 13g. Certificados de cursos emitidos pelo portal (course_certificates)
    const courseCertificatesPromise = pb
      .collection('course_certificates')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    // 13h. Downloads de materiais de apoio — a coleção study_material_downloads não existe
    // no schema; o contador é derivado de study_materials.downloads_count via serviço de
    // materiais, então aqui fica 0 sem consulta inválida (evita 400 silencioso).
    const materialDownloadsPromise = Promise.resolve({ totalItems: 0 })

    // 13i. Avaliações de cursos feitas pelo aluno (course_reviews)
    const courseReviewsPromise = pb
      .collection('course_reviews')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    // 13j. Submissões de lições/atividades práticas (lesson_submissions)
    const lessonSubmissionsPromise = pb
      .collection('lesson_submissions')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    // 14. Resgates de recompensas (coleção real: redemptions, não reward_redemptions)
    const rewardsPromise = pb
      .collection('redemptions')
      .getList(1, 1, {
        filter: `user = "${studentId}"`,
      })
      .catch(() => ({ totalItems: 0 }))

    // 15. Frente 4: Participação em desafios (challenge_participations)
    const challengesPromise = pb
      .collection('challenge_participations')
      .getFullList({
        filter: `user = "${studentId}"`,
        expand: 'challenge',
        sort: '-created',
      })
      .catch(() => [] as any[])

    // 16. Frente 4: Histórico de XP (xp_history)
    const xpHistoryPromise = pb
      .collection('xp_history')
      .getFullList({
        filter: `user = "${studentId}"`,
        sort: 'created',
      })
      .catch(() => [] as any[])

    const [
      ,
      ,
      enrollments,
      attendances,
      mGoals,
      sGoals,
      quizzes,
      userBadges,
      npsRes,
      progressList,
      typingList,
      certsList,
      typingGoalsRes,
      feedPostsRes,
      feedCommentsRes,
      feedLikesRes,
      pollVotesRes,
      forumThreadsRes,
      videoFeedbackRes,
      moodsRes,
      flashcardsRes,
      courseCertsRes,
      materialDownloadsRes,
      courseReviewsRes,
      lessonSubmissionsRes,
      rewardsRes,
      challengeParts,
      xpHistoryList,
      coursesProgressRes,
    ] = await Promise.all([
      userPromise,
      rankingPromise,
      enrollmentsPromise,
      attendancePromise,
      monthlyGoalsPromise,
      studentGoalsPromise,
      quizPromise,
      badgesPromise,
      npsPromise,
      lessonProgressPromise,
      typingSessionsPromise,
      certsPromise,
      typingGoalsPromise,
      feedPostsPromise,
      feedCommentsPromise,
      feedLikesPromise,
      pollVotesPromise,
      forumThreadsPromise,
      videoFeedbackPromise,
      moodsPromise,
      flashcardsPromise,
      courseCertificatesPromise,
      materialDownloadsPromise,
      courseReviewsPromise,
      lessonSubmissionsPromise,
      rewardsPromise,
      challengesPromise,
      xpHistoryPromise,
      coursesProgressPromise,
    ])
    if (coursesProgressRes) {
      result.coursesEnrolledCount = coursesProgressRes.totalEnrolledCourses
      result.coursesCompletedCount = coursesProgressRes.totalCompletedCourses
      result.courseAverageProgressPercent = coursesProgressRes.averageProgressPercent
      result.coursesProgressList = coursesProgressRes.courses
      if (coursesProgressRes.courses.length > 0) {
        const sumCompleted = coursesProgressRes.courses.reduce(
          (acc, c) => acc + c.completedLessons,
          0,
        )
        const sumTotal = coursesProgressRes.courses.reduce((acc, c) => acc + c.totalLessons, 0)
        if (sumTotal > 0) {
          result.completedLessonsCount = sumCompleted
          result.totalLessonsCount = sumTotal
        }
      }
    }
    // Processar Desafios do aluno (Frente 4)
    if (challengeParts && challengeParts.length > 0) {
      let earnedFromChallenges = 0
      let completedChCount = 0
      let claimedChCount = 0

      const mappedCh = challengeParts.map((cp: any) => {
        const ch = cp.expand?.challenge || {}
        const xpReward = Number(ch.xp_reward || 0)
        const isCompleted = Boolean(cp.completed)
        const isClaimed = Boolean(cp.reward_claimed)

        if (isCompleted) completedChCount++
        if (isClaimed) {
          claimedChCount++
          earnedFromChallenges += xpReward
        }

        return {
          id: cp.id,
          title: ch.title || 'Desafio',
          progress: Number(cp.progress || 0),
          target_value: Number(ch.target_value || 1),
          unit_label: ch.unit_label || 'atividades',
          completed: isCompleted,
          reward_claimed: isClaimed,
          xp_reward: xpReward,
        }
      })

      result.challengesSummary = {
        totalParticipations: challengeParts.length,
        completedCount: completedChCount,
        claimedCount: claimedChCount,
        totalXpEarned: earnedFromChallenges,
        list: mappedCh,
      }
    }

    // Processar Histórico e Evolução de XP (Frente 4)
    if (xpHistoryList && xpHistoryList.length > 0) {
      let runningTotal = 0
      let periodTotal = 0
      const evolution = xpHistoryList.map((entry: any) => {
        const amt = Number(entry.amount || 0)
        runningTotal += amt
        periodTotal += amt
        return {
          date: String(entry.created || '').slice(0, 10),
          amount: amt,
          accumulated: runningTotal,
          reason: entry.description || 'Atividade acadêmica',
        }
      })
      result.xpEvolution = evolution
      result.xpPeriodEarned = periodTotal
      if (result.xpTotal === null && runningTotal > 0) {
        result.xpTotal = runningTotal
      }
    }
    // Processar Certificações Externas (Frente 1 & 4)
    if (certsList && certsList.length > 0) {
      result.externalCertificationsCount = certsList.length
      let totalWorkload = 0
      result.certificationsList = certsList.map((c: any) => {
        const wh = Number(c.workload_hours || 0)
        totalWorkload += wh
        return {
          id: c.id,
          title: c.title || 'Certificado',
          issuer: c.issuer || 'Instituição',
          issue_date: c.issue_date || '',
          workload_hours: wh,
          credential_url: c.credential_url || undefined,
        }
      })
      result.totalWorkloadHoursCertifications = totalWorkload
    }

    // Processar Metas de Digitação (Frente 3 & 4)
    if (typingGoalsRes && typingGoalsRes.items && typingGoalsRes.items.length > 0) {
      const g = typingGoalsRes.items[0]
      result.typingGoalAchieved = Boolean(g.achieved)
      result.typingGoalTargetWpm = g.target_wpm ? Number(g.target_wpm) : null
      result.typingGoalTargetAccuracy = g.target_accuracy ? Number(g.target_accuracy) : null
    }

    // Processar Interações do Feed e Comunidade Ampliada
    result.feedPostsCount = Number(feedPostsRes?.totalItems || 0)
    result.feedCommentsCount = Number(feedCommentsRes?.totalItems || 0)
    result.feedLikesCount = Number(feedLikesRes?.totalItems || 0)
    result.pollVotesCount = Number(pollVotesRes?.totalItems || 0)
    result.forumThreadsCount = Number(forumThreadsRes?.totalItems || 0)
    result.videoFeedbacksCount = Number(videoFeedbackRes?.totalItems || 0)
    result.flashcardsCount = Number(flashcardsRes?.totalItems || 0)
    result.courseCertificatesCount = Number(courseCertsRes?.totalItems || 0)
    result.studyMaterialsDownloadedCount = Number(materialDownloadsRes?.totalItems || 0)
    result.presenceRecordsCount = Number(
      attendances?.filter((a: any) => a.status === 'present').length || 0,
    )
    result.courseReviewsCount = Number(courseReviewsRes?.totalItems || 0)
    result.lessonSubmissionsCount = Number(lessonSubmissionsRes?.totalItems || 0)

    if (moodsRes && moodsRes.items && moodsRes.items.length > 0) {
      result.lastMoodEmoji = moodsRes.items[0].mood || null
      result.lastMoodNote = moodsRes.items[0].note || null
    }

    const moodEntriesCount = moodsRes && moodsRes.items ? moodsRes.items.length : 0

    const engagementTotal =
      result.feedPostsCount * 12 +
      result.pollVotesCount * 5 +
      result.forumThreadsCount * 15 +
      result.videoFeedbacksCount * 10 +
      result.flashcardsCount * 10 +
      result.courseCertificatesCount * 50 +
      result.presenceRecordsCount * 25 +
      result.courseReviewsCount * 20 +
      result.lessonSubmissionsCount * 15 +
      (result.typingTotalSessions || 0) * 8 +
      result.studyMaterialsDownloadedCount * 6 +
      moodEntriesCount * 4
    let engagementLevel = 'Explorador'
    if (engagementTotal >= 500) {
      engagementLevel = 'Lenda da Comunidade'
    } else if (engagementTotal >= 250) {
      engagementLevel = 'Líder Colaborador'
    } else if (engagementTotal >= 100) {
      engagementLevel = 'Aluno Ativo'
    } else if (engagementTotal >= 30) {
      engagementLevel = 'Participante'
    }

    result.communityEngagementScore = {
      total: engagementTotal,
      level: engagementLevel,
      breakdown: {
        forumThreads: result.forumThreadsCount,
        pollVotes: result.pollVotesCount,
        videoFeedbacks: result.videoFeedbacksCount,
        flashcardsCount: result.flashcardsCount,
        certificatesCount: result.courseCertificatesCount,
        attendanceCount: result.presenceRecordsCount,
        typingSessionsCount: result.typingTotalSessions || 0,
        materialsDownloadedCount: result.studyMaterialsDownloadedCount,
        feedPosts: result.feedPostsCount,
        moodEntries: moodEntriesCount,
        courseReviewsCount: result.courseReviewsCount,
        lessonSubmissionsCount: result.lessonSubmissionsCount,
      },
    }

    // Processar Resgates de recompensas (Frente 4)
    result.rewardsClaimedCount = Number(rewardsRes?.totalItems || 0)

    // Calcular Métricas de Digitação (Typing Lab)
    if (typingList && typingList.length > 0) {
      result.typingTotalSessions = typingList.length
      let sumWpm = 0
      let sumAcc = 0
      let maxWpm = 0
      let maxAcc = 0
      let totalSeconds = 0
      let perfectCount = 0

      const mappedSessions: typeof result.typingSessions = []

      for (const s of typingList) {
        const wpmVal = Number(s.wpm ?? 0)
        const accVal = Number(s.accuracy ?? 0)
        const durSec = Number(s.duration_seconds ?? s.durationSeconds ?? 60)

        sumWpm += wpmVal
        sumAcc += accVal
        totalSeconds += durSec

        if (wpmVal > maxWpm) maxWpm = wpmVal
        if (accVal > maxAcc) maxAcc = accVal
        if (accVal >= 98 && wpmVal >= 25) perfectCount++

        mappedSessions.push({
          id: s.id,
          wpm: wpmVal,
          accuracy: accVal,
          date: (s.created || '').slice(0, 10),
          licao: s.licao || s.material_title || 'Exercício Prático',
          durationSeconds: durSec,
        })
      }

      result.typingBestWpm = maxWpm > 0 ? maxWpm : null
      result.typingAvgWpm = Math.round(sumWpm / typingList.length)
      result.typingAvgAccuracy = Math.round(sumAcc / typingList.length)
      result.typingMinutesPracticed = Math.max(1, Math.round(totalSeconds / 60))
      result.typingPerfectSessions = perfectCount
      result.typingBestAccuracy = maxAcc > 0 ? Math.round(maxAcc) : null
      result.typingSessions = mappedSessions

      // ---- KPIs derivados (0.0.340): tendência, streak e média semanal de WPM ----

      // Tendência de WPM: média dos últimos 7 dias vs média geral
      const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000
      const lastWeekSessions = mappedSessions.filter((s) => {
        const dMs = new Date(`${s.date}T00:00:00`).getTime()
        return !isNaN(dMs) && dMs >= weekAgoMs
      })

      if (lastWeekSessions.length > 0) {
        const lastWeekAvg =
          lastWeekSessions.reduce((acc, s) => acc + s.wpm, 0) / lastWeekSessions.length
        const overallAvg = result.typingAvgWpm || 0
        const delta = Math.round(lastWeekAvg - overallAvg)

        result.typingTrendDelta = delta
        result.typingTrendDirection = delta > 2 ? 'up' : delta < -2 ? 'down' : 'flat'
      }

      // Sequência de dias praticados (streak de digitação), contando do mais recente pra trás
      const uniqueDays = Array.from(new Set(mappedSessions.map((s) => s.date)))
        .sort()
        .reverse()
      let streakDays = 0
      if (uniqueDays.length > 0) {
        // A sessão mais recente define o ponto de partida — tolera até 1 dia de gap
        const mostRecentDay = new Date(`${uniqueDays[0]}T00:00:00`)
        const daysSinceLast = Math.floor((Date.now() - mostRecentDay.getTime()) / 86400000)

        if (daysSinceLast <= 1) {
          let cursor = mostRecentDay
          for (const dayStr of uniqueDays) {
            const dayDate = new Date(`${dayStr}T00:00:00`)
            const diffDays = Math.round((cursor.getTime() - dayDate.getTime()) / 86400000)
            if (diffDays <= 1) {
              streakDays++
              cursor = dayDate
            } else {
              break
            }
          }
        }
      }
      result.typingStreakDays = streakDays

      // Média de WPM por semana (últimas 6 semanas) para mini-gráfico violeta
      const weeklyBuckets: Record<string, { sum: number; count: number }> = {}
      for (const s of mappedSessions) {
        const sDate = new Date(`${s.date}T00:00:00`)
        if (isNaN(sDate.getTime())) continue
        // Chave: segunda-feira da semana da sessão
        const day = sDate.getDay()
        const diffToMonday = (day + 6) % 7
        const monday = new Date(sDate)
        monday.setDate(sDate.getDate() - diffToMonday)
        const key = monday.toISOString().slice(0, 10)
        if (!weeklyBuckets[key]) weeklyBuckets[key] = { sum: 0, count: 0 }
        weeklyBuckets[key].sum += s.wpm
        weeklyBuckets[key].count += 1
      }

      result.typingWeeklyAvg = Object.entries(weeklyBuckets)
        .map(([mondayKey, bucket]) => ({
          weekLabel: mondayKey.slice(5).replace('-', '/'), // "MM/DD"
          avgWpm: Math.round(bucket.sum / bucket.count),
          sessions: bucket.count,
        }))
        .sort((a, b) => (a.weekLabel > b.weekLabel ? 1 : -1))
        .slice(-6)
    }

    // Calcular Frequência
    if (attendances && attendances.length > 0) {
      result.totalAttendanceRecords = attendances.length
      let present = 0
      let absent = 0
      let late = 0

      for (const att of attendances) {
        if (att.status === 'present') present++
        else if (att.status === 'absent') absent++
        else if (att.status === 'late') late++
      }

      result.presentCount = present
      result.absentCount = absent
      result.lateCount = late

      // Presença considera presentes + atrasados como comparecimento, ou somente presentes
      result.attendanceRate = Math.round(((present + late * 0.5) / attendances.length) * 100)
    }

    // Aulas concluídas e Cursos matriculados (Frente 4)
    result.completedLessonsCount = progressList ? progressList.length : 0
    if (enrollments && enrollments.length > 0) {
      result.coursesEnrolledCount = enrollments.length
    }

    // Missões concluídas (Frente 4): usa student_goals com completed
    result.completedMissionsCount = sGoals
      ? sGoals.filter((sg: any) => sg.completed || sg.status === 'concluida').length
      : 0

    // Metas da jornada
    const allGoals: StudentGoalSummary[] = []
    for (const g of mGoals) {
      allGoals.push({
        id: g.id,
        title: g.title,
        status: g.completed ? 'concluida' : 'em_andamento',
        category: g.category,
        evidence_status: g.evidence_status,
        evidence_text: g.evidence_text,
        evidence_url: g.evidence_url,
      })
    }
    for (const sg of sGoals) {
      allGoals.push({
        id: sg.id,
        title: sg.description || sg.title || 'Meta de estudos',
        status: sg.status || 'planejada',
        category: sg.type,
        evidence_text: sg.evidence_text,
        evidence_url: sg.evidence_url,
      })
    }
    result.totalGoals = allGoals.length
    result.completedGoals = allGoals.filter(
      (g) => g.status === 'concluida' || g.status === 'validada',
    ).length
    result.goals = allGoals

    // Simulados
    if (quizzes && quizzes.length > 0) {
      result.quizAttemptsCount = quizzes.length
      let sum = 0
      let maxScore = -1
      let totalQuestions = 0
      let totalCorrect = 0
      let totalDuration = 0
      let durationCount = 0

      const byQuizMap: Record<string, { title: string; best: number; attempts: number }> = {}
      const mappedAttempts: typeof result.quizRecentAttempts = []

      for (const q of quizzes) {
        const perc = Number(q.percentage ?? q.score ?? 0)
        sum += perc
        if (perc > maxScore) maxScore = perc

        const qTitle = q.expand?.quiz?.title || q.quiz_title || 'Simulado Geral'
        const qId = q.quiz || qTitle

        if (!byQuizMap[qId]) {
          byQuizMap[qId] = { title: qTitle, best: perc, attempts: 0 }
        }
        byQuizMap[qId].attempts++
        if (perc > byQuizMap[qId].best) {
          byQuizMap[qId].best = perc
        }

        const tQuestions = Number(q.total_questions || 0)
        const tScore = Number(q.score || 0)
        if (tQuestions > 0) {
          totalQuestions += tQuestions
          totalCorrect += tScore
        }

        if (q.duration_seconds || q.time_taken) {
          totalDuration += Number(q.duration_seconds || q.time_taken)
          durationCount++
        }

        mappedAttempts.push({
          id: q.id,
          date: (q.created || '').slice(0, 10),
          title: qTitle,
          score: tScore,
          percentage: perc,
        })
      }

      result.quizAverageScore = Math.round(sum / quizzes.length)
      result.quizBestScore = maxScore >= 0 ? maxScore : null
      result.quizRecentAttempts = mappedAttempts.slice(0, 10)
      result.quizBestByType = Object.values(byQuizMap).map((b) => ({
        quizTitle: b.title,
        bestScore: b.best,
        attempts: b.attempts,
      }))

      if (totalQuestions > 0) {
        result.quizAccuracyRate = Math.round((totalCorrect / totalQuestions) * 100)
      } else {
        result.quizAccuracyRate = result.quizAverageScore
      }

      if (durationCount > 0) {
        result.quizAvgDurationSeconds = Math.round(totalDuration / durationCount)
      }

      // Tendência recente de notas (últimas 3 tentativas vs média geral)
      const recent3 = mappedAttempts.slice(0, 3)
      if (recent3.length > 0 && result.quizAverageScore !== null) {
        const recentAvg = Math.round(
          recent3.reduce((acc, curr) => acc + curr.percentage, 0) / recent3.length,
        )
        const delta = recentAvg - result.quizAverageScore
        result.quizRecentTrendDelta = delta
        result.quizRecentTrendDirection = delta > 2 ? 'up' : delta < -2 ? 'down' : 'flat'
      }
    }

    // Badges
    if (userBadges && userBadges.length > 0) {
      result.earnedBadgesCount = userBadges.length
      result.badges = userBadges.map((ub: any) => {
        const b = ub.expand?.badge
        return {
          id: ub.id,
          name: b?.nome || b?.label || 'Badge Conquistado',
          icon: b?.icon || '🏆',
          color: b?.color || '#8b5cf6',
          earned_at: ub.earned_at || ub.created,
        }
      })
    }

    // NPS
    if (npsRes && npsRes.items && npsRes.items.length > 0) {
      const last = npsRes.items[0]
      result.lastNpsScore = Number(last.score)
      result.lastNpsDate = last.created ? last.created.slice(0, 10) : null
    }

    // Buscar Aulas da Semana das turmas do aluno
    const classIds = Array.from(
      new Set(
        enrollments
          .map((e: any) => e.class)
          .filter((cId: any) => typeof cId === 'string' && cId.length > 0),
      ),
    ) as string[]

    if (classIds.length > 0) {
      // Buscar turmas para pegar o nome
      const classesMap: Record<string, string> = {}
      for (const cId of classIds) {
        try {
          const cRec = await pb.collection('course_classes').getOne(cId)
          classesMap[cId] = cRec.name || 'Turma'
        } catch {
          /* intentionally ignored */
        }
      }

      // Buscar class_lessons dessas turmas
      // Calcular intervalo da semana atual (segunda a domingo)
      const nowD = new Date()
      const currentDay = nowD.getDay() // 0 = domingo
      const diffToMonday = (currentDay + 6) % 7
      const monday = new Date(nowD)
      monday.setDate(nowD.getDate() - diffToMonday)
      monday.setHours(0, 0, 0, 0)

      const sunday = new Date(monday)
      sunday.setDate(monday.getDate() + 6)
      sunday.setHours(23, 59, 59, 999)

      const mondayIso = monday.toISOString()
      const sundayIso = sunday.toISOString()

      let allClassLessons: any[] = []
      for (const cId of classIds.slice(0, 5)) {
        try {
          const lList = await pb.collection('class_lessons').getFullList({
            filter: `class = "${cId}"`,
            sort: 'scheduled_date,order',
          })
          allClassLessons = allClassLessons.concat(lList)
        } catch {
          /* intentionally ignored */
        }
      }

      result.totalLessonsCount = allClassLessons.length

      // Filtrar aulas próximas / da semana (ou as 5 mais recentes/próximas se não houver exata na semana)
      const thisWeekList = allClassLessons.filter((l) => {
        const dStr = l.scheduled_date || l.created
        if (!dStr) return false
        return dStr >= mondayIso && dStr <= sundayIso
      })

      const displayList = thisWeekList.length > 0 ? thisWeekList : allClassLessons.slice(0, 6)

      result.weekLessons = displayList.map((lesson) => {
        const lDate = (lesson.scheduled_date || lesson.created || '').slice(0, 10)

        // Verificar status em attendance_records para esta aula/data
        const matchAtt = attendances.find((a: any) => {
          const aDate = (a.date || '').slice(0, 10)
          return a.class === lesson.class && aDate === lDate
        })

        let attStatus: 'present' | 'absent' | 'late' | 'pendente' = 'pendente'
        if (matchAtt) {
          attStatus = matchAtt.status
        } else if (lesson.status === 'concluida') {
          attStatus = 'absent' // aula já concluída sem registro
        }

        return {
          id: lesson.id,
          title: lesson.title || 'Aula Regular',
          className: classesMap[lesson.class] || 'Turma',
          classId: lesson.class,
          date: lDate,
          status: lesson.status || 'agendada',
          attendanceStatus: attStatus,
          recordingUrl: lesson.recording_url || undefined,
        }
      })
    }
  } catch (err) {
    console.warn('[studentPerformanceService] Erro ao carregar dados:', err)
  }

  return result
}
