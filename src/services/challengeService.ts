/**
 * challengeService.ts
 * Gerenciamento centralizado de Desafios da Comunidade MudarCurso (Frente 1)
 *
 * - Coleções: `community_challenges` e `community_challenge_completions`
 * - Métricas reais integradas: streak, posts, comentários, aulas concluídas e simulados
 * - Recompensa atômica via awardXp (xpService) e notificação no sino (feedNotificationService)
 * - Cache de curta duração (30-45s) com invalidação automática
 */

import pb from '@/lib/pocketbase/client'
import { fetchWithCache, invalidateCache } from '@/lib/queryCache'
import { awardXp } from '@/services/xpService'
import { notifyAchievementUnlocked } from '@/services/feedNotificationService'
import { fetchUserEvaluationMetrics } from '@/services/badgeService'

export type ChallengeType = 'streak' | 'posts' | 'comments' | 'lessons_watched' | 'quiz_score'

export interface CommunityChallenge {
  id: string
  title: string
  description: string
  type: ChallengeType
  goal_value: number
  xp_reward: number
  badge_id?: string
  starts_at?: string
  ends_at?: string
  is_active: boolean
  created?: string
  updated?: string
}

export interface CommunityChallengeCompletion {
  id: string
  challenge: string
  user: string
  completed_at?: string
  created?: string
  updated?: string
}

export interface CommunityChallengeWithProgress extends CommunityChallenge {
  current_progress: number
  progress_pct: number
  is_completed: boolean
  completed_at?: string
  unit_label: string
  time_remaining_label?: string
}

export interface ChallengeParticipantSummary {
  userId: string
  userName: string
  userEmail: string
  userAvatar?: string
  currentProgress: number
  goalValue: number
  progressPct: number
  isCompleted: boolean
  completedAt?: string
}

export const CHALLENGE_TYPE_METADATA: Record<
  ChallengeType,
  { label: string; icon: string; unit: string; color: string }
> = {
  streak: {
    label: 'Ofensiva Diária',
    icon: '🔥',
    unit: 'dias seguidos',
    color: 'from-orange-500 to-amber-500',
  },
  posts: {
    label: 'Publicações no Feed',
    icon: '✍️',
    unit: 'posts publicados',
    color: 'from-violet-500 to-purple-600',
  },
  comments: {
    label: 'Interações e Respostas',
    icon: '💬',
    unit: 'comentários enviados',
    color: 'from-blue-500 to-indigo-600',
  },
  lessons_watched: {
    label: 'Aulas Concluídas',
    icon: '🎓',
    unit: 'aulas assistidas',
    color: 'from-emerald-500 to-teal-600',
  },
  quiz_score: {
    label: 'Simulados e Quizzes',
    icon: '🎯',
    unit: 'questões / simulados',
    color: 'from-pink-500 to-rose-600',
  },
}

function computeTimeRemaining(endsAt?: string): string {
  if (!endsAt) return 'Sem prazo limite'
  const end = new Date(endsAt).getTime()
  const now = Date.now()
  const diffMs = end - now
  if (diffMs <= 0) return 'Expirado'
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  if (diffHours < 24) return `${diffHours}h restantes`
  const diffDays = Math.floor(diffHours / 24)
  return `${diffDays} dia${diffDays > 1 ? 's' : ''} restante${diffDays > 1 ? 's' : ''}`
}

/**
 * Retorna as métricas atuais do aluno para avaliação de desafios
 */
export async function getStudentChallengeMetrics(userId: string) {
  // 1. Métricas do badgeService (posts, comments, streak, lessons, quizzes)
  const baseMetrics = await fetchUserEvaluationMetrics(userId)

  // 2. Complemento de aulas via engagement_events caso exista histórico
  let lessonWatchEvents = 0
  try {
    const ee = await pb.collection('engagement_events').getList(1, 1, {
      filter: `user = "${userId}" && event_type = "lesson_completed"`,
      requestKey: null,
    })
    lessonWatchEvents = ee.totalItems
  } catch {
    /* intentionally ignored */
  }

  const finalLessons = Math.max(baseMetrics.lessons_completed || 0, lessonWatchEvents)

  return {
    streak: baseMetrics.streak_days || 0,
    posts: baseMetrics.posts_count || 0,
    comments: baseMetrics.comments_count || 0,
    lessons_watched: finalLessons,
    quiz_score: baseMetrics.quiz_attempts || 0,
  }
}

/**
 * Conclui um desafio para o aluno com concessão de XP e notificação
 */
export async function completeChallengeForUser(params: {
  challengeId: string
  challengeTitle: string
  xpReward: number
  userId: string
}): Promise<boolean> {
  const { challengeId, challengeTitle, xpReward, userId } = params
  if (!challengeId || !userId) return false

  try {
    // Checa duplicação
    const existing = await pb
      .collection('community_challenge_completions')
      .getFirstListItem(`challenge = "${challengeId}" && user = "${userId}"`, {
        requestKey: null,
      })
      .catch(() => null)

    if (existing) {
      return true
    }

    // 1. Registra conclusão
    await pb.collection('community_challenge_completions').create(
      {
        challenge: challengeId,
        user: userId,
        completed_at: new Date().toISOString(),
      },
      { requestKey: null },
    )

    // 2. Concede XP via xpService
    if (xpReward > 0) {
      await awardXp({
        userId,
        amount: xpReward,
        actionType: 'challenge_reward',
        description: `Desafio Concluído: ${challengeTitle} (+${xpReward} XP)`,
        referenceId: challengeId,
      })
    }

    // 3. Dispara notificação no sino via feedNotificationService
    await notifyAchievementUnlocked({
      userId,
      achievementTitle: challengeTitle,
      xpReward,
      icon: '🎯',
    })

    invalidateCache('challenges')
    return true
  } catch (err) {
    console.warn('[challengeService] Erro ao registrar conclusão de desafio:', err)
    return false
  }
}

/**
 * Lista desafios ativos com cálculo de progresso real do aluno
 */
export async function listActiveCommunityChallenges(
  userId?: string,
): Promise<CommunityChallengeWithProgress[]> {
  const targetUid = userId || pb.authStore.record?.id

  return fetchWithCache(
    `challenges:active:${targetUid || 'anon'}`,
    async () => {
      // 1. Busca desafios ativos
      const challenges = await pb
        .collection<CommunityChallenge>('community_challenges')
        .getFullList({
          filter: 'is_active = true',
          sort: '-created',
          requestKey: null,
        })

      if (challenges.length === 0) return []

      // 2. Se logado, busca conclusões e métricas atuais
      let completions: CommunityChallengeCompletion[] = []
      let metrics = { streak: 0, posts: 0, comments: 0, lessons_watched: 0, quiz_score: 0 }

      if (targetUid) {
        const [compRes, metRes] = await Promise.allSettled([
          pb
            .collection<CommunityChallengeCompletion>('community_challenge_completions')
            .getFullList({
              filter: `user = "${targetUid}"`,
              requestKey: null,
            }),
          getStudentChallengeMetrics(targetUid),
        ])

        if (compRes.status === 'fulfilled') {
          completions = compRes.value
        }
        if (metRes.status === 'fulfilled') {
          metrics = metRes.value
        }
      }

      const completedMap = new Map<string, CommunityChallengeCompletion>()
      completions.forEach((c) => completedMap.set(c.challenge, c))

      const results: CommunityChallengeWithProgress[] = []

      for (const ch of challenges) {
        const meta = CHALLENGE_TYPE_METADATA[ch.type] || {
          label: 'Desafio',
          icon: '🏆',
          unit: 'pontos',
          color: 'from-violet-500 to-pink-500',
        }

        let currentVal = 0
        switch (ch.type) {
          case 'streak':
            currentVal = metrics.streak
            break
          case 'posts':
            currentVal = metrics.posts
            break
          case 'comments':
            currentVal = metrics.comments
            break
          case 'lessons_watched':
            currentVal = metrics.lessons_watched
            break
          case 'quiz_score':
            currentVal = metrics.quiz_score
            break
          default:
            currentVal = 0
        }

        const comp = completedMap.get(ch.id)
        let isCompleted = Boolean(comp)
        let completedAt = comp?.completed_at

        // Se atingiu a meta e ainda não estava registrado como concluído, completa automaticamente
        if (!isCompleted && targetUid && currentVal >= ch.goal_value) {
          void completeChallengeForUser({
            challengeId: ch.id,
            challengeTitle: ch.title,
            xpReward: ch.xp_reward,
            userId: targetUid,
          })
          isCompleted = true
          completedAt = new Date().toISOString()
        }

        const goal = Math.max(1, ch.goal_value)
        const progressPct = Math.min(100, Math.round((currentVal / goal) * 100))

        results.push({
          ...ch,
          current_progress: currentVal,
          progress_pct: progressPct,
          is_completed: isCompleted,
          completed_at: completedAt,
          unit_label: meta.unit,
          time_remaining_label: computeTimeRemaining(ch.ends_at),
        })
      }

      return results
    },
    { ttlMs: 30 * 1000 },
  )
}

/* ========================================================================= */
/* MÉTODOS PARA ADMIN MASTER                                                 */
/* ========================================================================= */

/**
 * Lista todos os desafios cadastrados para o Painel Admin Master
 */
export async function listAllCommunityChallengesAdmin(): Promise<CommunityChallenge[]> {
  return fetchWithCache(
    'challenges:admin:all',
    async () => {
      return await pb.collection<CommunityChallenge>('community_challenges').getFullList({
        sort: '-created',
        requestKey: null,
      })
    },
    { ttlMs: 20 * 1000 },
  )
}

/**
 * Cria novo desafio (Admin Master)
 */
export async function createCommunityChallenge(
  data: Partial<CommunityChallenge>,
): Promise<CommunityChallenge> {
  const record = await pb.collection<CommunityChallenge>('community_challenges').create({
    title: data.title,
    description: data.description || '',
    type: data.type || 'posts',
    goal_value: Number(data.goal_value || 1),
    xp_reward: Number(data.xp_reward || 50),
    badge_id: data.badge_id || undefined,
    starts_at: data.starts_at || new Date().toISOString(),
    ends_at: data.ends_at || undefined,
    is_active: data.is_active !== false,
  })
  invalidateCache('challenges')
  return record
}

/**
 * Atualiza desafio existente (Admin Master)
 */
export async function updateCommunityChallenge(
  id: string,
  data: Partial<CommunityChallenge>,
): Promise<CommunityChallenge> {
  const record = await pb.collection<CommunityChallenge>('community_challenges').update(id, data)
  invalidateCache('challenges')
  return record
}

/**
 * Alterna status ativo/inativo do desafio
 */
export async function toggleCommunityChallengeActive(
  id: string,
  isActive: boolean,
): Promise<CommunityChallenge> {
  const record = await pb.collection<CommunityChallenge>('community_challenges').update(id, {
    is_active: isActive,
  })
  invalidateCache('challenges')
  return record
}

/**
 * Exclui desafio (Admin Master)
 */
export async function deleteCommunityChallenge(id: string): Promise<boolean> {
  const res = await pb.collection('community_challenges').delete(id)
  invalidateCache('challenges')
  return res
}

/**
 * Lista participantes de um desafio específico com progresso individual
 */
export async function listCommunityChallengeParticipants(
  challengeId: string,
): Promise<ChallengeParticipantSummary[]> {
  try {
    const challenge = await pb
      .collection<CommunityChallenge>('community_challenges')
      .getOne(challengeId)
    const completions = await pb
      .collection<CommunityChallengeCompletion>('community_challenge_completions')
      .getFullList({
        filter: `challenge = "${challengeId}"`,
        expand: 'user',
        requestKey: null,
      })

    const completedUsersMap = new Map<string, CommunityChallengeCompletion>()
    completions.forEach((c) => completedUsersMap.set(c.user, c))

    // Busca usuários alunos ativos na plataforma
    const users = await pb.collection('users').getList(1, 100, {
      filter: 'disabled = false',
      sort: '-xp_total',
      fields: 'id,name,username,email,avatar,role,streak',
      requestKey: null,
    })

    const participants: ChallengeParticipantSummary[] = []

    for (const u of users.items as any[]) {
      const comp = completedUsersMap.get(u.id)
      const isCompleted = Boolean(comp)

      // Calcula progresso específico do tipo do desafio
      let userProg = 0
      if (challenge.type === 'streak') {
        userProg = Number(u.streak || 0)
      } else {
        // Se já concluiu, ao menos o valor da meta
        userProg = isCompleted ? challenge.goal_value : 0
      }

      const progressPct = Math.min(
        100,
        Math.round((userProg / Math.max(1, challenge.goal_value)) * 100),
      )

      participants.push({
        userId: u.id,
        userName: u.name || u.username || 'Aluno',
        userEmail: u.email || '',
        userAvatar: u.avatar || undefined,
        currentProgress: isCompleted ? Math.max(userProg, challenge.goal_value) : userProg,
        goalValue: challenge.goal_value,
        progressPct: isCompleted ? 100 : progressPct,
        isCompleted,
        completedAt: comp?.completed_at,
      })
    }

    // Ordena: concluídos primeiro, depois maior progresso
    return participants.sort((a, b) => {
      if (a.isCompleted !== b.isCompleted) return a.isCompleted ? -1 : 1
      return b.currentProgress - a.currentProgress
    })
  } catch (err) {
    console.warn('[challengeService] Erro ao listar participantes:', err)
    return []
  }
}
