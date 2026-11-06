/**
 * Serviço de Logs e Despacho de Notificações
 * Conecta com a coleção 'notification_logs' e endpoints do backend.
 */
import pb from '@/lib/pocketbase/client'

export interface NotificationLogItem {
  id: string
  user?: string
  channel: 'portal' | 'push' | 'email' | 'whatsapp' | 'crm'
  event_type: string
  recipient_masked: string
  status: 'success' | 'error' | 'skipped'
  status_code?: number
  title?: string
  message_snippet?: string
  error_message?: string
  opened_at?: string | null
  metadata?: Record<string, any>
  created: string
  updated?: string
}

export interface NotificationOverviewResponse {
  kpis: {
    total_today: number
    success: number
    error: number
    skipped: number
  }
  channels: {
    portal: { active: boolean; name: string }
    push?: { active: boolean; name: string; subscribers_count?: number }
    email: { active: boolean; name: string }
    whatsapp: {
      active: boolean
      gate_enabled: boolean
      custom_webhook_url: string
      name: string
    }
  }
}

export type DispatchChannel = 'portal' | 'push' | 'email' | 'whatsapp' | 'crm'

export interface DispatchNotificationParams {
  eventType: string
  title: string
  message: string
  userId?: string
  contact?: {
    email?: string
    phone?: string
    name?: string
  }
  payload?: Record<string, any>
  channels?: DispatchChannel[]
}

/**
 * Registra diretamente uma tentativa na coleção notification_logs
 */
export async function recordNotificationLogDirect(data: {
  channel: 'email' | 'whatsapp' | 'browser' | 'portal'
  event_type: string
  status: 'success' | 'error' | 'skipped'
  title: string
  recipient_masked?: string
  user_id?: string
  error_message?: string
  payload?: any
}): Promise<string | null> {
  try {
    const record = await pb.collection('notification_logs').create({
      channel: data.channel,
      event_type: data.event_type,
      status: data.status,
      title: data.title,
      recipient_masked: data.recipient_masked || 'destinatario',
      user: data.user_id || null,
      error_message: data.error_message || '',
      payload: data.payload || {},
    })
    return record.id || null
  } catch (err) {
    console.debug('[recordNotificationLogDirect] Falha ao gravar log:', err)
    return null
  }
}

export interface DispatchNotificationPayload {
  user_id?: string
  event_type: string
  title: string
  message: string
  data?: Record<string, any>
  test_channel?: 'portal' | 'push' | 'email' | 'whatsapp'
  test_email?: string
  test_phone?: string
  test_name?: string
}

/**
 * Busca KPIs do dia e estado dos canais
 */
export async function getNotificationsOverview(): Promise<NotificationOverviewResponse> {
  try {
    const res = await pb.send<NotificationOverviewResponse>('/backend/v1/notifications/overview', {
      method: 'GET',
      requestKey: null,
    })
    return res
  } catch (err) {
    console.warn('[notificationsService] Erro ao buscar overview de notificações:', err)
    // Fallback lendo diretamente da coleção
    const todayStr = new Date().toISOString().slice(0, 10)
    let success = 0
    let error = 0
    let skipped = 0
    let total = 0
    try {
      const records = await pb.collection('notification_logs').getList(1, 100, {
        filter: `created >= "${todayStr} 00:00:00"`,
        requestKey: null,
      })
      total = records.totalItems
      records.items.forEach((item: any) => {
        if (item.status === 'success') success++
        else if (item.status === 'error') error++
        else if (item.status === 'skipped') skipped++
      })
    } catch {
      /* intentionally ignored */
    }

    return {
      kpis: {
        total_today: total,
        success,
        error,
        skipped,
      },
      channels: {
        portal: { active: true, name: 'Portal da Comunidade' },
        push: { active: true, name: 'Notificações Push' },
        email: { active: false, name: 'E-mail Marketing' },
        whatsapp: {
          active: false,
          gate_enabled: false,
          custom_webhook_url: 'Pendente',
          name: 'WhatsApp via Suri AI',
        },
      },
    }
  }
}

/**
 * Dispara notificação manual ou teste
 */
export async function dispatchNotificationTest(
  payload: DispatchNotificationPayload,
): Promise<{ success: boolean; message: string; outcome?: any }> {
  return await pb.send('/backend/v1/notifications/dispatch', {
    method: 'POST',
    body: payload,
    requestKey: null,
  })
}

/**
 * Despacha notificação para múltiplos canais (e-mail, whatsapp, portal, push)
 */
export async function dispatchNotification(
  params: DispatchNotificationParams,
): Promise<{ success: boolean; message?: string }> {
  try {
    let targetEmail = params.contact?.email
    let targetName = params.contact?.name

    // Se for evento administrativo e não houver destinatário, usa o admin_master_email
    if (
      !targetEmail &&
      (params.eventType.startsWith('admin_') ||
        params.eventType.includes('resumo') ||
        params.eventType.includes('alerta_sistema') ||
        params.eventType.includes('system_alert'))
    ) {
      try {
        const adminRec = await pb
          .collection('app_settings')
          .getFirstListItem('key = "admin_master_email"', { requestKey: null })
        if (adminRec?.value_text?.trim()) {
          targetEmail = adminRec.value_text.trim()
          if (!targetName) targetName = 'Otaviano (Admin Master)'
        }
      } catch {
        /* ignore */
      }
    }

    const payload: DispatchNotificationPayload = {
      user_id: params.userId,
      event_type: params.eventType,
      title: params.title,
      message: params.message,
      data: params.payload,
      test_email: targetEmail,
      test_phone: params.contact?.phone,
      test_name: targetName,
    }

    const firstChannel = params.channels?.[0]
    if (firstChannel && ['portal', 'push', 'email', 'whatsapp'].includes(firstChannel)) {
      payload.test_channel = firstChannel as 'portal' | 'push' | 'email' | 'whatsapp'
    }

    const res = await dispatchNotificationTest(payload).catch((err) => {
      console.debug('[dispatchNotification] Endpoint remoto não respondeu:', err)
      return { success: false, message: String(err) }
    })
    return res
  } catch (err: any) {
    return { success: false, message: err?.message || 'Falha ao despachar notificação' }
  }
}

/**
 * Lista histórico de logs de notificações com filtros e paginação
 */
export async function listNotificationLogs(params?: {
  page?: number
  perPage?: number
  channel?: string
  status?: string
  search?: string
}): Promise<{ items: NotificationLogItem[]; totalItems: number }> {
  const page = params?.page || 1
  const perPage = params?.perPage || 30
  const filterParts: string[] = []

  if (params?.channel && params.channel !== 'todos') {
    filterParts.push(`channel = "${params.channel}"`)
  }
  if (params?.status && params.status !== 'todos') {
    filterParts.push(`status = "${params.status}"`)
  }
  if (params?.search && params.search.trim()) {
    const s = params.search.trim().replace(/"/g, '\\"')
    filterParts.push(`(title ~ "${s}" || event_type ~ "${s}" || recipient_masked ~ "${s}")`)
  }

  const filter = filterParts.join(' && ')

  try {
    const result = await pb
      .collection('notification_logs')
      .getList<NotificationLogItem>(page, perPage, {
        filter: filter || undefined,
        sort: '-created',
        requestKey: null,
      })
    return {
      items: result.items,
      totalItems: result.totalItems,
    }
  } catch (err) {
    console.error('[notificationsService] Erro ao listar notification_logs:', err)
    return { items: [], totalItems: 0 }
  }
}
