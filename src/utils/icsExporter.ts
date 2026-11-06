/**
 * Utilitário universal para exportação de eventos de calendário no formato .ics (iCalendar - RFC 5545).
 * Permite que qualquer aplicativo de calendário (Apple Calendar, Outlook, Google Calendar, Thunderbird, Samsung Calendar, etc.)
 * importe sessões de estudo, revisões e prazos de metas de alunos.
 */

export interface CalendarExportEvent {
  id: string
  title: string
  description?: string
  startDate: Date | string
  endDate?: Date | string
  durationMinutes?: number
  location?: string
  url?: string
  categories?: string[]
}

/**
 * Formata um objeto Date no padrão UTC iCalendar: YYYYMMDDTHHMMSSZ
 */
function formatIcsDate(dateInput: Date | string): string {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
  if (isNaN(d.getTime())) {
    const fallback = new Date()
    return fallback.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
  }
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z'
}

/**
 * Escapa caracteres reservados no formato iCalendar (quebras de linha, vírgulas, ponto e vírgula, barras invertidas)
 */
function escapeIcsText(text?: string): string {
  if (!text) return ''
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

/**
 * Gera o conteúdo no formato iCalendar (.ics) RFC 5545
 */
export function generateIcsCalendar(
  events: CalendarExportEvent[],
  calendarName = 'Mudar Curso - Agenda de Estudos',
): string {
  const nowStr = formatIcsDate(new Date())

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mudar Curso//Agenda e Metas do Aluno//PT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    'X-WR-TIMEZONE:America/Sao_Paulo',
  ]

  for (const ev of events) {
    const start = ev.startDate instanceof Date ? ev.startDate : new Date(ev.startDate)
    let end: Date

    if (ev.endDate) {
      end = ev.endDate instanceof Date ? ev.endDate : new Date(ev.endDate)
    } else {
      const dur = ev.durationMinutes || 45
      end = new Date(start.getTime() + dur * 60 * 1000)
    }

    const dtStart = formatIcsDate(start)
    const dtEnd = formatIcsDate(end)
    const uid = `${ev.id || 'event'}-${start.getTime()}@mudarcurso.com.br`

    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${uid}`)
    lines.push(`DTSTAMP:${nowStr}`)
    lines.push(`DTSTART:${dtStart}`)
    lines.push(`DTEND:${dtEnd}`)
    lines.push(`SUMMARY:${escapeIcsText(ev.title)}`)

    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(ev.description)}`)
    }
    if (ev.location) {
      lines.push(`LOCATION:${escapeIcsText(ev.location)}`)
    }
    if (ev.url) {
      lines.push(`URL:${ev.url}`)
    }
    if (ev.categories && ev.categories.length > 0) {
      lines.push(`CATEGORIES:${ev.categories.map((c) => escapeIcsText(c)).join(',')}`)
    }
    lines.push('STATUS:CONFIRMED')
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}

/**
 * Dispara o download de um arquivo .ics via Blob no navegador.
 * Aceita (events, filename, calendarName) ou (filename, events, calendarName) para flexibilidade.
 */
export function downloadIcsFile(
  arg1: CalendarExportEvent[] | string,
  arg2: string | CalendarExportEvent[],
  calendarName?: string,
): void {
  let events: CalendarExportEvent[]
  let filename: string

  if (Array.isArray(arg1)) {
    events = arg1
    filename = typeof arg2 === 'string' ? arg2 : 'eventos-estudo.ics'
  } else {
    filename = arg1
    events = Array.isArray(arg2) ? arg2 : []
  }

  const icsContent = generateIcsCalendar(events, calendarName)
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  const safeFilename = filename.toLowerCase().endsWith('.ics') ? filename : `${filename}.ics`

  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', safeFilename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Converte uma lista de metas do aluno (student_goals) em eventos de calendário exportáveis
 */
export function convertGoalsToIcsEvents(goals: any[]): CalendarExportEvent[] {
  const events: CalendarExportEvent[] = []

  for (const g of goals) {
    if (!g.due_date) continue
    const date = new Date(g.due_date)
    if (isNaN(date.getTime())) continue

    const title = `[Meta Mudar Curso] ${g.title || g.description || 'Prazo de Estudo'}`
    const descParts = [
      g.description ? `Objetivo: ${g.description}` : '',
      g.criteria ? `Critérios de Sucesso: ${g.criteria}` : '',
      g.target_metric ? `Métrica: ${g.target_metric} (Alvo: ${g.target_value ?? ''})` : '',
      `Status atual: ${g.status || 'planejada'}`,
      'Portal do Aluno Mudar Curso: https://mudarcurso.com.br/aluno',
    ].filter(Boolean)

    events.push({
      id: `goal-${g.id}`,
      title,
      description: descParts.join('\n\n'),
      startDate: date,
      durationMinutes: 30,
      categories: ['Metas', 'Mudar Curso', 'Estudos'],
    })
  }

  return events
}

/**
 * Converte uma única meta do aluno em evento de calendário exportável
 */
export function convertSingleGoalToIcsEvent(goal: any): CalendarExportEvent | null {
  if (!goal.due_date) return null
  const date = new Date(goal.due_date)
  if (isNaN(date.getTime())) return null

  const title = `[Meta] ${goal.title || goal.description || 'Prazo de Estudo'}`
  const descParts = [
    goal.description ? `Objetivo: ${goal.description}` : '',
    goal.criteria ? `Critérios de Sucesso: ${goal.criteria}` : '',
    goal.target_metric ? `Métrica: ${goal.target_metric} (Alvo: ${goal.target_value ?? ''})` : '',
    `Status atual: ${goal.status || 'planejada'}`,
    'Portal do Aluno Mudar Curso: https://mudarcurso.com.br/aluno',
  ].filter(Boolean)

  return {
    id: `goal-${goal.id}`,
    title,
    description: descParts.join('\n\n'),
    startDate: date,
    durationMinutes: 30,
    categories: ['Metas', 'Mudar Curso', 'Estudos'],
  }
}
