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
