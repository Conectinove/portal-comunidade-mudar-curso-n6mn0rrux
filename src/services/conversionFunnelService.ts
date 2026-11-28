/**
 * Serviço do Funil de Conversão (dados reais, sem números simulados)
 * Fontes:
 * - central_post_events (event_type: view | read_complete | ad_click | product_click | checkout_open | checkout_purchase)
 * - crm_leads (por status/origem_canal)
 * - course_payments (status 'confirmed', soma amount)
 * Metas: sales_funnel_goals (period_month YYYY-MM)
 */
import pb from '@/lib/pocketbase/client'

export type ConversionFunnelPeriodDays = 7 | 30 | 90

/** Etapas do funil de conteúdo → produto → pagamento (eventos reais do portal) */
export const FUNNEL_EVENT_STAGES = [
  'view',
  'read_complete',
  'product_click',
  'checkout_open',
  'checkout_purchase',
] as const

export type FunnelEventType = (typeof FUNNEL_EVENT_STAGES)[number]

export interface FunnelStageMetric {
  type: FunnelEventType
  label: string
  description: string
  count: number
  /** % de conversão em relação à etapa anterior (etapa 1 = 100% da base) */
  stepConversionPct: number
  /** % de conversão em relação à primeira etapa */
  totalConversionPct: number
}

export interface ConversionFunnelReport {
  periodDays: ConversionFunnelPeriodDays
  periodStartIso: string
  /** Última data com eventos registrados (ou null se vazio) */
  latestEventAt: string | null
  /** Indica que a coleção de eventos não tem nenhum registro no período */
  hasEventData: boolean
  stages: FunnelStageMetric[]
  totalViews: number
  totalReadComplete: number
  totalAdClicks: number
  totalProductClicks: number
  totalCheckoutOpen: number
  totalCheckoutPurchase: number
  leads: {
    total: number
    byStatus: Record<string, number>
    byOrigem: Record<string, number>
    ganhos: number
    perdidos: number
  }
  payments: {
    totalRecords: number
    confirmedCount: number
    pendingCount: number
    confirmedAmount: number
    allAmount: number
  }
}

interface CountersResult {
  eventTypeCounts: Partial<Record<FunnelEventType, number>>
  adClicks: number
  latestEventAt: string | null
  hasAnyEventInPeriod: boolean
}

const STAGE_LABELS: Record<FunnelEventType, { label: string; description: string }> = {
  view: {
    label: 'Visualizações do post',
    description: 'Posts da Central abertos pelos visitantes',
  },
  read_complete: {
    label: 'Leitura completa',
    description: 'Visitantes que leram até o fim do conteúdo',
  },
  product_click: {
    label: 'Clique no produto',
    description: 'Cliques em blocos de produto ofertado nos posts',
  },
  checkout_open: {
    label: 'Checkout aberto',
    description: 'Visitantes que abriram a página de pagamento',
  },
  checkout_purchase: {
    label: 'Compra concluída',
    description: 'Pagamentos confirmados originados do conteúdo',
  },
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((part / total) * 1000) / 10
}

export function buildPeriodStartIso(days: ConversionFunnelPeriodDays): string {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

async function countEventTypes(periodStartIso: string): Promise<CountersResult> {
  const result: CountersResult = {
    eventTypeCounts: {},
    adClicks: 0,
    latestEventAt: null,
    hasAnyEventInPeriod: false,
  }
  let page = 1
  const perPage = 200
  // Paginação defensiva: a coleção cresce por evento de visita do conteúdo
  for (;;) {
    const res = await pb.collection('central_post_events').getList(page, perPage, {
      filter: `created >= "${periodStartIso}"`,
      sort: '-created',
      fields: 'id,event_type,channel,visitor_id,created,metadata.timestamp,post',
      requestKey: null,
    })
    for (const it of res.items) {
      result.hasAnyEventInPeriod = true
      if (!result.latestEventAt) result.latestEventAt = it.created
      const t = it.event_type as FunnelEventType
      result.eventTypeCounts[t] = (result.eventTypeCounts[t] || 0) + 1
      const raw = it.event_type as string
      if (raw === 'ad_click') result.adClicks++
    }
    if (res.items.length < perPage || page * perPage >= res.totalItems) break
    page++
  }
  return result
}

async function loadCrmLeads(periodStartIso: string): Promise<ConversionFunnelReport['leads']> {
  const leads: ConversionFunnelReport['leads'] = {
    total: 0,
    byStatus: {},
    byOrigem: {},
    ganhos: 0,
    perdidos: 0,
  }
  let page = 1
  const perPage = 200
  for (;;) {
    const res = await pb.collection('crm_leads').getList(page, perPage, {
      filter: `created >= "${periodStartIso}"`,
      sort: '-created',
      fields: 'id,status,origem_canal,valor_estimado,created',
      requestKey: null,
    })
    for (const it of res.items) {
      leads.total++
      const st = (it.status || 'sem_status') as string
      leads.byStatus[st] = (leads.byStatus[st] || 0) + 1
      const origem = (it.origem_canal || 'Não informada') as string
      leads.byOrigem[origem] = (leads.byOrigem[origem] || 0) + 1
      if (st === 'ganho') leads.ganhos++
      if (st === 'perdido') leads.perdidos++
    }
    if (res.items.length < perPage || page * perPage >= res.totalItems) break
    page++
  }
  return leads
}

async function loadPayments(periodStartIso: string): Promise<ConversionFunnelReport['payments']> {
  const payments: ConversionFunnelReport['payments'] = {
    totalRecords: 0,
    confirmedCount: 0,
    pendingCount: 0,
    confirmedAmount: 0,
    allAmount: 0,
  }
  let page = 1
  const perPage = 200
  for (;;) {
    const res = await pb.collection('course_payments').getList(page, perPage, {
      filter: `created >= "${periodStartIso}"`,
      sort: '-created',
      fields: 'id,status,amount,created',
      requestKey: null,
    })
    for (const it of res.items) {
      payments.totalRecords++
      const amount = Number(it.amount) || 0
      payments.allAmount += amount
      if (it.status === 'confirmed') {
        payments.confirmedCount++
        payments.confirmedAmount += amount
      } else if (it.status === 'pending') {
        payments.pendingCount++
      }
    }
    if (res.items.length < perPage || page * perPage >= res.totalItems) break
    page++
  }
  payments.confirmedAmount = Math.round(payments.confirmedAmount * 100) / 100
  payments.allAmount = Math.round(payments.allAmount * 100) / 100
  return payments
}

/** Agrega o funil completo no período informado (dados reais das 3 coleções) */
export async function getConversionFunnelReport(
  periodDays: ConversionFunnelPeriodDays = 30,
): Promise<ConversionFunnelReport> {
  const periodStartIso = buildPeriodStartIso(periodDays)
  const [events, leads, payments] = await Promise.all([
    countEventTypes(periodStartIso).catch((err) => {
      console.warn('[conversionFunnelService] Erro ao ler central_post_events:', err)
      return {
        eventTypeCounts: {},
        adClicks: 0,
        latestEventAt: null,
        hasAnyEventInPeriod: false,
      } as CountersResult
    }),
    loadCrmLeads(periodStartIso).catch((err) => {
      console.warn('[conversionFunnelService] Erro ao ler crm_leads:', err)
      return {
        total: 0,
        byStatus: {},
        byOrigem: {},
        ganhos: 0,
        perdidos: 0,
      } as ConversionFunnelReport['leads']
    }),
    loadPayments(periodStartIso).catch((err) => {
      console.warn('[conversionFunnelService] Erro ao ler course_payments:', err)
      return {
        totalRecords: 0,
        confirmedCount: 0,
        pendingCount: 0,
        confirmedAmount: 0,
        allAmount: 0,
      } as ConversionFunnelReport['payments']
    }),
  ])

  const views = events.eventTypeCounts.view || 0
  const readComplete = events.eventTypeCounts.read_complete || 0
  const productClicks = events.eventTypeCounts.product_click || 0
  const checkoutOpen = events.eventTypeCounts.checkout_open || 0
  const checkoutPurchase = events.eventTypeCounts.checkout_purchase || 0

  const counts: Record<FunnelEventType, number> = {
    view: views,
    read_complete: readComplete,
    product_click: productClicks,
    checkout_open: checkoutOpen,
    checkout_purchase: checkoutPurchase,
  }

  let previous = 0
  const stages: FunnelStageMetric[] = FUNNEL_EVENT_STAGES.map((type, idx) => {
    const count = counts[type]
    const stepConversionPct = idx === 0 ? (count > 0 ? 100 : 0) : pct(count, previous)
    const totalConversionPct = idx === 0 ? (count > 0 ? 100 : 0) : pct(count, counts.view)
    previous = count
    return {
      type,
      label: STAGE_LABELS[type].label,
      description: STAGE_LABELS[type].description,
      count,
      stepConversionPct,
      totalConversionPct,
    }
  })

  return {
    periodDays,
    periodStartIso,
    latestEventAt: events.latestEventAt,
    hasEventData: events.hasAnyEventInPeriod,
    stages,
    totalViews: views,
    totalReadComplete: readComplete,
    totalAdClicks: events.adClicks,
    totalProductClicks: productClicks,
    totalCheckoutOpen: checkoutOpen,
    totalCheckoutPurchase: checkoutPurchase,
    leads,
    payments,
  }
}

/** Realizados no formato esperado pelo AdminFunnelGoalsCard (metas do mês) */
export function getGoalActuals(report: ConversionFunnelReport) {
  return {
    views: report.totalViews,
    readComplete: report.totalReadComplete,
    productClicks: report.totalProductClicks,
    checkoutOpens: report.totalCheckoutOpen,
    purchases: report.totalCheckoutPurchase,
    revenue: report.payments.confirmedAmount,
  }
}

/** Realizados acumulados no MÊS corrente (para comparar com sales_funnel_goals) */
export async function getMonthToDateActuals(): Promise<{
  views: number
  readComplete: number
  productClicks: number
  checkoutOpens: number
  purchases: number
  revenue: number
}> {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  monthStart.setHours(0, 0, 0, 0)
  const startIso = monthStart.toISOString()

  const [events, revenue] = await Promise.all([
    countEventTypes(startIso).catch(() => ({ eventTypeCounts: {} }) as Partial<CountersResult>),
    loadPayments(startIso).catch(
      () =>
        ({
          confirmedAmount: 0,
        }) as ConversionFunnelReport['payments'],
    ),
  ])

  const c = events.eventTypeCounts || {}
  return {
    views: c.view || 0,
    readComplete: c.read_complete || 0,
    productClicks: c.product_click || 0,
    checkoutOpens: c.checkout_open || 0,
    purchases: c.checkout_purchase || 0,
    revenue: revenue.confirmedAmount,
  }
}
