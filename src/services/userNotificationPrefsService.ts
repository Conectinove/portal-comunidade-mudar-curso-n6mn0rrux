/**
 * Serviço de preferências de notificação do usuário.
 * Persiste na coleção user_notification_prefs (criada na migração 0226).
 * Padrão: tudo ligado (true).
 */
import pb from '@/lib/pocketbase/client'

export interface UserNotificationPrefs {
  id?: string
  user: string
  comments_on_my_posts: boolean
  replies_to_my_comments: boolean
  likes_on_my_posts: boolean
  comments_on_commented_posts: boolean
  events_webinars: boolean
  forum_activities: boolean
  sales: boolean
  // Novos recursos avançados de notificações
  daily_digest_enabled?: boolean
  muted_posts?: string[] // IDs de posts que o usuário silenciou individualmente
  comments_paused_until?: string | null // ISO string com data/hora até quando notificações estão pausadas
  // Canais
  channel_portal?: boolean
  channel_push?: boolean
  channel_email?: boolean
  channel_whatsapp?: boolean
  // Eventos transacionais
  notify_lesson_completed?: boolean
  notify_certificate_issued?: boolean
  notify_enrollment_welcome?: boolean
  notify_abandoned_cart?: boolean
  notify_group_posts?: boolean
  notify_admin_sales?: boolean
  ritmo_vendas_baixo?: boolean
  checkout_abandonado_4h?: boolean
  cupom_donna10_alto_uso?: boolean
  created?: string
  updated?: string
}

export const DEFAULT_USER_NOTIFICATION_PREFS: Omit<UserNotificationPrefs, 'user'> = {
  comments_on_my_posts: true,
  replies_to_my_comments: true,
  likes_on_my_posts: true,
  comments_on_commented_posts: true,
  events_webinars: true,
  forum_activities: true,
  sales: true,
  daily_digest_enabled: false,
  muted_posts: [],
  comments_paused_until: null,
  channel_portal: true,
  channel_push: true,
  channel_email: true,
  channel_whatsapp: true,
  notify_lesson_completed: true,
  notify_certificate_issued: true,
  notify_enrollment_welcome: true,
  notify_abandoned_cart: true,
  notify_group_posts: true,
  notify_admin_sales: true,
  ritmo_vendas_baixo: true,
  checkout_abandonado_4h: true,
  cupom_donna10_alto_uso: true,
}

// Cache local por userId para checagens ultra-rápidas sem spam de requisições
const prefsCache = new Map<string, { prefs: UserNotificationPrefs; timestamp: number }>()
const CACHE_TTL_MS = 60000 // 1 minuto

/**
 * Carrega as preferências do usuário especificado ou do usuário logado.
 * Se ainda não existir registro no banco, inicializa com todos os toggles ativados.
 */
export async function getUserNotificationPrefs(
  targetUserId?: string,
): Promise<UserNotificationPrefs> {
  const userId = targetUserId || pb.authStore.record?.id
  if (!userId) {
    return {
      user: '',
      ...DEFAULT_USER_NOTIFICATION_PREFS,
    }
  }

  const cached = prefsCache.get(userId)
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.prefs
  }

  try {
    const record = await pb
      .collection('user_notification_prefs')
      .getFirstListItem(`user = "${userId}"`, { requestKey: null })

    const prefs: UserNotificationPrefs = {
      id: record.id,
      user: userId,
      comments_on_my_posts: record.comments_on_my_posts ?? true,
      replies_to_my_comments: record.replies_to_my_comments ?? true,
      likes_on_my_posts: record.likes_on_my_posts ?? true,
      comments_on_commented_posts: record.comments_on_commented_posts ?? true,
      events_webinars: record.events_webinars ?? true,
      forum_activities: record.forum_activities ?? true,
      sales: record.sales ?? true,
      daily_digest_enabled: record.daily_digest_enabled ?? false,
      muted_posts: Array.isArray(record.muted_posts)
        ? record.muted_posts
        : typeof record.muted_posts === 'string' && record.muted_posts.trim()
          ? JSON.parse(record.muted_posts)
          : [],
      comments_paused_until: record.comments_paused_until || null,
      channel_portal: record.channel_portal ?? true,
      channel_push: record.channel_push ?? true,
      channel_email: record.channel_email ?? true,
      channel_whatsapp: record.channel_whatsapp ?? true,
      notify_lesson_completed: record.notify_lesson_completed ?? true,
      notify_certificate_issued: record.notify_certificate_issued ?? true,
      notify_enrollment_welcome: record.notify_enrollment_welcome ?? true,
      notify_abandoned_cart: record.notify_abandoned_cart ?? true,
      notify_group_posts: record.notify_group_posts ?? true,
      notify_admin_sales: record.notify_admin_sales ?? true,
      ritmo_vendas_baixo: record.ritmo_vendas_baixo ?? true,
      checkout_abandonado_4h: record.checkout_abandonado_4h ?? true,
      cupom_donna10_alto_uso: record.cupom_donna10_alto_uso ?? true,
      created: record.created,
      updated: record.updated,
    }
    prefsCache.set(userId, { prefs, timestamp: Date.now() })
    return prefs
  } catch (err: any) {
    // Se 404 (não encontrado) e for o próprio usuário autenticado, cria o registro padrão
    if (err?.status === 404 && pb.authStore.record?.id === userId) {
      try {
        const created = await pb.collection('user_notification_prefs').create(
          {
            user: userId,
            ...DEFAULT_USER_NOTIFICATION_PREFS,
          },
          { requestKey: null },
        )
        const newPrefs: UserNotificationPrefs = {
          id: created.id,
          user: userId,
          comments_on_my_posts: true,
          replies_to_my_comments: true,
          likes_on_my_posts: true,
          comments_on_commented_posts: true,
          events_webinars: true,
          forum_activities: true,
          sales: true,
          created: created.created,
          updated: created.updated,
        }
        prefsCache.set(userId, { prefs: newPrefs, timestamp: Date.now() })
        return newPrefs
      } catch (createErr) {
        console.warn('[userNotificationPrefs] Erro ao criar registro default:', createErr)
      }
    }

    // Fallback padrão seguro (tudo ligado)
    const fallback: UserNotificationPrefs = {
      user: userId,
      ...DEFAULT_USER_NOTIFICATION_PREFS,
    }
    return fallback
  }
}

/**
 * Salva as preferências de notificação do usuário autenticado.
 */
export async function saveUserNotificationPrefs(
  updates: Partial<Omit<UserNotificationPrefs, 'user' | 'id'>>,
): Promise<UserNotificationPrefs> {
  const userId = pb.authStore.record?.id
  if (!userId) {
    throw new Error('Usuário não autenticado.')
  }

  // Obter existente
  const current = await getUserNotificationPrefs(userId)

  const payload: Record<string, any> = {
    user: userId,
    comments_on_my_posts: updates.comments_on_my_posts ?? current.comments_on_my_posts,
    replies_to_my_comments: updates.replies_to_my_comments ?? current.replies_to_my_comments,
    likes_on_my_posts: updates.likes_on_my_posts ?? current.likes_on_my_posts,
    comments_on_commented_posts:
      updates.comments_on_commented_posts ?? current.comments_on_commented_posts,
    events_webinars: updates.events_webinars ?? current.events_webinars,
    forum_activities: updates.forum_activities ?? current.forum_activities,
    sales: updates.sales ?? current.sales,
    daily_digest_enabled: updates.daily_digest_enabled ?? current.daily_digest_enabled ?? false,
    muted_posts:
      updates.muted_posts !== undefined ? updates.muted_posts : current.muted_posts || [],
    comments_paused_until:
      updates.comments_paused_until !== undefined
        ? updates.comments_paused_until
        : (current.comments_paused_until ?? null),
    channel_portal: updates.channel_portal ?? current.channel_portal ?? true,
    channel_push: updates.channel_push ?? current.channel_push ?? true,
    channel_email: updates.channel_email ?? current.channel_email ?? true,
    channel_whatsapp: updates.channel_whatsapp ?? current.channel_whatsapp ?? true,
    notify_lesson_completed:
      updates.notify_lesson_completed ?? current.notify_lesson_completed ?? true,
    notify_certificate_issued:
      updates.notify_certificate_issued ?? current.notify_certificate_issued ?? true,
    notify_enrollment_welcome:
      updates.notify_enrollment_welcome ?? current.notify_enrollment_welcome ?? true,
    notify_abandoned_cart: updates.notify_abandoned_cart ?? current.notify_abandoned_cart ?? true,
    notify_group_posts: updates.notify_group_posts ?? current.notify_group_posts ?? true,
    notify_admin_sales: updates.notify_admin_sales ?? current.notify_admin_sales ?? true,
    ritmo_vendas_baixo: updates.ritmo_vendas_baixo ?? current.ritmo_vendas_baixo ?? true,
    checkout_abandonado_4h:
      updates.checkout_abandonado_4h ?? current.checkout_abandonado_4h ?? true,
    cupom_donna10_alto_uso:
      updates.cupom_donna10_alto_uso ?? current.cupom_donna10_alto_uso ?? true,
  }

  let resultRecord: any
  if (current.id) {
    resultRecord = await pb
      .collection('user_notification_prefs')
      .update(current.id, payload, { requestKey: null })
  } else {
    resultRecord = await pb
      .collection('user_notification_prefs')
      .create(payload, { requestKey: null })
  }

  const updatedPrefs: UserNotificationPrefs = {
    id: resultRecord.id,
    user: userId,
    comments_on_my_posts: resultRecord.comments_on_my_posts ?? true,
    replies_to_my_comments: resultRecord.replies_to_my_comments ?? true,
    likes_on_my_posts: resultRecord.likes_on_my_posts ?? true,
    comments_on_commented_posts: resultRecord.comments_on_commented_posts ?? true,
    events_webinars: resultRecord.events_webinars ?? true,
    forum_activities: resultRecord.forum_activities ?? true,
    sales: resultRecord.sales ?? true,
    daily_digest_enabled: resultRecord.daily_digest_enabled ?? false,
    muted_posts: Array.isArray(resultRecord.muted_posts)
      ? resultRecord.muted_posts
      : typeof resultRecord.muted_posts === 'string' && resultRecord.muted_posts.trim()
        ? JSON.parse(resultRecord.muted_posts)
        : [],
    comments_paused_until: resultRecord.comments_paused_until || null,
    channel_portal: resultRecord.channel_portal ?? true,
    channel_push: resultRecord.channel_push ?? true,
    channel_email: resultRecord.channel_email ?? true,
    channel_whatsapp: resultRecord.channel_whatsapp ?? true,
    notify_lesson_completed: resultRecord.notify_lesson_completed ?? true,
    notify_certificate_issued: resultRecord.notify_certificate_issued ?? true,
    notify_enrollment_welcome: resultRecord.notify_enrollment_welcome ?? true,
    notify_abandoned_cart: resultRecord.notify_abandoned_cart ?? true,
    notify_group_posts: resultRecord.notify_group_posts ?? true,
    notify_admin_sales: resultRecord.notify_admin_sales ?? true,
    ritmo_vendas_baixo: resultRecord.ritmo_vendas_baixo ?? true,
    checkout_abandonado_4h: resultRecord.checkout_abandonado_4h ?? true,
    cupom_donna10_alto_uso: resultRecord.cupom_donna10_alto_uso ?? true,
    created: resultRecord.created,
    updated: resultRecord.updated,
  }

  prefsCache.set(userId, { prefs: updatedPrefs, timestamp: Date.now() })
  return updatedPrefs
}

/**
 * Verifica se um usuário aceita receber determinada categoria de notificação.
 */
export async function isNotificationAllowedForUser(
  userId: string,
  category: keyof Omit<UserNotificationPrefs, 'id' | 'user' | 'created' | 'updated'>,
  postId?: string,
): Promise<boolean> {
  if (!userId) return false
  try {
    const prefs = await getUserNotificationPrefs(userId)

    // Se estiver em pausa temporária de notificações de comentários
    if (
      (category === 'comments_on_my_posts' ||
        category === 'replies_to_my_comments' ||
        category === 'comments_on_commented_posts') &&
      prefs.comments_paused_until
    ) {
      const pauseDate = new Date(prefs.comments_paused_until)
      if (pauseDate.getTime() > Date.now()) {
        return false
      }
    }

    // Se o post estiver silenciado individualmente
    if (postId && prefs.muted_posts && prefs.muted_posts.includes(postId)) {
      return false
    }

    return (prefs as any)[category] ?? true
  } catch {
    return true
  }
}

/**
 * Silencia ou reativa notificações de um post específico
 */
export async function toggleMutePost(postId: string): Promise<boolean> {
  const userId = pb.authStore.record?.id
  if (!userId || !postId) return false

  const prefs = await getUserNotificationPrefs(userId)
  const list = new Set(prefs.muted_posts || [])
  let isNowMuted = false

  if (list.has(postId)) {
    list.delete(postId)
    isNowMuted = false
  } else {
    list.add(postId)
    isNowMuted = true
  }

  await saveUserNotificationPrefs({
    muted_posts: Array.from(list),
  })

  return isNowMuted
}

/**
 * Define pausa temporária para todas as notificações de comentários
 * @param durationHours Duração em horas (ou 0 / null para despausar)
 */
export async function setCommentsPauseDuration(
  durationHours: number | null,
): Promise<string | null> {
  const userId = pb.authStore.record?.id
  if (!userId) return null

  let pausedUntil: string | null = null
  if (durationHours && durationHours > 0) {
    const target = new Date(Date.now() + durationHours * 60 * 60 * 1000)
    pausedUntil = target.toISOString()
  }

  await saveUserNotificationPrefs({
    comments_paused_until: pausedUntil,
  })

  return pausedUntil
}
