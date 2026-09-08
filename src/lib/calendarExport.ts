import type { CalendarUnifiedItem } from '@/types/community'

/**
 * Utilitários para sincronização e exportação de eventos do calendário:
 * 1. Link para "Adicionar ao Google Calendar" (render?action=TEMPLATE)
 * 2. Geração de arquivo .ics padrão iCalendar (RFC 5545) para download de evento individual ou do mês
 */

// Formata data para o padrão UTC do iCalendar: YYYYMMDDTHHmmssZ
export function formatIcsDate(dateInput: string | Date): string {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
  if (isNaN(d.getTime())) {
    const fallback = new Date()
    return fallback
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d{3}/, '')
  }
  return d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')
}

// Escapa caracteres especiais em texto de acordo com a especificação RFC 5545
export function escapeIcsText(text: string): string {
  if (!text) return ''
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

// Gera a URL do Google Calendar com todos os parâmetros preenchidos
export function buildGoogleCalendarUrl(item: CalendarUnifiedItem): string {
  const startDate = new Date(item.date)
  const isInvalidDate = isNaN(startDate.getTime())
  const validStart = isInvalidDate ? new Date() : startDate

  // Se tiver data de término usa, se não calcula 1h para eventos e prazos
  let validEnd: Date
  if (item.endDate) {
    const end = new Date(item.endDate)
    validEnd = isNaN(end.getTime()) ? new Date(validStart.getTime() + 60 * 60 * 1000) : end
  } else {
    validEnd = new Date(validStart.getTime() + 60 * 60 * 1000)
  }

  const startUtc = formatIcsDate(validStart)
  const endUtc = formatIcsDate(validEnd)

  const details = [
    item.description || '',
    '',
    `Categoria: ${item.badgeText || item.type}`,
    'Comunidade MudarCurso · Planner 360',
    'Acesse em: https://www.mudarcurso.com.br/comunidade/calendario',
  ]
    .filter(Boolean)
    .join('\n')

  const location = 'Plataforma Online MudarCurso · https://www.mudarcurso.com.br'

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: item.title,
    dates: `${startUtc}/${endUtc}`,
    details,
    location,
  })

  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

// Gera o conteúdo completo de um arquivo .ics (RFC 5545) compatível com Google Calendar, Apple Calendar, Outlook
export function generateIcsContent(
  items: CalendarUnifiedItem[],
  calendarName = 'Comunidade MudarCurso - Planner 360',
): string {
  const nowUtc = formatIcsDate(new Date())

  const vEvents = items.map((item) => {
    const startDate = new Date(item.date)
    const validStart = isNaN(startDate.getTime()) ? new Date() : startDate

    let validEnd: Date
    if (item.endDate) {
      const end = new Date(item.endDate)
      validEnd = isNaN(end.getTime()) ? new Date(validStart.getTime() + 60 * 60 * 1000) : end
    } else {
      validEnd = new Date(validStart.getTime() + 60 * 60 * 1000)
    }

    const dtStart = formatIcsDate(validStart)
    const dtEnd = formatIcsDate(validEnd)
    const uid = `${item.id.replace(/[^a-zA-Z0-9-]/g, '')}-${dtStart}@mudarcurso.com.br`

    const summary = escapeIcsText(item.title)
    const descriptionText = [
      item.description || '',
      `Tipo: ${item.badgeText || item.type}`,
      'Plataforma: Comunidade MudarCurso Planner 360',
      'Link: https://www.mudarcurso.com.br/comunidade/calendario',
    ]
      .filter(Boolean)
      .join('\n')

    const description = escapeIcsText(descriptionText)
    const location = escapeIcsText('Comunidade MudarCurso · Online')

    return [
      'BEGIN:VEVENT',
      `UID:${uid}`,
      `DTSTAMP:${nowUtc}`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${summary}`,
      `DESCRIPTION:${description}`,
      `LOCATION:${location}`,
      'STATUS:CONFIRMED',
      'TRANSP:OPAQUE',
      'END:VEVENT',
    ].join('\r\n')
  })

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MudarCurso//Planner 360//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${calendarName}`,
    'X-WR-TIMEZONE:America/Sao_Paulo',
    ...vEvents,
    'END:VCALENDAR',
  ]

  return lines.join('\r\n')
}

// Dispara o download de um arquivo .ics no navegador
export function downloadIcsFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', filename.endsWith('.ics') ? filename : `${filename}.ics`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
