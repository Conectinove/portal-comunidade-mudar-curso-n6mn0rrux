import { ClientResponseError, type ListResult, type RecordModel } from 'pocketbase'

import pb from '@/lib/pocketbase/client'
import type {
  AchievementRecord,
  BadgeRecord,
  ChatMessageRecord,
  ClassroomLessonRecord,
  CommentRecord,
  EventRecord,
  GroupRecord,
  ImportantDateRecord,
  LessonProgressRecord,
  MissionRecord,
  MoodRecord,
  MoodValue,
  NotificationRecord,
  PostRecord,
  RedemptionRecord,
  RewardRecord,
  MonthlyGoalRecord,
  CertificateRecord,
  QuizRecord,
  QuizQuestionRecord,
  QuizAttemptRecord,
  QuizSubmissionResult,
  QuizTrack,
  QuizAdminStats,
  QuizWeeklyRankingItem,
  UserRecord,
  UserSettingsRecord,
} from '@/types/community'

const apiBase = (import.meta.env.VITE_POCKETBASE_URL || '').replace(/\/$/, '')

export class CommunityApiError extends Error {
  fields: Record<string, string>

  constructor(message: string, fields: Record<string, string> = {}) {
    super(message)
    this.name = 'CommunityApiError'
    this.fields = fields
  }
}

async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: pb.authStore.token,
    },
    body: JSON.stringify(body),
  })
  const payload = (await response.json().catch(() => ({}))) as {
    message?: string
    error?: string
    data?: Record<string, { message?: string }>
  }
  if (!response.ok) {
    const fields: Record<string, string> = {}
    for (const [field, detail] of Object.entries(payload.data || {})) {
      if (detail?.message) fields[field] = detail.message
    }
    throw new CommunityApiError(
      payload.error || payload.message || 'Não foi possível concluir a ação.',
      fields,
    )
  }
  return payload as T
}

export function backendUrl(path: string) {
  return `${apiBase}${path}`
}

export function fileUrl(record: RecordModel, filename?: string) {
  return filename ? pb.files.getURL(record, filename) : ''
}

export async function listUsers(sort = '-xp_month'): Promise<UserRecord[]> {
  return pb.collection<UserRecord>('users').getFullList({ sort })
}

export async function updateUserRoleAndStatus(
  userId: string,
  data: { role?: 'admin' | 'member'; disabled?: boolean },
): Promise<UserRecord> {
  return pb.collection<UserRecord>('users').update(userId, data)
}

export async function listMembers(page = 1, search = ''): Promise<ListResult<UserRecord>> {
  const filter = search.trim()
    ? `name ~ "${search.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
    : ''
  return pb.collection<UserRecord>('users').getList(page, 12, { filter, sort: '-xp_total,name' })
}

export async function listMissions(): Promise<MissionRecord[]> {
  return pb.collection<MissionRecord>('missions').getFullList({ sort: 'created' })
}

export async function claimMission(missionId: string) {
  return apiPost<{ done: boolean; progress: number; xp_reward: number }>(
    '/backend/v1/missions/claim',
    { mission_id: missionId },
  )
}

export async function listEvents(): Promise<EventRecord[]> {
  return pb.collection<EventRecord>('events').getFullList({ sort: 'date' })
}

export async function toggleAttendance(eventId: string) {
  return apiPost<{ attending: boolean; attendees: string[] }>('/backend/v1/events/attendance', {
    event_id: eventId,
  })
}

export async function listGroups(): Promise<GroupRecord[]> {
  return pb.collection<GroupRecord>('groups').getFullList({ sort: '-created' })
}

export async function createGroup(name: string, description: string): Promise<GroupRecord> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new CommunityApiError('Faça login para criar um grupo.')
  return pb.collection<GroupRecord>('groups').create({
    name,
    description,
    owner: userId,
    members: [userId],
  })
}

export async function toggleGroupMembership(groupId: string) {
  return apiPost<{ joined: boolean; members: string[] }>('/backend/v1/groups/membership', {
    group_id: groupId,
  })
}

export async function listRewards(includeInactive = false): Promise<RewardRecord[]> {
  const filter = includeInactive ? '' : 'active = true'
  return pb.collection<RewardRecord>('rewards').getFullList({ filter, sort: 'xp_cost' })
}

export async function createReward(data: {
  name: string
  description: string
  xp_cost: number
  icon: string
  stock: number
  active: boolean
}): Promise<RewardRecord> {
  return pb.collection<RewardRecord>('rewards').create(data)
}

export async function updateReward(id: string, data: Partial<RewardRecord>): Promise<RewardRecord> {
  return pb.collection<RewardRecord>('rewards').update(id, data)
}

export async function deleteReward(id: string): Promise<boolean> {
  return pb.collection<RewardRecord>('rewards').delete(id)
}

export async function redeemReward(rewardId: string) {
  return apiPost<{ redemption_id: string; xp_total: number; reward: string }>(
    '/backend/v1/rewards/redeem',
    { reward_id: rewardId },
  )
}

export async function listRedemptions(): Promise<RedemptionRecord[]> {
  return pb.collection<RedemptionRecord>('redemptions').getFullList({
    sort: '-created',
    expand: 'reward,user',
  })
}

export async function updateRedemptionStatus(
  id: string,
  status: 'pendente' | 'concluido',
): Promise<RedemptionRecord> {
  return pb.collection<RedemptionRecord>('redemptions').update(id, { status })
}

export async function listImportantDates(): Promise<ImportantDateRecord[]> {
  return pb.collection<ImportantDateRecord>('important_dates').getFullList({ sort: 'date' })
}

export async function listAchievements(): Promise<AchievementRecord[]> {
  return pb.collection<AchievementRecord>('achievements').getFullList({ sort: 'created' })
}

export async function listBadges(userId?: string): Promise<BadgeRecord[]> {
  const filter = userId ? `user = "${userId}"` : ''
  return pb.collection<BadgeRecord>('badges').getFullList({ filter, sort: 'created' })
}

export async function listMoods(): Promise<MoodRecord[]> {
  return pb.collection<MoodRecord>('moods').getFullList({ sort: 'date' })
}

export function localDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export async function saveMood(
  mood: MoodValue,
  note: string,
  dateKey = localDateKey(),
): Promise<MoodRecord> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new CommunityApiError('Faça login para registrar seu humor.')
  const filter = `user = "${userId}" && date >= "${dateKey} 00:00:00.000Z" && date <= "${dateKey} 23:59:59.999Z"`
  try {
    const existing = await pb.collection<MoodRecord>('moods').getFirstListItem(filter)
    return pb.collection<MoodRecord>('moods').update(existing.id, { mood, note })
  } catch (error) {
    if (!(error instanceof ClientResponseError) || error.status !== 404) throw error
    return pb.collection<MoodRecord>('moods').create({
      user: userId,
      mood,
      note,
      date: `${dateKey} 12:00:00.000Z`,
    })
  }
}

async function enrichPosts(posts: PostRecord[]): Promise<PostRecord[]> {
  const userId = pb.authStore.record?.id
  return Promise.all(
    posts.map(async (post) => {
      const [comments, likes] = await Promise.all([
        pb.collection<CommentRecord>('comments').getList(1, 1, { filter: `post = "${post.id}"` }),
        userId
          ? pb
              .collection('post_likes')
              .getList(1, 1, { filter: `post = "${post.id}" && user = "${userId}"` })
          : Promise.resolve({ totalItems: 0 }),
      ])
      return { ...post, comments_count: comments.totalItems, liked: likes.totalItems > 0 }
    }),
  )
}

export async function listPosts(
  page = 1,
  perPage = 10,
  filter = "status = 'publicado'",
): Promise<ListResult<PostRecord>> {
  const result = await pb.collection<PostRecord>('posts').getList(page, perPage, {
    filter,
    sort: '-created',
    expand: 'author',
  })
  return { ...result, items: await enrichPosts(result.items) }
}

export async function listPendingPosts(): Promise<PostRecord[]> {
  const items = await pb.collection<PostRecord>('posts').getFullList({
    filter: "status = 'pendente'",
    sort: '-created',
    expand: 'author',
  })
  return enrichPosts(items)
}

export async function moderatePost(
  postId: string,
  status: 'publicado' | 'reprovado',
): Promise<PostRecord> {
  return pb.collection<PostRecord>('posts').update(postId, { status })
}

export async function listMemberPosts(userId: string): Promise<PostRecord[]> {
  return pb.collection<PostRecord>('posts').getFullList({
    filter: `author = "${userId}"`,
    sort: '-created',
    expand: 'author',
    requestKey: null,
  })
}

export async function createPost(
  content: string,
  image?: File,
  requireApproval?: boolean,
  extra?: {
    post_type?: 'regular' | 'certificate'
    certificate?: string
    certificate_code?: string
    certificate_track?: string
  },
): Promise<PostRecord> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new CommunityApiError('Faça login para publicar.')
  const data = new FormData()
  data.append('author', userId)
  data.append('content', content)
  data.append('likes_count', '0')
  if (requireApproval !== undefined) {
    data.append('status', requireApproval ? 'pendente' : 'publicado')
  }
  if (extra?.post_type) data.append('post_type', extra.post_type)
  if (extra?.certificate) data.append('certificate', extra.certificate)
  if (extra?.certificate_code) data.append('certificate_code', extra.certificate_code)
  if (extra?.certificate_track) data.append('certificate_track', extra.certificate_track)
  if (image) data.append('image', image)
  return pb.collection<PostRecord>('posts').create(data, { expand: 'author,certificate' })
}

export async function togglePostLike(postId: string, liked: boolean): Promise<boolean> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new CommunityApiError('Faça login para curtir.')
  if (liked) {
    const existing = await pb
      .collection('post_likes')
      .getFirstListItem(`post = "${postId}" && user = "${userId}"`)
    await pb.collection('post_likes').delete(existing.id)
    return false
  }
  await pb.collection('post_likes').create({ post: postId, user: userId })
  return true
}

export async function listComments(postId: string): Promise<CommentRecord[]> {
  return pb.collection<CommentRecord>('comments').getFullList({
    filter: `post = "${postId}"`,
    sort: 'created',
    expand: 'author',
  })
}

export async function addComment(postId: string, content: string): Promise<CommentRecord> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new CommunityApiError('Faça login para comentar.')
  return pb
    .collection<CommentRecord>('comments')
    .create({ post: postId, author: userId, content }, { expand: 'author' })
}

export async function listNotifications(): Promise<NotificationRecord[]> {
  return pb
    .collection<NotificationRecord>('notifications')
    .getList(1, 8, { sort: '-created' })
    .then((r) => r.items)
}

export async function markNotificationRead(id: string) {
  return pb.collection<NotificationRecord>('notifications').update(id, { read: true })
}

export async function listChatMessages(): Promise<ChatMessageRecord[]> {
  return pb.collection<ChatMessageRecord>('chat_messages').getFullList({ sort: 'created' })
}

export async function saveAssistantMessage(content: string): Promise<ChatMessageRecord> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new CommunityApiError('Faça login para conversar.')
  return pb
    .collection<ChatMessageRecord>('chat_messages')
    .create({ user: userId, role: 'assistant', content })
}

export async function listClassroomLessons(
  includeUnpublished = false,
): Promise<ClassroomLessonRecord[]> {
  return pb.collection<ClassroomLessonRecord>('classroom_lessons').getFullList({
    filter: includeUnpublished ? '' : 'published = true',
    sort: 'track,order,created',
  })
}

export async function createClassroomLesson(formData: FormData): Promise<ClassroomLessonRecord> {
  return pb.collection<ClassroomLessonRecord>('classroom_lessons').create(formData)
}

export async function updateClassroomLesson(
  id: string,
  formData: FormData | Partial<ClassroomLessonRecord>,
): Promise<ClassroomLessonRecord> {
  return pb.collection<ClassroomLessonRecord>('classroom_lessons').update(id, formData)
}

export async function deleteClassroomLesson(id: string): Promise<boolean> {
  return pb.collection<ClassroomLessonRecord>('classroom_lessons').delete(id)
}

export async function listUserLessonProgress(): Promise<LessonProgressRecord[]> {
  const userId = pb.authStore.record?.id
  if (!userId) return []
  return pb.collection<LessonProgressRecord>('lesson_progress').getFullList({
    filter: `user = "${userId}"`,
    sort: '-updated',
  })
}

export async function updateLessonProgress(
  lessonId: string,
  status: 'nao_iniciada' | 'em_andamento' | 'concluida',
) {
  return apiPost<{
    progress_id: string
    lesson_id: string
    status: 'nao_iniciada' | 'em_andamento' | 'concluida'
    xp_added: number
    completed: boolean
  }>('/backend/v1/classroom/progress', {
    lesson_id: lessonId,
    status,
  })
}

export async function getAppSetting(key: string): Promise<boolean> {
  try {
    const record = await pb.collection('app_settings').getFirstListItem(`key = "${key}"`)
    return Boolean(record.value_bool)
  } catch {
    return false
  }
}

export async function setAppSetting(key: string, value: boolean): Promise<void> {
  try {
    const record = await pb.collection('app_settings').getFirstListItem(`key = "${key}"`)
    await pb.collection('app_settings').update(record.id, { value_bool: value })
  } catch {
    await pb.collection('app_settings').create({ key, value_bool: value })
  }
}

export async function listCertificates(): Promise<CertificateRecord[]> {
  const userId = pb.authStore.record?.id
  if (!userId) return []
  return pb.collection<CertificateRecord>('certificates').getFullList({
    filter: `user = "${userId}"`,
    sort: '-issued_at',
  })
}

export async function getCertificateByCode(code: string): Promise<CertificateRecord | null> {
  const sanitized = code.trim().replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  try {
    return await pb
      .collection<CertificateRecord>('certificates')
      .getFirstListItem(`code = "${sanitized}"`)
  } catch (err) {
    if (err instanceof ClientResponseError && err.status === 404) return null
    return null
  }
}

export async function createCertificate(data: {
  track: string
  user_name: string
  duration_hours: number
  issued_at: string
  code: string
  lessons_count: number
}) {
  const userId = pb.authStore.record?.id
  if (!userId) throw new CommunityApiError('Faça login para emitir certificado.')
  return pb.collection<CertificateRecord>('certificates').create({
    user: userId,
    ...data,
  })
}

export async function listWeeklyHighlights(): Promise<PostRecord[]> {
  // Posts publicados com mais curtidas nos últimos 7 dias (fallback para os mais curtidos de sempre se nenhum na semana)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  try {
    const weekly = await pb.collection<PostRecord>('posts').getList(1, 3, {
      filter: `status = 'publicado' && created >= '${sevenDaysAgo}' && likes_count > 0`,
      sort: '-likes_count,-created',
      expand: 'author',
    })
    if (weekly.items.length > 0) {
      return enrichPosts(weekly.items)
    }
  } catch {
    /* fallback */
  }

  // Se não houver posts com curtidas nos últimos 7 dias, trazer os posts mais curtidos publicados no geral
  try {
    const fallback = await pb.collection<PostRecord>('posts').getList(1, 3, {
      filter: "status = 'publicado' && likes_count > 0",
      sort: '-likes_count,-created',
      expand: 'author',
    })
    return enrichPosts(fallback.items)
  } catch {
    return []
  }
}

export async function listQuizzes(includeUnpublished = false): Promise<QuizRecord[]> {
  return pb.collection<QuizRecord>('quizzes').getFullList({
    filter: includeUnpublished ? '' : 'published = true',
    sort: 'track,created',
  })
}

export async function createQuiz(data: {
  title: string
  description?: string
  track: QuizTrack
  difficulty?: QuizRecord['difficulty']
  duration_minutes?: number
  xp_per_question?: number
  bonus_perfect_xp?: number
  published: boolean
  is_weekly_challenge?: boolean
  challenge_starts_at?: string
  challenge_ends_at?: string
  challenge_bonus_xp?: number
}): Promise<QuizRecord> {
  return pb.collection<QuizRecord>('quizzes').create(data)
}

export async function updateQuiz(
  id: string,
  data: Partial<{
    title: string
    description: string
    track: QuizTrack
    difficulty: QuizRecord['difficulty']
    duration_minutes: number
    xp_per_question: number
    bonus_perfect_xp: number
    published: boolean
    is_weekly_challenge: boolean
    challenge_starts_at?: string
    challenge_ends_at?: string
    challenge_bonus_xp?: number
  }>,
): Promise<QuizRecord> {
  return pb.collection<QuizRecord>('quizzes').update(id, data)
}
export async function deleteQuiz(id: string): Promise<boolean> {
  return pb.collection('quizzes').delete(id)
}

export async function listQuizQuestions(quizId: string): Promise<QuizQuestionRecord[]> {
  return pb.collection<QuizQuestionRecord>('quiz_questions').getFullList({
    filter: `quiz = "${quizId}"`,
    sort: 'order,created',
  })
}

export async function createQuizQuestion(data: {
  quiz: string
  statement: string
  options: { id: string; text: string }[]
  correct_option: string
  explanation?: string
  order: number
}): Promise<QuizQuestionRecord> {
  return pb.collection<QuizQuestionRecord>('quiz_questions').create(data)
}

export async function updateQuizQuestion(
  id: string,
  data: Partial<{
    statement: string
    options: { id: string; text: string }[]
    correct_option: string
    explanation: string
    order: number
  }>,
): Promise<QuizQuestionRecord> {
  return pb.collection<QuizQuestionRecord>('quiz_questions').update(id, data)
}

export async function deleteQuizQuestion(id: string): Promise<boolean> {
  return pb.collection('quiz_questions').delete(id)
}

export async function listUserQuizAttempts(): Promise<QuizAttemptRecord[]> {
  const userId = pb.authStore.record?.id
  if (!userId) return []
  return pb.collection<QuizAttemptRecord>('quiz_attempts').getFullList({
    filter: `user = "${userId}"`,
    sort: '-created',
    expand: 'quiz',
  })
}

export async function submitQuizAttempt(
  quizId: string,
  answers: Record<string, string>,
): Promise<QuizSubmissionResult> {
  return apiPost<QuizSubmissionResult>('/backend/v1/quizzes/submit', {
    quiz_id: quizId,
    answers,
  })
}

export async function getQuizAdminStats(): Promise<import('@/types/community').QuizAdminStats> {
  const [quizzes, allAttempts, allQuestions] = await Promise.all([
    pb.collection<QuizRecord>('quizzes').getFullList(),
    pb.collection<QuizAttemptRecord>('quiz_attempts').getFullList({ expand: 'quiz' }),
    pb.collection<QuizQuestionRecord>('quiz_questions').getFullList({ expand: 'quiz' }),
  ])

  const quizMap = new Map<string, QuizRecord>()
  for (const q of quizzes) {
    quizMap.set(q.id, q)
  }

  // Estatísticas por Trilha
  const allTracks: QuizTrack[] = [
    'Português',
    'Matemática',
    'Redação',
    'Informática',
    'Metodologia & Rotina',
    'Geral',
  ]

  const trackStatsMap = new Map<
    QuizTrack,
    { attempts: number; sumPercentage: number; totalQuizzes: number }
  >()

  for (const t of allTracks) {
    const trackQuizzes = quizzes.filter((q) => q.track === t).length
    trackStatsMap.set(t, { attempts: 0, sumPercentage: 0, totalQuizzes: trackQuizzes })
  }

  let totalAttempts = allAttempts.length
  let sumAllPercentage = 0

  for (const att of allAttempts) {
    const q = att.expand?.quiz || quizMap.get(att.quiz)
    const track = (q?.track || 'Geral') as QuizTrack
    sumAllPercentage += att.percentage || 0

    const stat = trackStatsMap.get(track)
    if (stat) {
      stat.attempts += 1
      stat.sumPercentage += att.percentage || 0
    }
  }

  const trackStats: import('@/types/community').QuizTrackStat[] = allTracks.map((t) => {
    const stat = trackStatsMap.get(t)!
    return {
      track: t,
      totalAttempts: stat.attempts,
      averageScorePercent: stat.attempts > 0 ? Math.round(stat.sumPercentage / stat.attempts) : 0,
      totalQuizzes: stat.totalQuizzes,
    }
  })

  // Questões mais erradas
  // questionId -> { answeredCount, wrongCount }
  const questionPerformance = new Map<string, { answered: number; wrong: number }>()

  for (const att of allAttempts) {
    const answers = att.answers || {}
    for (const [qId, chosenOption] of Object.entries(answers)) {
      if (!chosenOption) continue
      const existing = questionPerformance.get(qId) || { answered: 0, wrong: 0 }
      existing.answered += 1

      // Verificar se a questão correspondente tem gabarito
      const questionRecord = allQuestions.find((q) => q.id === qId)
      if (questionRecord) {
        const correct = (questionRecord.correct_option || '').trim().toLowerCase()
        const chosen = String(chosenOption).trim().toLowerCase()
        if (chosen !== correct) {
          existing.wrong += 1
        }
      }
      questionPerformance.set(qId, existing)
    }
  }

  const hardestQuestions: import('@/types/community').QuizHardestQuestion[] = []
  for (const q of allQuestions) {
    const perf = questionPerformance.get(q.id)
    if (!perf || perf.answered === 0) continue
    const errorRate = Math.round((perf.wrong / perf.answered) * 100)
    const quizInfo = quizMap.get(q.quiz)

    hardestQuestions.push({
      questionId: q.id,
      statement: q.statement,
      quizTitle: quizInfo?.title || 'Simulado',
      track: (quizInfo?.track || 'Geral') as QuizTrack,
      correctOption: q.correct_option,
      timesAnswered: perf.answered,
      timesWrong: perf.wrong,
      errorRate,
    })
  }

  // Ordenar decrescente pela taxa de erro e vezes respondida
  hardestQuestions.sort((a, b) => {
    if (b.errorRate !== a.errorRate) {
      return b.errorRate - a.errorRate
    }
    return b.timesAnswered - a.timesAnswered
  })

  return {
    totalAttempts,
    overallAveragePercent: totalAttempts > 0 ? Math.round(sumAllPercentage / totalAttempts) : 0,
    trackStats,
    hardestQuestions: hardestQuestions.slice(0, 10),
  }
}

export async function listWeeklyQuizRanking(): Promise<
  import('@/types/community').QuizWeeklyRankingItem[]
> {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  let attempts: QuizAttemptRecord[] = []
  try {
    attempts = await pb.collection<QuizAttemptRecord>('quiz_attempts').getFullList({
      filter: `created >= '${sevenDaysAgo}'`,
      sort: '-created',
      expand: 'user',
    })
  } catch {
    // Fallback sem filtro de data caso o banco não tenha tentativas recentes
    attempts = await pb.collection<QuizAttemptRecord>('quiz_attempts').getFullList({
      sort: '-created',
      expand: 'user',
    })
  }

  // Agrupar por usuário
  const userMap = new Map<
    string,
    {
      userId: string
      name: string
      avatar?: string
      role?: string
      level?: number
      totalCorrect: number
      totalQuestions: number
      totalAttempts: number
      totalXp: number
      lastAttemptAt: string
    }
  >()

  for (const att of attempts) {
    const u = att.expand?.user
    const userId = att.user || u?.id
    if (!userId) continue

    const existing = userMap.get(userId)
    if (!existing) {
      userMap.set(userId, {
        userId,
        name: u?.name || 'Membro da Comunidade',
        avatar: u?.avatar,
        role: u?.role,
        level: u?.level || 1,
        totalCorrect: att.score || 0,
        totalQuestions: att.total_questions || 0,
        totalAttempts: 1,
        totalXp: att.xp_earned || 0,
        lastAttemptAt: att.created,
      })
    } else {
      existing.totalCorrect += att.score || 0
      existing.totalQuestions += att.total_questions || 0
      existing.totalAttempts += 1
      existing.totalXp += att.xp_earned || 0
      if (new Date(att.created) > new Date(existing.lastAttemptAt)) {
        existing.lastAttemptAt = att.created
      }
    }
  }

  // Converter para array e calcular métricas
  const rankingList = Array.from(userMap.values()).map((item) => ({
    ...item,
    overallPercentage:
      item.totalQuestions > 0 ? Math.round((item.totalCorrect / item.totalQuestions) * 100) : 0,
  }))

  // Ordenar conforme requisito:
  // quem acertou mais questões na semana corrente; empate por maior percentual e depois tentativa mais recente
  rankingList.sort((a, b) => {
    if (b.totalCorrect !== a.totalCorrect) {
      return b.totalCorrect - a.totalCorrect
    }
    if (b.overallPercentage !== a.overallPercentage) {
      return b.overallPercentage - a.overallPercentage
    }
    return new Date(b.lastAttemptAt).getTime() - new Date(a.lastAttemptAt).getTime()
  })

  return rankingList
}

export async function getSettings(): Promise<UserSettingsRecord | null> {
  const userId = pb.authStore.record?.id
  if (!userId) return null
  try {
    return await pb
      .collection<UserSettingsRecord>('user_settings')
      .getFirstListItem(`user = "${userId}"`)
  } catch (error) {
    if (error instanceof ClientResponseError && error.status === 404) return null
    throw error
  }
}

export async function saveSettings(
  data: Partial<
    Pick<
      UserSettingsRecord,
      'notify_feed' | 'notify_events' | 'notify_weekly_report' | 'notify_event_broadcast' | 'accent'
    >
  >,
) {
  const userId = pb.authStore.record?.id
  if (!userId) throw new CommunityApiError('Faça login para salvar suas preferências.')
  const existing = await getSettings()
  if (existing) return pb.collection<UserSettingsRecord>('user_settings').update(existing.id, data)
  return pb.collection<UserSettingsRecord>('user_settings').create({ ...data, user: userId })
}

export async function listMonthlyGoals(month?: string): Promise<MonthlyGoalRecord[]> {
  const userId = pb.authStore.record?.id
  if (!userId) return []
  const currentMonth = month || new Date().toISOString().slice(0, 7)
  return pb.collection<MonthlyGoalRecord>('monthly_goals').getFullList({
    filter: `user = "${userId}" && month = "${currentMonth}"`,
    sort: 'week,created',
  })
}

export async function createMonthlyGoal(data: {
  title: string
  description?: string
  category: MonthlyGoalRecord['category']
  month: string
  week: number
  target: number
  current?: number
  unit: string
}): Promise<MonthlyGoalRecord> {
  const userId = pb.authStore.record?.id
  if (!userId) throw new CommunityApiError('Faça login para cadastrar metas.')
  return pb.collection<MonthlyGoalRecord>('monthly_goals').create({
    user: userId,
    title: data.title,
    description: data.description || '',
    category: data.category,
    month: data.month,
    week: data.week,
    target: data.target,
    current: data.current || 0,
    unit: data.unit || 'unidades',
    completed: (data.current || 0) >= data.target,
  })
}

export async function updateMonthlyGoal(
  id: string,
  data: Partial<{
    title: string
    description: string
    category: MonthlyGoalRecord['category']
    week: number
    target: number
    current: number
    unit: string
    completed: boolean
    completed_at: string | null
  }>,
): Promise<MonthlyGoalRecord> {
  return pb.collection<MonthlyGoalRecord>('monthly_goals').update(id, data)
}

export async function deleteMonthlyGoal(id: string): Promise<boolean> {
  return pb.collection('monthly_goals').delete(id)
}

export async function toggleMonthlyGoalCompleted(
  goal: MonthlyGoalRecord,
): Promise<MonthlyGoalRecord> {
  const userId = pb.authStore.record?.id
  const nextCompleted = !goal.completed
  const nextCurrent = nextCompleted
    ? Math.max(goal.current, goal.target)
    : Math.min(goal.current, goal.target - 1)
  const completedAt = nextCompleted ? new Date().toISOString() : null

  const updated = await pb.collection<MonthlyGoalRecord>('monthly_goals').update(goal.id, {
    completed: nextCompleted,
    current: Math.max(0, nextCurrent),
    completed_at: completedAt,
  })

  // Se concluiu a meta, criar notificação in-app celebrando a conquista
  if (nextCompleted && userId) {
    try {
      await pb.collection('notifications').create({
        user: userId,
        title: `🎯 Meta mensal concluída: ${goal.title}`,
        body: `Parabéns pela dedicação no Planner 360! Você concluiu o checkpoint da Semana ${goal.week}.`,
        read: false,
      })
    } catch {
      /* intentionally ignored */
    }
  }

  return updated
}

export async function dashboardStats() {
  const userId = pb.authStore.record?.id || ''
  const [ownPosts, comments, events, moods] = await Promise.all([
    pb.collection<PostRecord>('posts').getFullList({ filter: `author = "${userId}"` }),
    pb.collection<CommentRecord>('comments').getList(1, 1),
    listEvents(),
    listMoods(),
  ])
  return {
    posts: ownPosts.length,
    likes: ownPosts.reduce((sum, post) => sum + Number(post.likes_count || 0), 0),
    comments: comments.totalItems,
    events: events.filter((event) => (event.attendees || []).includes(userId)).length,
    activeDays: new Set(moods.map((mood) => mood.date.slice(0, 10))).size,
  }
}
