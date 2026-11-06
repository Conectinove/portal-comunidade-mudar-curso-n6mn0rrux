/**
 * Serviço de Notificações Multicanal para Metas do Aluno
 * FRENTE 3:
 *   1. Portal: via notificationService (sino no header e lista /aluno)
 *   2. E-mail: via notificationDispatcherService (e-mail transacional HTML em português)
 *   3. WhatsApp: encadeado via Suri AI (respeitando que exige Webhook Customizado do usuário)
 *   4. Navegador: Web Notification API (enquanto a aba estiver aberta, com pedido de permissão discreto)
 *
 * Persistência: preferências por canal/tipo de evento em notification_preferences / user_notification_prefs.
 */

import pb from '@/lib/pocketbase/client'
import {
  notifyGoalCreated,
  notifyGoalNearDeadline,
  notifyGoalAchieved,
} from './notificationService'
import {
  dispatchNotification,
  recordNotificationLogDirect,
  type DispatchChannel,
} from './notificationDispatcherService'
import { renderEmailForEvent } from './emailTemplatesService'

export interface StudentGoalNotificationPreferences {
  // Canais ativos
  channel_portal: boolean
  channel_email: boolean
  channel_whatsapp: boolean
  channel_browser: boolean

  // Eventos de metas
  notify_goal_created: boolean
  notify_goal_near_deadline: boolean
  notify_goal_achieved: boolean
}

export const DEFAULT_GOAL_PREFS: StudentGoalNotificationPreferences = {
  channel_portal: true,
  channel_email: true,
  channel_whatsapp: true,
  channel_browser: true,
  notify_goal_created: true,
  notify_goal_near_deadline: true,
  notify_goal_achieved: true,
}

const LOCAL_STORAGE_KEY_PREFIX = 'mudarcurso_goal_notification_prefs_'

/**
 * Obtém as preferências do aluno (PocketBase + fallback LocalStorage)
 */
export async function getStudentGoalNotificationPreferences(
  userId: string,
): Promise<StudentGoalNotificationPreferences> {
  if (!userId) return DEFAULT_GOAL_PREFS

  // 1. Tenta carregar do LocalStorage de imediato para resposta síncrona/rápida
  let cached: StudentGoalNotificationPreferences | null = null
  try {
    const raw = localStorage.getItem(`${LOCAL_STORAGE_KEY_PREFIX}${userId}`)
    if (raw) {
      cached = { ...DEFAULT_GOAL_PREFS, ...JSON.parse(raw) }
    }
  } catch {
    /* intentionally ignored */
  }

  // 2. Tenta sincronizar com coleção user_notification_prefs ou notification_preferences
  try {
    const list = await pb
      .collection('user_notification_prefs')
      .getList(1, 1, {
        filter: `user = "${userId}"`,
        requestKey: null,
      })
      .catch(() => null)

    if (list && list.items.length > 0) {
      const rec = list.items[0]
      const remotePrefs: StudentGoalNotificationPreferences = {
        channel_portal: rec.channel_portal !== false,
        channel_email: rec.channel_email !== false,
        channel_whatsapp: rec.channel_whatsapp !== false,
        channel_browser: rec.channel_push !== false && (cached ? cached.channel_browser : true),
        notify_goal_created:
          rec.notify_goal_created !== undefined
            ? Boolean(rec.notify_goal_created)
            : (cached?.notify_goal_created ?? true),
        notify_goal_near_deadline:
          rec.notify_goal_near_deadline !== undefined
            ? Boolean(rec.notify_goal_near_deadline)
            : (cached?.notify_goal_near_deadline ?? true),
        notify_goal_achieved:
          rec.notify_goal_achieved !== undefined
            ? Boolean(rec.notify_goal_achieved)
            : (cached?.notify_goal_achieved ?? true),
      }
      return remotePrefs
    }
  } catch (err) {
    console.debug(
      '[studentGoalNotificationService] user_notification_prefs não consultável, usando cache:',
      err,
    )
  }

  return cached || DEFAULT_GOAL_PREFS
}

/**
 * Salva as preferências do aluno no LocalStorage e no PocketBase
 */
export async function saveStudentGoalNotificationPreferences(
  userId: string,
  prefs: StudentGoalNotificationPreferences,
): Promise<boolean> {
  if (!userId) return false

  // Salva no LocalStorage
  try {
    localStorage.setItem(`${LOCAL_STORAGE_KEY_PREFIX}${userId}`, JSON.stringify(prefs))
  } catch {
    /* intentionally ignored */
  }

  // Tenta persistir no PocketBase
  try {
    const existing = await pb
      .collection('user_notification_prefs')
      .getList(1, 1, {
        filter: `user = "${userId}"`,
        requestKey: null,
      })
      .catch(() => null)

    const payload = {
      user: userId,
      channel_portal: prefs.channel_portal,
      channel_email: prefs.channel_email,
      channel_whatsapp: prefs.channel_whatsapp,
      channel_push: prefs.channel_browser,
    }

    if (existing && existing.items.length > 0) {
      await pb.collection('user_notification_prefs').update(existing.items[0].id, payload)
    } else {
      await pb.collection('user_notification_prefs').create(payload)
    }
    return true
  } catch (err) {
    console.debug(
      '[studentGoalNotificationService] Salvo localmente (sem acesso à coleção remota):',
      err,
    )
    return true
  }
}

/**
 * Dispara uma notificação nativa no navegador (Web Notification API) se a aba estiver aberta e tiver permissão
 */
export function sendBrowserNotification(title: string, body: string): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false
  }

  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/og-image.png',
        badge: '/og-image.png',
        tag: 'mudarcurso-goals',
      })
      return true
    } catch (err) {
      console.warn('[studentGoalNotificationService] Erro ao instanciar Notification:', err)
      return false
    }
  }

  return false
}

/**
 * Solicita permissão da Web Notification API
 */
export async function requestBrowserNotificationPermission(): Promise<NotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'denied'
  }
  try {
    const perm = await Notification.requestPermission()
    return perm
  } catch (err) {
    console.warn('[studentGoalNotificationService] Erro ao solicitar permissão de push:', err)
    return 'default'
  }
}

/**
 * GATILHO 1: Meta Criada (confirmação multicanal)
 */
export async function dispatchGoalCreated(
  userId: string,
  goalTitle: string,
  userEmail?: string,
  userName?: string,
): Promise<void> {
  if (!userId) return

  const prefs = await getStudentGoalNotificationPreferences(userId)
  if (!prefs.notify_goal_created) return

  // 1. Portal
  if (prefs.channel_portal) {
    try {
      await notifyGoalCreated(userId, goalTitle)
    } catch (err) {
      console.warn('[dispatchGoalCreated] Falha ao notificar portal:', err)
    }
  }

  // 2. Navegador (Notification API)
  if (prefs.channel_browser) {
    const granted = sendBrowserNotification(
      'Meta de estudos registrada! 🎯',
      `Sua nova meta "${goalTitle}" está ativa no portal. Foco no progresso!`,
    )
    // Grava log da tentativa do navegador
    recordNotificationLogDirect({
      channel: 'browser',
      event_type: 'student_goal_created',
      status: granted ? 'success' : 'skipped',
      title: `Navegador: Meta Criada - ${goalTitle}`,
      recipient_masked: userName || 'Aluno',
      user_id: userId,
      error_message: granted
        ? ''
        : 'Permissão de notificação do navegador não concedida pelo usuário',
      payload: { goal_title: goalTitle },
    }).catch(() => {})
  }

  // 3. E-mail e WhatsApp via Dispatcher Unificado (usando template customizado se houver)
  const selectedChannels: DispatchChannel[] = []
  if (prefs.channel_email && userEmail) selectedChannels.push('email')
  if (prefs.channel_whatsapp) selectedChannels.push('whatsapp')

  if (selectedChannels.length > 0) {
    try {
      const portalUrl = typeof window !== 'undefined' ? `${window.location.origin}/aluno` : ''
      const emailContent = await renderEmailForEvent('goal_created', {
        nome: userName,
        titulo: goalTitle,
        link: portalUrl,
      })

      const res = await dispatchNotification({
        eventType: 'student_goal_created',
        title: emailContent.subject,
        message: emailContent.body,
        userId,
        contact: {
          email: userEmail,
          name: userName,
        },
        payload: {
          goal_title: goalTitle,
          portal_url: portalUrl,
          whatsapp_text: emailContent.whatsappText,
        },
        channels: selectedChannels,
      })

      // Se o WhatsApp estava selecionado, registrar log do canal whatsapp com texto curto
      if (prefs.channel_whatsapp) {
        recordNotificationLogDirect({
          channel: 'whatsapp',
          event_type: 'student_goal_created',
          status: res.success ? 'success' : 'skipped',
          title: `WhatsApp: Meta Criada - ${goalTitle}`,
          recipient_masked: userName || 'Aluno',
          user_id: userId,
          error_message: res.success
            ? ''
            : 'Aviso: Disparo WhatsApp aguardando Webhook Customizado configurado na Suri AI',
          payload: { goal_title: goalTitle, message_preview: emailContent.whatsappText },
        }).catch(() => {})
      }
    } catch (err) {
      console.debug('[dispatchGoalCreated] Erro no dispatcher transacional:', err)
    }
  }
}

/**
 * GATILHO 2: Meta Perto do Prazo (lembrete)
 */
export async function dispatchGoalNearDeadline(
  userId: string,
  goalTitle: string,
  daysLeft: number,
  userEmail?: string,
  userName?: string,
): Promise<void> {
  if (!userId) return

  const prefs = await getStudentGoalNotificationPreferences(userId)
  if (!prefs.notify_goal_near_deadline) return

  const daysLabel = daysLeft <= 1 ? 'menos de 24 horas' : `${daysLeft} dias`

  // 1. Portal
  if (prefs.channel_portal) {
    try {
      await notifyGoalNearDeadline(userId, goalTitle, daysLeft)
    } catch (err) {
      console.warn('[dispatchGoalNearDeadline] Falha ao notificar portal:', err)
    }
  }

  // 2. Navegador (Notification API)
  if (prefs.channel_browser) {
    const granted = sendBrowserNotification(
      'Atenção ao prazo da sua meta! ⏳',
      `Faltam ${daysLabel} para o prazo da meta "${goalTitle}". Dê o gás final!`,
    )
    recordNotificationLogDirect({
      channel: 'browser',
      event_type: 'student_goal_near_deadline',
      status: granted ? 'success' : 'skipped',
      title: `Navegador: Prazo da meta - ${goalTitle}`,
      recipient_masked: userName || 'Aluno',
      user_id: userId,
      error_message: granted
        ? ''
        : 'Permissão de notificação do navegador não concedida pelo usuário',
      payload: { goal_title: goalTitle, days_left: daysLeft },
    }).catch(() => {})
  }

  // 3. E-mail e WhatsApp via Dispatcher (usando template customizado se houver)
  const selectedChannels: DispatchChannel[] = []
  if (prefs.channel_email && userEmail) selectedChannels.push('email')
  if (prefs.channel_whatsapp) selectedChannels.push('whatsapp')

  if (selectedChannels.length > 0) {
    try {
      const portalUrl = typeof window !== 'undefined' ? `${window.location.origin}/aluno` : ''
      const emailContent = await renderEmailForEvent('goal_near_deadline', {
        nome: userName,
        titulo: goalTitle,
        prazo: daysLabel,
        link: portalUrl,
      })

      const res = await dispatchNotification({
        eventType: 'student_goal_near_deadline',
        title: emailContent.subject,
        message: emailContent.body,
        userId,
        contact: {
          email: userEmail,
          name: userName,
        },
        payload: {
          goal_title: goalTitle,
          days_left: daysLeft,
          portal_url: portalUrl,
          whatsapp_text: emailContent.whatsappText,
        },
        channels: selectedChannels,
      })

      if (prefs.channel_whatsapp) {
        recordNotificationLogDirect({
          channel: 'whatsapp',
          event_type: 'student_goal_near_deadline',
          status: res.success ? 'success' : 'skipped',
          title: `WhatsApp: Prazo da meta - ${goalTitle}`,
          recipient_masked: userName || 'Aluno',
          user_id: userId,
          error_message: res.success
            ? ''
            : 'Aviso: Disparo WhatsApp aguardando Webhook Customizado configurado na Suri AI',
          payload: {
            goal_title: goalTitle,
            days_left: daysLeft,
            message_preview: emailContent.whatsappText,
          },
        }).catch(() => {})
      }
    } catch (err) {
      console.debug('[dispatchGoalNearDeadline] Erro no dispatcher transacional:', err)
    }
  }
}

/**
 * GATILHO 3: Meta Concluída (parabéns)
 */
export async function dispatchGoalAchieved(
  userId: string,
  goalTitle: string,
  userEmail?: string,
  userName?: string,
): Promise<void> {
  if (!userId) return

  const prefs = await getStudentGoalNotificationPreferences(userId)
  if (!prefs.notify_goal_achieved) return

  // 1. Portal
  if (prefs.channel_portal) {
    try {
      await notifyGoalAchieved(userId, goalTitle)
    } catch (err) {
      console.warn('[dispatchGoalAchieved] Falha ao notificar portal:', err)
    }
  }

  // 2. Navegador (Notification API)
  if (prefs.channel_browser) {
    const granted = sendBrowserNotification(
      'Meta Concluída! 🏆🎉',
      `Parabéns! Você atingiu seu objetivo na meta "${goalTitle}". Continue assim!`,
    )
    recordNotificationLogDirect({
      channel: 'browser',
      event_type: 'student_goal_achieved',
      status: granted ? 'success' : 'skipped',
      title: `Navegador: Meta Concluída - ${goalTitle}`,
      recipient_masked: userName || 'Aluno',
      user_id: userId,
      error_message: granted
        ? ''
        : 'Permissão de notificação do navegador não concedida pelo usuário',
      payload: { goal_title: goalTitle },
    }).catch(() => {})
  }

  // 3. E-mail e WhatsApp via Dispatcher (usando template customizado se houver)
  const selectedChannels: DispatchChannel[] = []
  if (prefs.channel_email && userEmail) selectedChannels.push('email')
  if (prefs.channel_whatsapp) selectedChannels.push('whatsapp')

  if (selectedChannels.length > 0) {
    try {
      const portalUrl = typeof window !== 'undefined' ? `${window.location.origin}/aluno` : ''
      const emailContent = await renderEmailForEvent('goal_achieved', {
        nome: userName,
        titulo: goalTitle,
        prazo: 'Concluída hoje',
        link: portalUrl,
      })

      const res = await dispatchNotification({
        eventType: 'student_goal_achieved',
        title: emailContent.subject,
        message: emailContent.body,
        userId,
        contact: {
          email: userEmail,
          name: userName,
        },
        payload: {
          goal_title: goalTitle,
          portal_url: portalUrl,
          whatsapp_text: emailContent.whatsappText,
        },
        channels: selectedChannels,
      })

      if (prefs.channel_whatsapp) {
        recordNotificationLogDirect({
          channel: 'whatsapp',
          event_type: 'student_goal_achieved',
          status: res.success ? 'success' : 'skipped',
          title: `WhatsApp: Meta Concluída - ${goalTitle}`,
          recipient_masked: userName || 'Aluno',
          user_id: userId,
          error_message: res.success
            ? ''
            : 'Aviso: Disparo WhatsApp aguardando Webhook Customizado configurado na Suri AI',
          payload: { goal_title: goalTitle, message_preview: emailContent.whatsappText },
        }).catch(() => {})
      }
    } catch (err) {
      console.debug('[dispatchGoalAchieved] Erro no dispatcher transacional:', err)
    }
  }
}

/**
 * Varredura de metas próximas do prazo para o aluno ao carregar /aluno
 * Dispara lembretes para metas com prazo em até 3 dias que ainda não foram alertadas hoje.
 */
export async function checkStudentGoalsNearDeadline(
  userId: string,
  userEmail?: string,
  userName?: string,
): Promise<number> {
  if (!userId) return 0

  try {
    const goals = await pb.collection('student_goals').getFullList({
      filter: `student = "${userId}" && status = "em_andamento" && due_date != ""`,
      requestKey: null,
    })

    if (!goals || goals.length === 0) return 0

    const now = Date.now()
    const alertKey = `mudarcurso_goal_alerts_${userId}_${new Date().toISOString().slice(0, 10)}`
    const alertedToday: string[] = JSON.parse(localStorage.getItem(alertKey) || '[]')

    let alertedCount = 0

    for (const g of goals) {
      if (!g.due_date) continue
      const dueTime = new Date(g.due_date).getTime()
      const diffMs = dueTime - now
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

      // Prazo entre 0 e 3 dias restantes e ainda não alertado hoje
      if (diffDays >= 0 && diffDays <= 3 && !alertedToday.includes(g.id)) {
        await dispatchGoalNearDeadline(
          userId,
          g.title || g.description,
          diffDays,
          userEmail,
          userName,
        )
        alertedToday.push(g.id)
        alertedCount++
      }
    }

    if (alertedCount > 0) {
      localStorage.setItem(alertKey, JSON.stringify(alertedToday))
    }

    return alertedCount
  } catch (err) {
    console.debug('[checkStudentGoalsNearDeadline] Erro na varredura:', err)
    return 0
  }
}
