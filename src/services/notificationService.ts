import pb from '@/lib/pocketbase/client'

export type NotificationType =
  | 'post_reply'
  | 'comment_mention'
  | 'event_upcoming'
  | 'mission_available'
  | 'certificate_issued'
  | 'attendance_result'
  | 'general'
  | 'goal_created'
  | 'goal_near_deadline'
  | 'goal_achieved'
  | 'lesson_completed'
  | 'certificate_ready'

export interface CreateNotificationParams {
  userId: string
  title: string
  body: string
  type?: NotificationType
  link?: string
}

export interface SystemNotification {
  id: string
  user: string
  title: string
  body: string
  read: boolean
  type?: NotificationType
  link?: string
  created: string
  updated: string
}

/**
 * Cria uma notificação no sistema para um usuário específico
 */
export async function createNotification(
  params: CreateNotificationParams,
): Promise<SystemNotification | null> {
  try {
    if (!params.userId || !params.title) {
      console.warn('createNotification: userId e title são obrigatórios')
      return null
    }

    const record = await pb.collection('notifications').create({
      user: params.userId,
      title: params.title,
      body: params.body || '',
      type: params.type || 'general',
      link: params.link || '',
      read: false,
    })

    return {
      id: record.id,
      user: record.user,
      title: record.title,
      body: record.body || '',
      read: !!record.read,
      type: (record.type as NotificationType) || 'general',
      link: record.link || '',
      created: record.created,
      updated: record.updated,
    }
  } catch (error) {
    console.warn('Erro ao criar notificação:', error)
    return null
  }
}

/**
 * Disparos automáticos para ações do portal
 */
export const notificationTriggers = {
  // Nova resposta em um post do usuário
  async onPostReply(postAuthorId: string, replierName: string, postTitle: string, postId: string) {
    if (!postAuthorId) return
    return createNotification({
      userId: postAuthorId,
      title: 'Nova resposta no seu post',
      body: `${replierName} comentou em "${postTitle.slice(0, 50)}"`,
      type: 'post_reply',
      link: `/comunidade/feed?postId=${postId}`,
    })
  },

  // Menção em comentário
  async onCommentMention(
    mentionedUserId: string,
    authorName: string,
    commentSnippet: string,
    postId: string,
  ) {
    if (!mentionedUserId) return
    return createNotification({
      userId: mentionedUserId,
      title: 'Você foi mencionado em um comentário',
      body: `${authorName} mencionou você: "${commentSnippet.slice(0, 60)}"`,
      type: 'comment_mention',
      link: `/comunidade/feed?postId=${postId}`,
    })
  },

  // Evento começando em breve
  async onEventUpcoming(userId: string, eventTitle: string, timeText: string, eventId: string) {
    if (!userId) return
    return createNotification({
      userId,
      title: 'Evento começando em breve',
      body: `"${eventTitle}" começará ${timeText}. Participe ao vivo!`,
      type: 'event_upcoming',
      link: `/comunidade/eventos?eventId=${eventId}`,
    })
  },

  // Nova missão disponível
  async onMissionAvailable(userId: string, missionTitle: string, xpReward: number) {
    if (!userId) return
    return createNotification({
      userId,
      title: 'Nova missão disponível',
      body: `Complete "${missionTitle}" e garanta +${xpReward} XP para o seu ranking!`,
      type: 'mission_available',
      link: '/comunidade/desafios',
    })
  },

  // Certificado emitido
  async onCertificateIssued(userId: string, courseTitle: string, certificateId: string) {
    if (!userId) return
    return createNotification({
      userId,
      title: 'Seu certificado foi emitido!',
      body: `Parabéns pela conclusão do curso "${courseTitle}". Baixe ou compartilhe seu certificado.`,
      type: 'certificate_issued',
      link: `/comunidade/certificados?certId=${certificateId}`,
    })
  },

  // Resultado de chamada gravado
  async onAttendanceResult(
    userId: string,
    className: string,
    statusText: 'Presente' | 'Ausente' | 'Justificado',
    dateText: string,
  ) {
    if (!userId) return
    return createNotification({
      userId,
      title: 'Frequência de aula registrada',
      body: `Sua presença na turma ${className} (${dateText}) foi lançada como: ${statusText}.`,
      type: 'attendance_result',
      link: '/comunidade/minha-jornada',
    })
  },

  async notifyTrackMilestone(
    userId: string,
    trackName: string,
    milestonePercent: 25 | 50 | 75 | 100,
  ) {
    if (!userId) return
    const titles: Record<number, string> = {
      25: `Primeiro grande passo em ${trackName}! 🚀`,
      50: `Você chegou à metade de ${trackName}! 🌟`,
      75: `Reta final em ${trackName}! Quase lá! 🔥`,
      100: `Trilha ${trackName} 100% Concluída! 🎓`,
    }
    return createNotification({
      userId,
      title: titles[milestonePercent] || `Marco de ${milestonePercent}% em ${trackName}!`,
      body: `Você completou ${milestonePercent}% das aulas da trilha ${trackName}. Continue nesse ritmo!`,
      type: 'lesson_completed',
      link: '/aluno',
    })
  },

  async notifyCertificateIssued(userId: string, courseTitle: string, certificateId?: string) {
    if (!userId) return
    return createNotification({
      userId,
      title: 'Certificado Disponível! 🎓',
      body: `Parabéns! Seu certificado oficial do curso "${courseTitle}" já está pronto para visualização e download.`,
      type: 'certificate_ready',
      link: certificateId ? `/aluno?aba=certificados` : '/aluno',
    })
  },

  async notifyGoalCreated(userId: string, goalTitle: string) {
    if (!userId) return
    return createNotification({
      userId,
      title: 'Nova Meta Definida! 🎯',
      body: `Sua meta "${goalTitle}" foi criada com sucesso. Acompanhe seu progresso diário!`,
      type: 'goal_created',
      link: '/aluno?aba=metas-do-aluno',
    })
  },

  async notifyGoalNearDeadline(userId: string, goalTitle: string, daysLeft: number) {
    if (!userId) return
    return createNotification({
      userId,
      title: 'Atenção ao Prazo da Meta! ⏰',
      body: `Faltam apenas ${daysLeft} dia(s) para o prazo da meta "${goalTitle}". Dê o gás final!`,
      type: 'goal_near_deadline',
      link: '/aluno?aba=metas-do-aluno',
    })
  },

  async notifyGoalAchieved(userId: string, goalTitle: string) {
    if (!userId) return
    return createNotification({
      userId,
      title: 'Meta Concluída! Parabéns! 🏆',
      body: `Sensacional! Você atingiu o objetivo da meta "${goalTitle}". Continue evoluindo!`,
      type: 'goal_achieved',
      link: '/aluno?aba=metas-do-aluno',
    })
  },
}

export const notifyTrackMilestone = notificationTriggers.notifyTrackMilestone
export const notifyCertificateIssued = notificationTriggers.notifyCertificateIssued
export const notifyGoalCreated = notificationTriggers.notifyGoalCreated
export const notifyGoalNearDeadline = notificationTriggers.notifyGoalNearDeadline
export const notifyGoalAchieved = notificationTriggers.notifyGoalAchieved
