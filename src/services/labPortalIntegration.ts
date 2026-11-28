// src/services/labPortalIntegration.ts
// FRENTE 2 — Conexão do Typing Lab com os outros bancos do portal.
// Agrega dados de course_payments (matrículas/vendas), crm_leads (leads) e
// central_post_events (eventos do feed) para o Dashboard Admin do lab.
// Cada consulta é independente: falha em uma coleção não zera as demais.
// Consultas sempre com try/catch por coleção para nunca derrubar o painel.

import pb from '@/lib/pocketbase/client'

export interface PortalLabMetrics {
  payments: number
  paymentsSum: number
  leads: number
  centralEvents: number
  errors: string[]
}

export interface PortalCohortRow {
  label: string
  labSessions: number
  portalPayments: number
  portalLeads: number
  centralEvents: number
}

function cutoffIso(days: number) {
  const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
  return d.toISOString().replace('T', ' ')
}

/** Conta registros de uma coleção com filtro opcional; 0 em caso de falha. */
async function safeCount(collection: string, filter: string, errors: string[]): Promise<number> {
  try {
    const list = await pb.collection(collection).getList(1, 1, { filter })
    return list.totalItems
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    errors.push(`${collection}: ${msg}`)
    return 0
  }
}

/** Busca até 200 registros de uma coleção (para export CSV); lista vazia em falha. */
async function safeList<T>(collection: string, filter: string, errors: string[]): Promise<T[]> {
  try {
    const list = await pb.collection(collection).getList(1, 200, {
      filter,
      sort: '-created',
    })
    return list.items as unknown as T[]
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err)
    errors.push(`${collection}: ${msg}`)
    return []
  }
}

/** Agrega os dados do portal para o período (em dias) do dashboard admin do lab. */
export async function fetchPortalLabMetrics(days = 30): Promise<PortalLabMetrics> {
  const errors: string[] = []
  const since = `created >= "${cutoffIso(days)}"`

  const [payments, paymentsList, leads, centralEvents] = await Promise.all([
    safeCount('course_payments', since, errors),
    safeList<{ amount?: number | string }>('course_payments', since, errors),
    safeCount('crm_leads', since, errors),
    safeCount('central_post_events', since, errors),
  ])

  const paymentsSum = paymentsList.reduce((acc, r) => {
    const n = typeof r.amount === 'string' ? parseFloat(r.amount) : (r.amount ?? 0)
    return acc + (Number.isFinite(n) ? n : 0)
  }, 0)

  return { payments, paymentsSum, leads, centralEvents, errors }
}

/** Linhas para a exportação CSV cruzando lab × portal. */
export async function fetchPortalLabCsvRows(days = 30): Promise<{
  rows: PortalCohortRow[]
  errors: string[]
}> {
  const errors: string[] = []
  const since = `created >= "${cutoffIso(days)}"`

  const [payments, leads, centralEvents] = await Promise.all([
    safeCount('course_payments', since, errors),
    safeCount('crm_leads', since, errors),
    safeCount('central_post_events', since, errors),
  ])

  return {
    rows: [
      {
        label: 'Portal (total no período)',
        labSessions: 0,
        portalPayments: payments,
        portalLeads: leads,
        centralEvents,
      },
    ],
    errors,
  }
}

export interface PortalUpcomingEvent {
  id: string
  title: string
  date: string // ISO
  type: string
  description: string
  attendeeCount: number
  isAttending: boolean
  source: 'events' | 'community_events'
}

export interface PortalOfficialCourse {
  id: string
  title: string
  slug: string
  category: string
  level: string
  price: number
  cover: string
}

/**
 * Próximos eventos do aluno — coleções reais do portal:
 * - `events` (campos date/type/attendees)
 * - `community_events` (campos event_date/status/attendee_ids)
 * Fallback silencioso: cada fonte é independente; falha não derruba o card.
 */
export async function fetchUpcomingEvents(
  userId?: string,
  limit = 4,
): Promise<{ events: PortalUpcomingEvent[]; errors: string[] }> {
  const errors: string[] = []
  const nowIso = new Date().toISOString().replace('T', ' ')

  const results = await Promise.all([
    (async (): Promise<PortalUpcomingEvent[]> => {
      try {
        const list = await pb.collection('events').getList(1, limit, {
          filter: `date >= "${nowIso}"`,
          sort: 'date',
        })
        return list.items.map((e: Record<string, unknown>) => {
          const attendees = Array.isArray(e.attendees) ? (e.attendees as string[]) : []
          return {
            id: String(e.id),
            title: String(e.title || 'Evento'),
            date: String(e.date || ''),
            type: String(e.type || 'Evento'),
            description: String(e.description || ''),
            attendeeCount: attendees.length,
            isAttending: !!userId && attendees.includes(userId),
            source: 'events' as const,
          }
        })
      } catch (err: unknown) {
        errors.push(`events: ${err instanceof Error ? err.message : String(err)}`)
        return []
      }
    })(),
    (async (): Promise<PortalUpcomingEvent[]> => {
      try {
        const list = await pb.collection('community_events').getList(1, limit, {
          filter: `event_date >= "${nowIso}" && status = "upcoming"`,
          sort: 'event_date',
        })
        return list.items.map((e: Record<string, unknown>) => {
          const attendees = Array.isArray(e.attendee_ids) ? (e.attendee_ids as string[]) : []
          return {
            id: String(e.id),
            title: String(e.title || 'Evento'),
            date: String(e.event_date || ''),
            type: 'Comunidade',
            description: String(e.description || ''),
            attendeeCount: attendees.length,
            isAttending: !!userId && attendees.includes(userId),
            source: 'community_events' as const,
          }
        })
      } catch (err: unknown) {
        errors.push(`community_events: ${err instanceof Error ? err.message : String(err)}`)
        return []
      }
    })(),
  ])

  const merged = [...results[0], ...results[1]]
    .filter((e) => e.date)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, limit)

  return { events: merged, errors }
}

/** Cursos oficiais publicados do catálogo (para sugestões no portal do aluno). */
export async function fetchOfficialCourses(limit = 4): Promise<{
  courses: PortalOfficialCourse[]
  errors: string[]
}> {
  const errors: string[] = []
  try {
    const list = await pb.collection('courses').getList(1, limit, {
      filter: 'is_published = true',
      sort: '-created',
      fields: 'id,title,slug,category,level,price,course_cover',
    })
    return {
      courses: list.items.map((c: Record<string, unknown>) => ({
        id: String(c.id),
        title: String(c.title || 'Curso'),
        slug: String(c.slug || ''),
        category: String(c.category || ''),
        level: String(c.level || ''),
        price: Number(c.price) || 0,
        cover: String(c.course_cover || ''),
      })),
      errors,
    }
  } catch (err: unknown) {
    errors.push(`courses: ${err instanceof Error ? err.message : String(err)}`)
    return { courses: [], errors }
  }
}

/** Monta o CSV com os cruzamentos lab × portal. */
export function buildLabPortalCsv(
  sessionsCount: number,
  avgWpm: number,
  portal: PortalLabMetrics,
): string {
  const header =
    'Origem,Sessões válidas no lab,WPM médio,Matrículas pagas,Leads CRM,Eventos do feed'
  const line = [
    `Lab × Portal (${portal.payments + portal.leads + portal.centralEvents} registros no portal)`,
    sessionsCount,
    avgWpm,
    portal.payments,
    portal.leads,
    portal.centralEvents,
  ].join(',')
  const money = `Receita no período (R$),${portal.paymentsSum.toFixed(2)}`
  return [header, line, money].join('\n')
}
