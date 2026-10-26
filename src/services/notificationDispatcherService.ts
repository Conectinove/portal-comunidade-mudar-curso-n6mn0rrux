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
