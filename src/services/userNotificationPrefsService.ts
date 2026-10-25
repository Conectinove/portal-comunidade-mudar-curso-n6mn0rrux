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

  const payload = {
    user: userId,
    comments_on_my_posts: updates.comments_on_my_posts ?? current.comments_on_my_posts,
    replies_to_my_comments: updates.replies_to_my_comments ?? current.replies_to_my_comments,
    likes_on_my_posts: updates.likes_on_my_posts ?? current.likes_on_my_posts,
    comments_on_commented_posts:
      updates.comments_on_commented_posts ?? current.comments_on_commented_posts,
    events_webinars: updates.events_webinars ?? current.events_webinars,
    forum_activities: updates.forum_activities ?? current.forum_activities,
    sales: updates.sales ?? current.sales,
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
): Promise<boolean> {
  if (!userId) return false
  try {
    const prefs = await getUserNotificationPrefs(userId)
    return prefs[category] ?? true
  } catch {
    return true
  }
}
