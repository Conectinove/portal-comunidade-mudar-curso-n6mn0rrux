import { execute } from '@/lib/skipConnectors'

export interface CalendarEventItem {
  id: string
  title: string
  start: string
  end?: string
  description?: string
  location?: string
  htmlLink?: string
  provider: 'google' | 'outlook'
}

/**
 * Lista próximos eventos do Google Calendar
 */
export async function listGoogleCalendarEvents(maxResults = 8): Promise<CalendarEventItem[]> {
  try {
    const timeMin = new Date().toISOString()
    const res = await execute('googlecalendar', 'GOOGLECALENDAR_LIST_EVENTS', {
      calendarId: 'primary',
      timeMin,
      singleEvents: true,
      orderBy: 'startTime',
      maxResults,
    })

    if (!res?.successful || !res?.data) {
      return []
    }

    const raw = res.data as any
    const items: any[] = Array.isArray(raw?.items)
      ? raw.items
      : Array.isArray(raw?.data?.items)
        ? raw.data.items
        : Array.isArray(raw?.response_data?.items)
          ? raw.response_data.items
          : []

    return items.map((it: any) => ({
      id: String(it?.id || Math.random()),
      title: String(it?.summary || it?.title || 'Sessão de Estudo'),
      start: String(it?.start?.dateTime || it?.start?.date || it?.start || ''),
      end: String(it?.end?.dateTime || it?.end?.date || it?.end || ''),
      description: it?.description ? String(it.description) : undefined,
      location: it?.location ? String(it.location) : undefined,
      htmlLink: it?.htmlLink ? String(it.htmlLink) : undefined,
      provider: 'google' as const,
    }))
  } catch (err) {
    console.warn('[calendarService] Erro ao listar Google Calendar:', err)
    return []
  }
}

/**
 * Cria evento no Google Calendar
 */
export async function createGoogleCalendarEvent(params: {
  title: string
  description: string
  startDateTime: string
  endDateTime: string
}): Promise<{ successful: boolean; error?: string; htmlLink?: string }> {
  try {
    const res = await execute('googlecalendar', 'GOOGLECALENDAR_CREATE_EVENT', {
      calendarId: 'primary',
      summary: params.title,
      description: params.description,
      start: {
        dateTime: params.startDateTime,
        timeZone: 'America/Sao_Paulo',
      },
      end: {
        dateTime: params.endDateTime,
        timeZone: 'America/Sao_Paulo',
      },
    })

    if (!res?.successful) {
      return {
        successful: false,
        error: String(res?.error || 'Não foi possível agendar no Google Agenda.'),
      }
    }

    const data = res.data as any
    const htmlLink = data?.htmlLink || data?.data?.htmlLink || data?.response_data?.htmlLink
    return { successful: true, htmlLink }
  } catch (err: any) {
    return { successful: false, error: err?.message || 'Erro inesperado no Google Calendar' }
  }
}

/**
 * Lista próximos eventos do Outlook Calendar
 */
export async function listOutlookCalendarEvents(top = 8): Promise<CalendarEventItem[]> {
  try {
    const res = await execute('outlook', 'OUTLOOK_LIST_EVENTS', {
      top,
      timezone: 'America/Sao_Paulo',
    })

    if (!res?.successful || !res?.data) {
      return []
    }

    const raw = res.data as any
    const items: any[] = Array.isArray(raw?.value)
      ? raw.value
      : Array.isArray(raw?.data?.value)
        ? raw.data.value
        : Array.isArray(raw?.response_data?.value)
          ? raw.response_data.value
          : Array.isArray(raw?.items)
            ? raw.items
            : []

    return items.map((it: any) => ({
      id: String(it?.id || Math.random()),
      title: String(it?.subject || it?.title || 'Sessão de Estudo'),
      start: String(it?.start?.dateTime || it?.start_datetime || it?.start || ''),
      end: String(it?.end?.dateTime || it?.end_datetime || it?.end || ''),
      description: it?.body?.content
        ? String(it.body.content)
        : it?.body
          ? String(it.body)
          : undefined,
      location: it?.location?.displayName ? String(it.location.displayName) : undefined,
      htmlLink: it?.webLink ? String(it.webLink) : undefined,
      provider: 'outlook' as const,
    }))
  } catch (err) {
    console.warn('[calendarService] Erro ao listar Outlook Calendar:', err)
    return []
  }
}

/**
 * Cria evento no Outlook Calendar
 */
export async function createOutlookCalendarEvent(params: {
  title: string
  description: string
  startDateTime: string
  endDateTime: string
}): Promise<{ successful: boolean; error?: string; htmlLink?: string }> {
  try {
    const res = await execute('outlook', 'OUTLOOK_CALENDAR_CREATE_EVENT', {
      subject: params.title,
      body: params.description,
      is_html: false,
      start_datetime: params.startDateTime,
      end_datetime: params.endDateTime,
      time_zone: 'America/Sao_Paulo',
    })

    if (!res?.successful) {
      return {
        successful: false,
        error: String(res?.error || 'Não foi possível agendar no Outlook Calendar.'),
      }
    }

    const data = res.data as any
    const htmlLink = data?.webLink || data?.data?.webLink || data?.response_data?.webLink
    return { successful: true, htmlLink }
  } catch (err: any) {
    return { successful: false, error: err?.message || 'Erro inesperado no Outlook Calendar' }
  }
}
