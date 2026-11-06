// src/services/editorCalendarService.ts
// Serviço de integração com o Google Agenda usando skipConnectors (googlecalendar)
// Cada usuário conecta sua própria conta do Google Calendar.

import pb from '@/lib/pocketbase/client'
import { execute, listConnectors, type ConnectorState } from '@/lib/skipConnectors'

export interface CalendarEventItem {
  id: string
  summary: string
  description?: string
  start: string
  end?: string
  location?: string
  htmlLink?: string
}

export interface ListCalendarEventsResult {
  connected: boolean
  events: CalendarEventItem[]
  error?: string
}

export interface CreateReviewEventParams {
  title: string
  startDateTime: string // ISO string ex: 2026-11-05T14:30:00
  durationMinutes?: number
  documentLink: string
  descriptionExtra?: string
}

export interface CreateReviewEventResult {
  success: boolean
  notConnected?: boolean
  error?: string
  event?: CalendarEventItem
  crmStatus?: {
    success: boolean
    warning?: string
  }
}

export interface CreateStudyReminderParams {
  title: string
  startDateTime: string
  durationMinutes?: number
  descriptionExtra?: string
  courseOrTopic?: string
}

export async function createCalendarEvent(
  params: CreateStudyReminderParams,
): Promise<{
  success: boolean
  notConnected?: boolean
  error?: string
  event?: CalendarEventItem
}> {
  try {
    const isConnected = await checkGoogleCalendarConnected()
    if (!isConnected) {
      return { success: false, notConnected: true, error: 'Conta do Google Agenda não conectada.' }
    }

    const start = new Date(params.startDateTime)
    if (isNaN(start.getTime())) {
      return { success: false, error: 'Data e hora inválidas.' }
    }

    const duration = params.durationMinutes || 60
    const end = new Date(start.getTime() + duration * 60 * 1000)

    const summary = `Estudo: ${params.title}`
    const description = [
      `Lembrete de estudo agendado pelo Portal Comunidade MudarCurso.`,
      params.courseOrTopic ? `📚 Tópico/Curso: ${params.courseOrTopic}` : '',
      params.descriptionExtra ? `📝 Observações: ${params.descriptionExtra}` : '',
      `🔗 Acesse: ${window.location.origin}/aluno`,
    ]
      .filter(Boolean)
      .join('\n')

    const res = await execute('GOOGLECALENDAR_CREATE_EVENT', {
      calendar_id: 'primary',
      summary,
      description,
      start_datetime: start.toISOString(),
      end_datetime: end.toISOString(),
    })

    if (!res.successful) {
      return {
        success: false,
        error: res.error || 'O Google Agenda recusou a criação do evento.',
      }
    }

    const eventData = (res.data as any)?.response_data || (res.data as any) || {}

    return {
      success: true,
      event: {
        id: String(eventData.id || 'created'),
        summary,
        description,
        start: start.toISOString(),
        end: end.toISOString(),
        htmlLink: eventData.htmlLink,
      },
    }
  } catch (err: any) {
    console.warn('[editorCalendarService] Erro ao criar evento de estudo:', err)
    return {
      success: false,
      error: err?.message || 'Falha inesperada ao agendar no Google Agenda.',
    }
  }
}

/**
 * Verifica se o conector googlecalendar está conectado para o usuário logado.
 */
export async function checkGoogleCalendarConnected(): Promise<boolean> {
  try {
    const list = await listConnectors()
    const item = list.find((c) => c.toolkit === 'googlecalendar')
    return item?.status === 'connected'
  } catch (err) {
    console.warn('[editorCalendarService] Erro ao listar conectores:', err)
    return false
  }
}

/**
 * Lista os próximos compromissos da agenda primária do usuário conectado.
 */
export async function listUpcomingCalendarEvents(
  maxResults = 10,
): Promise<ListCalendarEventsResult> {
  try {
    const isConnected = await checkGoogleCalendarConnected()
    if (!isConnected) {
      return { connected: false, events: [] }
    }

    const now = new Date()
    const timeMin = now.toISOString()

    const res = await execute('GOOGLECALENDAR_EVENTS_LIST', {
      calendarId: 'primary',
      timeMin,
      singleEvents: true,
      orderBy: 'startTime',
      maxResults,
    })

    if (!res.successful) {
      return {
        connected: true,
        events: [],
        error: res.error || 'Não foi possível consultar os eventos do Google Agenda.',
      }
    }

    const data = res.data as any
    const rawItems: any[] = Array.isArray(data?.items)
      ? data.items
      : Array.isArray(data?.data?.items)
        ? data.data.items
        : Array.isArray(data?.event_data?.items)
          ? data.event_data.items
          : Array.isArray(data?.response_data?.items)
            ? data.response_data.items
            : []

    const events: CalendarEventItem[] = rawItems.map((item) => {
      const startStr =
        item.start?.dateTime || item.start?.date || item.start || new Date().toISOString()
      const endStr = item.end?.dateTime || item.end?.date || item.end || undefined
      return {
        id: String(item.id || Math.random().toString(36).substring(2)),
        summary: String(item.summary || item.title || '(Sem título)'),
        description: item.description ? String(item.description) : undefined,
        start: String(startStr),
        end: endStr ? String(endStr) : undefined,
        location: item.location ? String(item.location) : undefined,
        htmlLink: item.htmlLink ? String(item.htmlLink) : undefined,
      }
    })

    return { connected: true, events }
  } catch (err: any) {
    console.warn('[editorCalendarService] Falha ao listar eventos:', err)
    return {
      connected: false,
      events: [],
      error: err?.message || 'Erro inesperado ao consultar a agenda.',
    }
  }
}

/**
 * Cria um evento de revisão do documento no Google Calendar do usuário.
 */
export async function scheduleDocumentReviewEvent(
  params: CreateReviewEventParams,
): Promise<CreateReviewEventResult> {
  try {
    const isConnected = await checkGoogleCalendarConnected()
    if (!isConnected) {
      return { success: false, notConnected: true, error: 'Conta do Google Agenda não conectada.' }
    }

    const start = new Date(params.startDateTime)
    if (isNaN(start.getTime())) {
      return { success: false, error: 'Data/hora de início inválida.' }
    }

    const duration = params.durationMinutes || 60
    const end = new Date(start.getTime() + duration * 60 * 1000)

    const summary = `Revisão do documento: ${params.title || 'Documento CtLabs'}`
    const description = [
      `Sessão de revisão agendada pelo Editor Avançado do Portal MudarCurso.`,
      `📄 Documento: ${params.title || 'Sem título'}`,
      `🔗 Link de acesso: ${params.documentLink}`,
      params.descriptionExtra ? `\nObservações:\n${params.descriptionExtra}` : '',
    ]
      .filter(Boolean)
      .join('\n')

    const res = await execute('GOOGLECALENDAR_CREATE_EVENT', {
      calendar_id: 'primary',
      summary,
      description,
      start_datetime: start.toISOString(),
      end_datetime: end.toISOString(),
      location: params.documentLink,
    })

    if (!res.successful) {
      return {
        success: false,
        error: res.error || 'O Google Agenda recusou a criação do evento.',
      }
    }

    const eventData = (res.data as any)?.response_data || (res.data as any) || {}

    // Envio do agendamento para o CRM via webhook configurado em app_settings
    let crmStatus: { success: boolean; warning?: string } | undefined = undefined
    try {
      const settingsRec = await pb
        .collection('app_settings')
        .getFirstListItem('key = "crm_webhook_url"')
        .catch(() => null)
      const crmWebhookUrl = (settingsRec?.value || '').trim()

      if (!crmWebhookUrl || crmWebhookUrl.toLowerCase().includes('exemplo')) {
        crmStatus = {
          success: false,
          warning: 'Configure a URL do CRM em Admin > Integrações',
        }
      } else {
        await fetch(crmWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: 'document_review_scheduled',
            title: params.title,
            startDateTime: start.toISOString(),
            durationMinutes: duration,
            documentLink: params.documentLink,
            scheduledAt: new Date().toISOString(),
          }),
        })
        crmStatus = { success: true }
      }
    } catch (crmErr) {
      console.warn('[editorCalendarService] Falha ao enviar para o CRM:', crmErr)
      crmStatus = {
        success: false,
        warning: 'Configure a URL do CRM em Admin > Integrações',
      }
    }

    return {
      success: true,
      event: {
        id: String(eventData.id || 'created'),
        summary,
        description,
        start: start.toISOString(),
        end: end.toISOString(),
        htmlLink: eventData.htmlLink,
      },
      crmStatus,
    }
  } catch (err: any) {
    console.warn('[editorCalendarService] Erro ao criar evento de revisão:', err)
    return {
      success: false,
      error: err?.message || 'Falha inesperada ao agendar no Google Agenda.',
    }
  }
}
