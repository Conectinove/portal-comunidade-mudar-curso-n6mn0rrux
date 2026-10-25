import pb from '@/lib/pocketbase/client'
import type { NotificationRecord } from '@/types/community'

export interface CreateInAppNotificationParams {
  userId: string
  title: string
  body: string
}

/**
 * Cria uma notificação in-app para o usuário destinatário.
 * Nunca notifica a própria pessoa que executou a ação (self-action).
 */
export async function createInAppNotification({
  userId,
  title,
  body,
}: CreateInAppNotificationParams): Promise<NotificationRecord | null> {
  const currentUserId = pb.authStore?.record?.id
  if (!userId || (currentUserId && userId === currentUserId)) {
    return null
  }

  try {
    const record = await pb.collection<NotificationRecord>('notifications').create(
      {
        user: userId,
        title,
        body,
        read: false,
      },
      { requestKey: null },
    )
    return record
  } catch (err) {
    console.warn('[feedNotificationService] Falha ao criar notificação:', err)
    return null
  }
}

/**
 * Notifica o autor de um post quando alguém curte sua publicação.
 */
export async function notifyPostLiked(params: {
  postId: string
  actorName: string
  postTitle?: string
  targetAuthorId?: string
}): Promise<void> {
  try {
    let authorId = params.targetAuthorId

    if (!authorId) {
      // Buscar post para descobrir o autor
      const post = await pb
        .collection('posts')
        .getOne(params.postId, {
          fields: 'id,title,author,slug',
          requestKey: null,
        })
        .catch(() => null)

      if (post) {
        authorId = post.author
        // Se for espelho da central (ex: slug = central-xyz), tentar autor do post central se autor estiver vazio
        if (!authorId && post.slug?.startsWith('central-')) {
          const centralId = post.slug.replace('central-', '')
          const centralPost = await pb
            .collection('central_posts')
            .getOne(centralId, {
              fields: 'id,author',
              requestKey: null,
            })
            .catch(() => null)
          if (centralPost?.author) {
            authorId = centralPost.author
          }
        }
      }
    }

    if (!authorId) return

    const postName = params.postTitle ? `"${params.postTitle}"` : 'sua publicação'
    await createInAppNotification({
      userId: authorId,
      title: `👍 ${params.actorName} curtiu seu post`,
      body: `${params.actorName} curtiu ${postName} no Feed da Comunidade.`,
    })
  } catch (err) {
    console.warn('[feedNotificationService] notifyPostLiked err:', err)
  }
}

/**
 * Notifica o autor de um post quando alguém comenta em sua publicação.
 */
export async function notifyPostCommented(params: {
  postId: string
  actorName: string
  commentSnippet: string
  postTitle?: string
  targetAuthorId?: string
}): Promise<void> {
  try {
    let authorId = params.targetAuthorId

    if (!authorId) {
      const post = await pb
        .collection('posts')
        .getOne(params.postId, {
          fields: 'id,title,author,slug',
          requestKey: null,
        })
        .catch(() => null)

      if (post) {
        authorId = post.author
        if (!authorId && post.slug?.startsWith('central-')) {
          const centralId = post.slug.replace('central-', '')
          const centralPost = await pb
            .collection('central_posts')
            .getOne(centralId, {
              fields: 'id,author',
              requestKey: null,
            })
            .catch(() => null)
          if (centralPost?.author) {
            authorId = centralPost.author
          }
        }
      }
    }

    if (!authorId) return

    const snippet =
      params.commentSnippet.length > 80
        ? `${params.commentSnippet.slice(0, 77)}...`
        : params.commentSnippet

    await createInAppNotification({
      userId: authorId,
      title: `💬 ${params.actorName} comentou seu post`,
      body: `"${snippet}"`,
    })
  } catch (err) {
    console.warn('[feedNotificationService] notifyPostCommented err:', err)
  }
}

/**
 * Notifica o autor de um comentário quando alguém responde seu comentário.
 */
export async function notifyCommentReplied(params: {
  parentCommentId: string
  actorName: string
  replySnippet: string
}): Promise<void> {
  try {
    let parentAuthorId: string | null = null

    // Buscar comentário pai em post_comments ou comments
    try {
      const parent = await pb.collection('post_comments').getOne(params.parentCommentId, {
        fields: 'id,author',
        requestKey: null,
      })
      parentAuthorId = parent.author
    } catch {
      try {
        const parentLeg = await pb.collection('comments').getOne(params.parentCommentId, {
          fields: 'id,author',
          requestKey: null,
        })
        parentAuthorId = parentLeg.author
      } catch {
        // não encontrou
      }
    }

    if (!parentAuthorId) return

    const snippet =
      params.replySnippet.length > 80
        ? `${params.replySnippet.slice(0, 77)}...`
        : params.replySnippet

    await createInAppNotification({
      userId: parentAuthorId,
      title: `↩️ ${params.actorName} respondeu seu comentário`,
      body: `"${snippet}"`,
    })
  } catch (err) {
    console.warn('[feedNotificationService] notifyCommentReplied err:', err)
  }
}

/**
 * Notifica todos os usuários ativos da comunidade quando um novo evento é criado.
 */
export async function notifyNewEventCreated(params: {
  eventTitle: string
  eventDate?: string
  creatorId?: string
}): Promise<void> {
  try {
    const currentUserId = params.creatorId || pb.authStore?.record?.id || ''
    // Buscar usuários ativos
    const usersList = await pb.collection('users').getList(1, 200, {
      filter: 'disabled = false',
      fields: 'id',
      requestKey: null,
    })

    const targetUsers = usersList.items.filter((u) => u.id !== currentUserId)
    const formattedDate = params.eventDate
      ? ` para ${new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(params.eventDate))}`
      : ''

    await Promise.all(
      targetUsers.map((u) =>
        createInAppNotification({
          userId: u.id,
          title: `📅 Novo evento: ${params.eventTitle}`,
          body: `Um novo encontro foi agendado${formattedDate}. Confira e garanta sua vaga!`,
        }),
      ),
    )
  } catch (err) {
    console.warn('[feedNotificationService] notifyNewEventCreated err:', err)
  }
}

/**
 * Marca todas as notificações do usuário como lidas.
 */
export async function markAllNotificationsAsRead(userId?: string): Promise<number> {
  const targetUser = userId || pb.authStore?.record?.id
  if (!targetUser) return 0

  try {
    const unread = await pb.collection<NotificationRecord>('notifications').getFullList({
      filter: `user = "${targetUser}" && read = false`,
      fields: 'id',
      requestKey: null,
    })

    await Promise.all(
      unread.map((n) =>
        pb.collection('notifications').update(n.id, { read: true }, { requestKey: null }),
      ),
    )

    return unread.length
  } catch (err) {
    console.warn('[feedNotificationService] markAllNotificationsAsRead err:', err)
    return 0
  }
}
