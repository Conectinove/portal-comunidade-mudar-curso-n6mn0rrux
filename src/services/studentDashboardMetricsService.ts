/**
 * Fontes de dados reais para o Dashboard do Aluno (/dashboard).
 * Agrega: digitação (typing_sessions, critério de confiabilidade
 * duration_seconds>=5 && correct_chars>0 — NUNCA o campo completed),
 * progresso nos cursos (lesson_progress.status='concluida' → classroom_lessons → cursos),
 * comunidade (posts/curtidas), medalhas (user_badges → badges), metas de digitação
 * ativas (user_typing_goals) e prazos do playbook (plano de ação 60 dias).
 * Toda função tem fallback seguro: fonte vazia/erro ⇒ zero/null, nunca mock.
 */
import pb from '@/lib/pocketbase/client'
import { getStudentPlaybook } from '@/services/studentPortal'

export interface StudentTypingGoalsSummary {
  activeGoals: number
  targetWpm: number
  weeklySessions: number
}

export interface StudentPlaybookDeadlines {
  total: number
  pending: number
  nextDueLabel: string | null
}

export interface StudentDashboardMetrics {
  streakDays: number
  xpTotal: number
  typing: { sessions: number; bestWpm: number; avgAccuracy: number }
  courses: { completedLessons: number; totalLessons: number; pct: number }
  community: { posts: number; likes: number }
  badges: { count: number; latestLabel: string | null }
  goals: StudentTypingGoalsSummary
  playbook: StudentPlaybookDeadlines
}

/** Dias consecutivos (incluindo/colando em hoje) com pelo menos 1 sessão confiável. */
function computeStreak(dates: string[]): number {
  const distinctDays = Array.from(
    new Set(dates.map((d) => (d || '').slice(0, 10)).filter((d) => d.length === 10)),
  ).sort()
  if (distinctDays.length === 0) return 0

  const iso = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
  const cursor = new Date()
  cursor.setDate(cursor.getDate() - (distinctDays.includes(iso(cursor)) ? 0 : 1))
  let streak = 0
  while (distinctDays.includes(iso(cursor))) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

/** Sessões confiáveis do aluno direto da coleção real typing_sessions. */
export async function fetchReliableTypingSessions(userId: string) {
  try {
    return await pb.collection('typing_sessions').getFullList<{
      wpm: number
      accuracy: number
      duration_seconds: number
      correct_chars: number
      created: string
    }>({
      filter: `user = "${userId}" && duration_seconds >= 5 && correct_chars > 0`,
      sort: '-created',
      fields: 'wpm,accuracy,duration_seconds,correct_chars,created',
      requestKey: null,
    })
  } catch {
    return []
  }
}

/** Metas de digitação ativas do aluno (coleção real user_typing_goals). */
export async function fetchTypingGoals(userId: string): Promise<StudentTypingGoalsSummary> {
  try {
    const goals = await pb
      .collection('user_typing_goals')
      .getFullList<{ active?: boolean; target_wpm?: number; weekly_sessions?: number }>({
        filter: `user = "${userId}"`,
        fields: 'active,target_wpm,weekly_sessions',
        requestKey: null,
      })
    const active = goals.filter((g) => g.active !== false)
    return {
      activeGoals: active.length,
      targetWpm: active.length > 0 ? Number(active[0].target_wpm || 0) : 0,
      weeklySessions: active.length > 0 ? Number(active[0].weekly_sessions || 0) : 0,
    }
  } catch {
    return { activeGoals: 0, targetWpm: 0, weeklySessions: 0 }
  }
}

/** Prazos do playbook: itens do plano de ação 60 dias não concluídos. */
export async function fetchPlaybookDeadlines(userId: string): Promise<StudentPlaybookDeadlines> {
  try {
    const playbook = await getStudentPlaybook(userId)
    const items = Array.isArray(playbook.plano_acao_60_dias) ? playbook.plano_acao_60_dias : []
    const pendingItems = items.filter((i) => !i.concluido)
    const withDays = pendingItems
      .map((i) => (i.dias || '').trim())
      .filter(Boolean)
      .sort()
    return {
      total: items.length,
      pending: pendingItems.length,
      nextDueLabel: withDays.length > 0 ? withDays[0] : null,
    }
  } catch {
    return { total: 0, pending: 0, nextDueLabel: null }
  }
}

/** Progresso nos cursos: lesson_progress.status='concluida' → classroom_lessons → courses. */
export async function fetchCourseProgress(userId: string) {
  try {
    const progress = await pb.collection('lesson_progress').getFullList<{ lesson: string }>({
      filter: `user = "${userId}" && status = "concluida"`,
      fields: 'lesson',
      requestKey: null,
    })
    const lessonIds = Array.from(new Set(progress.map((p) => p.lesson)))
    if (lessonIds.length === 0) {
      return { completedLessons: 0, totalLessons: 0, pct: 0 }
    }

    const lessons = await pb
      .collection('classroom_lessons')
      .getFullList<{ id: string; course_id?: string }>({
        filter: lessonIds.map((id) => `id = "${id}"`).join(' || '),
        fields: 'id,course_id',
        requestKey: null,
      })
    const courseIds = Array.from(
      new Set(lessons.map((l) => l.course_id).filter(Boolean) as string[]),
    )

    let totalLessons = 0
    for (const courseId of courseIds) {
      try {
        const courseLessons = await pb.collection('classroom_lessons').getFullList<{ id: string }>({
          filter: `course_id = "${courseId}"`,
          fields: 'id',
          requestKey: null,
        })
        totalLessons += courseLessons.length
      } catch {
        /* curso sem aulas contabilizáveis: ignora, mantém fallback */
      }
    }

    return {
      completedLessons: lessonIds.length,
      totalLessons,
      pct:
        totalLessons > 0 ? Math.min(100, Math.round((lessonIds.length / totalLessons) * 100)) : 0,
    }
  } catch {
    return { completedLessons: 0, totalLessons: 0, pct: 0 }
  }
}

/** Participação na comunidade: posts do próprio aluno e curtidas recebidas. */
export async function fetchCommunityStats(userId: string) {
  try {
    const posts = await pb.collection('posts').getFullList<{ likes_count?: number }>({
      filter: `author = "${userId}" && hidden != true`,
      fields: 'likes_count',
      requestKey: null,
    })
    const likes = posts.reduce((acc, p) => acc + Number(p.likes_count || 0), 0)
    return { posts: posts.length, likes }
  } catch {
    return { posts: 0, likes: 0 }
  }
}

/** Medalhas do aluno: user_badges (coleção real) → badges (label/nome). */
export async function fetchBadges(userId: string) {
  try {
    const userBadges = await pb
      .collection('user_badges')
      .getFullList<{ badge: string; earned_at?: string }>({
        filter: `user = "${userId}"`,
        fields: 'badge,earned_at',
        sort: '-earned_at',
        requestKey: null,
      })
    let latestLabel: string | null = null
    if (userBadges.length > 0 && userBadges[0]?.badge) {
      try {
        const badgeRec = await pb
          .collection('badges')
          .getOne<{ label?: string; nome?: string }>(userBadges[0].badge)
        latestLabel = badgeRec.label || badgeRec.nome || null
      } catch {
        latestLabel = null
      }
    }
    return { count: userBadges.length, latestLabel }
  } catch {
    return { count: 0, latestLabel: null }
  }
}

/** Métricas agregadas do próprio aluno (todas com fallback seguro). */
export async function getStudentDashboardMetrics(userId: string): Promise<StudentDashboardMetrics> {
  const [sessions, playbookDeadlines, goals, courses, community, badges, userRec] =
    await Promise.all([
      fetchReliableTypingSessions(userId),
      fetchPlaybookDeadlines(userId),
      fetchTypingGoals(userId),
      fetchCourseProgress(userId),
      fetchCommunityStats(userId),
      fetchBadges(userId),
      pb
        .collection('users')
        .getOne<{ streak?: number; xp_total?: number }>(userId)
        .catch(() => ({ streak: 0, xp_total: 0 })),
    ])

  const bestWpm = sessions.length > 0 ? Math.max(...sessions.map((s) => Number(s.wpm || 0))) : 0
  const avgAccuracy =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + Number(s.accuracy || 0), 0) / sessions.length)
      : 0
  const streakDays = computeStreak(sessions.map((s) => s.created))

  return {
    // Ofensiva/XP: prefere os campos oficiais do usuário (fonte da gamificação);
    // cai para o cálculo por sessões quando o campo do usuário está zerado.
    streakDays: Number(userRec.streak || 0) || streakDays,
    xpTotal: Number(userRec.xp_total || 0),
    typing: { sessions: sessions.length, bestWpm, avgAccuracy },
    courses,
    community,
    badges,
    goals,
    playbook: playbookDeadlines,
  }
}
