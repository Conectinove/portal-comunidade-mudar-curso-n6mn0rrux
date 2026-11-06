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

    // Respeitar preferências do usuário
    try {
      const { isNotificationAllowedForUser } =
        await import('@/services/userNotificationPrefsService')
      const allowed = await isNotificationAllowedForUser(authorId, 'likes_on_my_posts')
      if (!allowed) return
    } catch {
      /* fallback */
    }

    const postName = params.postTitle ? `"${params.postTitle}"` : 'sua publicação'
    await createInAppNotification({
      userId: authorId,
      title: `👍 ${params.actorName} curtiu seu post`,
      body: `${params.actorName} curtiu ${postName} no Feed da Comunidade. [origem:/comunidade/feed?post=${params.postId}]`,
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

    const { isNotificationAllowedForUser } = await import('@/services/userNotificationPrefsService')

    // Respeitar preferências do autor do post
    const allowed = await isNotificationAllowedForUser(authorId, 'comments_on_my_posts')
    const snippet =
      params.commentSnippet.length > 80
        ? `${params.commentSnippet.slice(0, 77)}...`
        : params.commentSnippet

    if (allowed) {
      await createInAppNotification({
        userId: authorId,
        title: `💬 ${params.actorName} comentou seu post`,
        body: `"${snippet}" [origem:/comunidade/feed?post=${params.postId}]`,
      })
    }

    // Notificar também usuários que comentaram anteriormente neste post (comments_on_commented_posts)
    try {
      const currentUserId = pb.authStore.record?.id
      const prevComments = await pb
        .collection('comments')
        .getList(1, 30, {
          filter: `post = "${params.postId}" && author != "${authorId}" && author != "${currentUserId || ''}"`,
          fields: 'author',
          requestKey: null,
        })
        .catch(() => null)

      if (prevComments && prevComments.items.length > 0) {
        const distinctAuthors: string[] = Array.from(
          new Set(
            prevComments.items.map((c: any) => c.author).filter((a): a is string => Boolean(a)),
          ),
        )
        for (const otherUserId of distinctAuthors) {
          const allowFollow = await isNotificationAllowedForUser(
            otherUserId,
            'comments_on_commented_posts',
          )
          if (allowFollow) {
            await createInAppNotification({
              userId: otherUserId,
              title: `💬 Nova resposta em publicação que você comentou`,
              body: `${params.actorName}: "${snippet}" [origem:/comunidade/feed?post=${params.postId}]`,
            }).catch(() => {})
          }
        }
      }
    } catch {
      /* fallback */
    }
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

    // Respeitar preferências do autor do comentário pai
    try {
      const { isNotificationAllowedForUser } =
        await import('@/services/userNotificationPrefsService')
      const allowed = await isNotificationAllowedForUser(parentAuthorId, 'replies_to_my_comments')
      if (!allowed) return
    } catch {
      /* fallback */
    }

    const snippet =
      params.replySnippet.length > 80
        ? `${params.replySnippet.slice(0, 77)}...`
        : params.replySnippet

    await createInAppNotification({
      userId: parentAuthorId,
      title: `↩️ ${params.actorName} respondeu seu comentário`,
      body: `"${snippet}" [origem:/comunidade/feed]`,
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

    const { isNotificationAllowedForUser } = await import('@/services/userNotificationPrefsService')

    await Promise.all(
      targetUsers.map(async (u) => {
        const allowed = await isNotificationAllowedForUser(u.id, 'events_webinars')
        if (!allowed) return

        return createInAppNotification({
          userId: u.id,
          title: `📅 Novo evento: ${params.eventTitle}`,
          body: `Um novo encontro foi agendado${formattedDate}. Confira e garanta sua vaga! [origem:/comunidade/eventos]`,
        })
      }),
    )
  } catch (err) {
    console.warn('[feedNotificationService] notifyNewEventCreated err:', err)
  }
}

/**
 * Notifica seguidores/comunidade sobre novo post no feed
 */
export async function notifyNewPostCreated(params: {
  postId: string
  actorName: string
  postTitle?: string
  postSnippet?: string
}): Promise<void> {
  try {
    const currentUserId = pb.authStore?.record?.id || ''
    const usersList = await pb.collection('users').getList(1, 100, {
      filter: 'disabled = false',
      fields: 'id',
      requestKey: null,
    })

    const targetUsers = usersList.items.filter((u) => u.id !== currentUserId).slice(0, 50)
    const titleSnippet = params.postTitle ? `"${params.postTitle}"` : 'uma nova publicação'

    await Promise.all(
      targetUsers.map((u) =>
        createInAppNotification({
          userId: u.id,
          title: `✍️ ${params.actorName} publicou no Feed`,
          body: `${params.actorName} compartilhou ${titleSnippet}. Venha conferir e participar da conversa! [origem:/comunidade/feed?post=${params.postId}]`,
        }).catch(() => {}),
      ),
    )

    // Pipeline multicanal (WhatsApp e E-mail para comunidade)
    try {
      const { renderEmailForEvent } = await import('@/services/emailTemplatesService')
      const { recordNotificationLogDirect } =
        await import('@/services/adminEmailNotificationSettingsService')
      const rendered = await renderEmailForEvent('community_event', {
        titulo: params.postTitle || 'Nova publicação',
        link:
          typeof window !== 'undefined'
            ? `${window.location.origin}/comunidade/feed?post=${params.postId}`
            : `/comunidade/feed?post=${params.postId}`,
      })

      recordNotificationLogDirect({
        channel: 'whatsapp',
        event_type: 'community_event',
        status: 'skipped',
        title: `WhatsApp: Comunidade - ${params.actorName}`,
        recipient_masked: 'Alunos da Comunidade',
        error_message:
          'Aviso: Disparo WhatsApp aguardando Webhook Customizado configurado na Suri AI',
        payload: {
          actor_name: params.actorName,
          post_title: params.postTitle,
          message_preview: rendered.whatsappText,
        },
      }).catch(() => {})
    } catch {
      /* non-blocking */
    }
  } catch (err) {
    console.warn('[feedNotificationService] notifyNewPostCreated err:', err)
  }
}

/**
 * Notifica o aluno quando uma conquista ou crachá é desbloqueado
 */
export async function notifyAchievementUnlocked(params: {
  userId?: string
  achievementTitle: string
  xpReward?: number
  icon?: string
}): Promise<void> {
  try {
    const targetUserId = params.userId || pb.authStore?.record?.id
    if (!targetUserId) return

    const xpText = params.xpReward ? ` (+${params.xpReward} XP)` : ''
    await createInAppNotification({
      userId: targetUserId,
      title: `${params.icon || '🎖️'} Conquista Desbloqueada: ${params.achievementTitle}!`,
      body: `Parabéns! Você alcançou um novo marco na sua jornada acadêmica${xpText}. [origem:/comunidade/conquistas]`,
    })

    // Pipeline multicanal (WhatsApp e E-mail)
    try {
      const { renderEmailForEvent } = await import('@/services/emailTemplatesService')
      const { recordNotificationLogDirect } =
        await import('@/services/adminEmailNotificationSettingsService')
      const rendered = await renderEmailForEvent('achievement_unlocked', {
        titulo: params.achievementTitle,
        link:
          typeof window !== 'undefined'
            ? `${window.location.origin}/comunidade/conquistas`
            : '/comunidade/conquistas',
      })

      recordNotificationLogDirect({
        channel: 'whatsapp',
        event_type: 'achievement_unlocked',
        status: 'skipped',
        title: `WhatsApp: Conquista Desbloqueada - ${params.achievementTitle}`,
        recipient_masked: 'Aluno',
        user_id: targetUserId,
        error_message:
          'Aviso: Disparo WhatsApp aguardando Webhook Customizado configurado na Suri AI',
        payload: {
          achievement_title: params.achievementTitle,
          xp_reward: params.xpReward,
          message_preview: rendered.whatsappText,
        },
      }).catch(() => {})
    } catch {
      /* non-blocking */
    }
  } catch (err) {
    console.warn('[feedNotificationService] notifyAchievementUnlocked err:', err)
  }
}

/**
 * Notifica subida de nível do aluno
 */
export async function notifyLevelUp(params: {
  userId?: string
  newLevel: number
  levelTitle?: string
}): Promise<void> {
  try {
    const targetUserId = params.userId || pb.authStore?.record?.id
    if (!targetUserId) return

    const titleSuffix = params.levelTitle ? ` (${params.levelTitle})` : ''
    await createInAppNotification({
      userId: targetUserId,
      title: `⚡ Subiu de Nível! Você agora é Nível ${params.newLevel}${titleSuffix}`,
      body: `Sua consistência está gerando resultados! Continue participando das aulas e desafios para alcançar o próximo nível. [origem:/dashboard]`,
    })
  } catch (err) {
    console.warn('[feedNotificationService] notifyLevelUp err:', err)
  }
}

/**
 * Notifica conclusão de aula
 */
export async function notifyLessonCompleted(params: {
  userId?: string
  lessonTitle: string
  courseName?: string
  lessonId?: string
  xpGained?: number
}): Promise<void> {
  try {
    const targetUserId = params.userId || pb.authStore?.record?.id
    if (!targetUserId) return

    const courseText = params.courseName ? ` do curso ${params.courseName}` : ''
    const xpText = params.xpGained ? ` Você ganhou +${params.xpGained} XP!` : ''
    const origin = params.lessonId
      ? `/comunidade/sala-de-aula?aula=${params.lessonId}`
      : '/comunidade/sala-de-aula'

    await createInAppNotification({
      userId: targetUserId,
      title: `🎓 Parabéns! Aula concluída: ${params.lessonTitle}`,
      body: `Você finalizou com sucesso a aula${courseText}.${xpText} [origem:${origin}]`,
    })

    // Pipeline multicanal (E-mail e WhatsApp se configurados)
    try {
      const { renderEmailForEvent } = await import('@/services/emailTemplatesService')
      const { recordNotificationLogDirect } =
        await import('@/services/adminEmailNotificationSettingsService')
      const rendered = await renderEmailForEvent('lesson_completed', {
        titulo: params.lessonTitle,
        link: typeof window !== 'undefined' ? `${window.location.origin}${origin}` : origin,
      })

      // Gravar tentativa de WhatsApp no log unificado com status real
      recordNotificationLogDirect({
        channel: 'whatsapp',
        event_type: 'lesson_completed',
        status: 'skipped',
        title: `WhatsApp: Aula Concluída - ${params.lessonTitle}`,
        recipient_masked: 'Aluno',
        user_id: targetUserId,
        error_message:
          'Aviso: Disparo WhatsApp aguardando Webhook Customizado configurado na Suri AI',
        payload: {
          lesson_title: params.lessonTitle,
          course_name: params.courseName,
          message_preview: rendered.whatsappText,
        },
      }).catch(() => {})
    } catch {
      /* non-blocking */
    }
  } catch (err) {
    console.warn('[feedNotificationService] notifyLessonCompleted err:', err)
  }
}

/**
 * Notifica novo material disponível na turma do aluno
 */
export async function notifyNewMaterialAdded(params: {
  userId?: string
  materialTitle: string
  courseName?: string
}): Promise<void> {
  try {
    const targetUserId = params.userId || pb.authStore?.record?.id
    if (!targetUserId) return

    const courseText = params.courseName ? ` em ${params.courseName}` : ''
    await createInAppNotification({
      userId: targetUserId,
      title: `📥 Novo material de apoio: ${params.materialTitle}`,
      body: `Um novo material complementar foi liberado para download${courseText}. [origem:/comunidade/materiais]`,
    })
  } catch (err) {
    console.warn('[feedNotificationService] notifyNewMaterialAdded err:', err)
  }
}

/**
 * Notifica desbloqueio de aula ou mensagem pedagógica em /aluno/codigo
 */
export async function notifyClassroomUnlocked(params: {
  userId?: string
  classroomTitle: string
  lessonCode?: string
}): Promise<void> {
  try {
    const targetUserId = params.userId || pb.authStore?.record?.id
    if (!targetUserId) return

    const origin = params.lessonCode ? `/aluno/${params.lessonCode}` : '/aluno'
    await createInAppNotification({
      userId: targetUserId,
      title: `🔓 Nova aula desbloqueada: ${params.classroomTitle}`,
      body: `Sua próxima etapa foi liberada na Sala do Aluno. Clique para começar! [origem:${origin}]`,
    })
  } catch (err) {
    console.warn('[feedNotificationService] notifyClassroomUnlocked err:', err)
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
