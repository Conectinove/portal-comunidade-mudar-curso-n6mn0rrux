import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import type { BadgeRecord, UserBadgeRecord } from '@/types/community'

export interface BadgeEvaluationContext {
  xp_total?: number
  lessons_completed?: number
  typing_sessions?: number
  quiz_attempts?: number
  streak_days?: number
  posts_count?: number
  comments_count?: number
  certificates_count?: number
  courses_completed?: number
  tracks_completed?: number
}

/**
 * Busca todas as conquistas do catálogo oficial
 */
export async function getBadgeCatalog(): Promise<BadgeRecord[]> {
  try {
    const records = await pb.collection('badges').getFullList<BadgeRecord>({
      sort: 'target_value',
      requestKey: null,
    })
    return records
  } catch (err) {
    console.warn('Erro ao carregar catálogo de badges:', err)
    return []
  }
}

/**
 * Lista os badges já conquistados pelo usuário
 */
export async function getUserEarnedBadges(userId?: string): Promise<UserBadgeRecord[]> {
  const uid = userId || pb.authStore.record?.id
  if (!uid) return []
  try {
    return await pb.collection('user_badges').getFullList<UserBadgeRecord>({
      filter: `user = "${uid}"`,
      expand: 'badge',
      sort: '-earned_at',
      requestKey: null,
    })
  } catch (err) {
    console.warn('Erro ao carregar user_badges:', err)
    return []
  }
}

/**
 * Coleta métricas atuais do usuário para avaliação de conquistas
 */
export async function fetchUserEvaluationMetrics(userId?: string): Promise<BadgeEvaluationContext> {
  const uid = userId || pb.authStore.record?.id
  if (!uid) return {}

  let userXp = 0
  let userStreak = 0
  let lessonsCount = 0
  let typingCount = 0
  let quizCount = 0
  let postsCount = 0
  let commentsCount = 0
  let certCount = 0
  let coursesCount = 0
  let tracksCount = 0

  try {
    // 1. Dados de usuário (xp_total e streak)
    const userRec = await pb
      .collection('users')
      .getOne(uid, { requestKey: null })
      .catch(() => null)
    if (userRec) {
      userXp = Number(userRec.xp_total || 0)
      userStreak = Number(userRec.streak || 0)
    }

    // 2. Aulas concluídas
    try {
      const lessonsRes = await pb.collection('lesson_progress').getList(1, 1, {
        filter: `user = "${uid}" && status = "concluida"`,
        requestKey: null,
      })
      lessonsCount = lessonsRes.totalItems
    } catch {
      /* ignore */
    }

    // 3. Sessões de digitação
    try {
      const typingRes = await pb.collection('typing_sessions').getList(1, 1, {
        filter: `user = "${uid}"`,
        requestKey: null,
      })
      typingCount = typingRes.totalItems
    } catch {
      /* ignore */
    }

    // 4. Tentativas de simulado
    try {
      const quizRes = await pb.collection('quiz_attempts').getList(1, 1, {
        filter: `user = "${uid}"`,
        requestKey: null,
      })
      quizCount = quizRes.totalItems
    } catch {
      /* ignore */
    }

    // 5. Posts no Feed
    try {
      const postsRes = await pb.collection('posts').getList(1, 1, {
        filter: `author = "${uid}"`,
        requestKey: null,
      })
      postsCount = postsRes.totalItems
    } catch {
      /* ignore */
    }

    // 6. Comentários criados
    try {
      const commentsRes = await pb.collection('post_comments').getList(1, 1, {
        filter: `author = "${uid}"`,
        requestKey: null,
      })
      commentsCount = commentsRes.totalItems
    } catch {
      try {
        const legacyCommentsRes = await pb.collection('comments').getList(1, 1, {
          filter: `author = "${uid}"`,
          requestKey: null,
        })
        commentsCount = legacyCommentsRes.totalItems
      } catch {
        /* ignore */
      }
    }

    // 7. Certificados emitidos
    try {
      const certRes = await pb.collection('certificates').getList(1, 1, {
        filter: `user = "${uid}"`,
        requestKey: null,
      })
      certCount = certRes.totalItems
    } catch {
      /* ignore */
    }

    // 8. Cursos concluídos (matrículas concluídas ou histórico)
    try {
      const enrollRes = await pb.collection('enrollments').getList(1, 1, {
        filter: `student = "${uid}" && (status_aluno = "concluido" || status_aluno = "formado")`,
        requestKey: null,
      })
      coursesCount = enrollRes.totalItems
      if (coursesCount === 0 && certCount > 0) {
        // Se possui certificados oficiais, conta como curso concluído
        coursesCount = certCount
      }
    } catch {
      if (certCount > 0) coursesCount = certCount
    }

    // 9. Trilhas concluídas
    try {
      const trackRes = await pb.collection('learning_tracks').getList(1, 1, {
        filter: `user = "${uid}" && status = "concluida"`,
        requestKey: null,
      })
      tracksCount = trackRes.totalItems
    } catch {
      /* ignore */
    }
  } catch (err) {
    console.warn('Erro ao buscar métricas para avaliação de badges:', err)
  }

  return {
    xp_total: userXp,
    streak_days: userStreak,
    lessons_completed: lessonsCount,
    typing_sessions: typingCount,
    quiz_attempts: quizCount,
    posts_count: postsCount,
    comments_count: commentsCount,
    certificates_count: certCount,
    courses_completed: coursesCount,
    tracks_completed: tracksCount,
  }
}

/**
 * Concede um badge ao usuário se ele ainda não tiver
 */
export interface Badge {
  id: string
  title: string
  description: string
  icon: string
  unlocked: boolean
  points: number
  tier?: 'bronze' | 'prata' | 'ouro' | 'diamante'
  criterion_type?: string
}

export async function fetchUserBadges(userId?: string): Promise<Badge[]> {
  const uid = userId || pb.authStore.record?.id
  try {
    const [catalog, earned] = await Promise.all([
      getBadgeCatalog(),
      uid ? getUserEarnedBadges(uid) : Promise.resolve([]),
    ])
    const earnedIds = new Set(earned.map((e) => e.badge))
    return catalog.map((b) => ({
      id: b.id,
      title: b.nome || b.label || b.key,
      description: b.description || 'Conquista especial da Comunidade',
      icon: b.icon || '🏆',
      unlocked: earnedIds.has(b.id),
      points: Number(b.xp_reward || b.target_value || 50),
      tier: (b.tier as any) || 'bronze',
      criterion_type: b.criterion_type,
    }))
  } catch (err) {
    console.warn('[badgeService] Erro ao buscar badges formatados:', err)
    return []
  }
}

export async function awardBadgeToUser(
  userId: string,
  badge: BadgeRecord,
): Promise<UserBadgeRecord | null> {
  try {
    // Checagem de duplicação
    const existing = await pb.collection('user_badges').getList(1, 1, {
      filter: `user = "${userId}" && badge = "${badge.id}"`,
      requestKey: null,
    })

    if (existing.totalItems > 0) {
      return null
    }

    const created = await pb.collection('user_badges').create<UserBadgeRecord>({
      user: userId,
      badge: badge.id,
      earned_at: new Date().toISOString(),
    })

    // Exibe toast comemorativo especial
    const badgeName = badge.nome || badge.label || badge.key
    toast({
      title: `🏆 Nova Conquista: ${badgeName}!`,
      description:
        badge.description || 'Você desbloqueou uma nova insígnia na Comunidade MudarCurso!',
      variant: 'default',
    })

    // Dispara evento global customizado para que outros componentes possam reagir
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('mudarcurso:badge_earned', {
          detail: { badge, userBadge: created },
        }),
      )
    }

    // Dispara notificação no sino (feedNotificationService)
    try {
      const { notifyAchievementUnlocked } = await import('@/services/feedNotificationService')
      await notifyAchievementUnlocked({
        userId,
        achievementTitle: badgeName,
        xpReward: Number(badge.xp_reward || badge.target_value || 50),
        icon: badge.icon || '🏆',
      })
    } catch (notifErr) {
      console.warn('[badgeService] Aviso ao disparar notifyAchievementUnlocked:', notifErr)
    }

    return created
  } catch (err) {
    console.warn('Erro ao conceder badge ao usuário:', err)
    return null
  }
}

/**
 * Serviço de avaliação: avalia se o usuário cumpriu critérios de qualquer badge e concede automaticamente.
 * Aceita overrides opcionais para eventos em tempo real (ex.: logo após salvar uma sessão de digitação ou simulado).
 */
export async function evaluateAndAwardBadges(
  overrides?: Partial<BadgeEvaluationContext>,
  userId?: string,
): Promise<UserBadgeRecord[]> {
  const uid = userId || pb.authStore.record?.id
  if (!uid) return []

  try {
    const [catalog, alreadyEarned, baseMetrics] = await Promise.all([
      getBadgeCatalog(),
      getUserEarnedBadges(uid),
      fetchUserEvaluationMetrics(uid),
    ])

    const earnedBadgeIds = new Set(alreadyEarned.map((ub) => ub.badge))

    // Mescla métricas base com overrides passados pelo evento corrente
    const metrics: BadgeEvaluationContext = {
      xp_total: overrides?.xp_total ?? baseMetrics.xp_total ?? 0,
      streak_days: overrides?.streak_days ?? baseMetrics.streak_days ?? 0,
      lessons_completed: overrides?.lessons_completed ?? baseMetrics.lessons_completed ?? 0,
      typing_sessions: overrides?.typing_sessions ?? baseMetrics.typing_sessions ?? 0,
      quiz_attempts: overrides?.quiz_attempts ?? baseMetrics.quiz_attempts ?? 0,
      posts_count: overrides?.posts_count ?? baseMetrics.posts_count ?? 0,
      comments_count: overrides?.comments_count ?? baseMetrics.comments_count ?? 0,
      certificates_count: overrides?.certificates_count ?? baseMetrics.certificates_count ?? 0,
      courses_completed: overrides?.courses_completed ?? baseMetrics.courses_completed ?? 0,
      tracks_completed: overrides?.tracks_completed ?? baseMetrics.tracks_completed ?? 0,
    }

    const newlyAwarded: UserBadgeRecord[] = []

    for (const b of catalog) {
      if (earnedBadgeIds.has(b.id)) continue
      if (!b.criterion_type || !b.target_value) continue

      const userVal = Number(metrics[b.criterion_type] || 0)
      const target = Number(b.target_value)

      if (userVal >= target) {
        const record = await awardBadgeToUser(uid, b)
        if (record) {
          newlyAwarded.push(record)
          earnedBadgeIds.add(b.id)
        }
      }
    }

    return newlyAwarded
  } catch (err) {
    console.warn('Erro ao avaliar badges do usuário:', err)
    return []
  }
}
