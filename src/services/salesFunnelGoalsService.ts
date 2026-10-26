/**
 * Serviço de Metas do Funil de Vendas (sales_funnel_goals)
 * Permite definir, consultar e calcular o atingimento de metas mensais por etapa:
 * - Visualizações
 * - Leituras Completas
 * - Cliques em Produto
 * - Aberturas de Checkout
 * - Cobranças Geradas
 * - Receita em R$
 */
import pb from '@/lib/pocketbase/client'

export interface SalesFunnelGoalRecord {
  id: string
  period_month: string // YYYY-MM
  target_views: number
  target_read_complete: number
  target_product_clicks: number
  target_checkout_opens: number
  target_purchases: number
  target_revenue_brl: number
  notes?: string
  created?: string
  updated?: string
}

export interface GoalProgressItem {
  key: 'views' | 'read_complete' | 'product_clicks' | 'checkout_opens' | 'purchases' | 'revenue'
  label: string
  target: number
  actual: number
  percentage: number
  projectedMonthEnd: number
  statusColor: 'green' | 'amber' | 'red'
  isCurrency?: boolean
}

export interface SalesFunnelGoalProgress {
  periodMonth: string
  daysPassed: number
  daysInMonth: number
  items: GoalProgressItem[]
  goalRecord: SalesFunnelGoalRecord | null
}

export function getCurrentMonthPeriod(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export async function getFunnelGoal(periodMonth?: string): Promise<SalesFunnelGoalRecord | null> {
  const targetMonth = periodMonth || getCurrentMonthPeriod()
  try {
    const records = await pb.collection('sales_funnel_goals').getList(1, 1, {
      filter: `period_month = "${targetMonth}"`,
      requestKey: null,
    })
    if (records.items.length > 0) {
      const it = records.items[0]
      return {
        id: it.id,
        period_month: it.period_month,
        target_views: Number(it.target_views) || 0,
        target_read_complete: Number(it.target_read_complete) || 0,
        target_product_clicks: Number(it.target_product_clicks) || 0,
        target_checkout_opens: Number(it.target_checkout_opens) || 0,
        target_purchases: Number(it.target_purchases) || 0,
        target_revenue_brl: Number(it.target_revenue_brl) || 0,
        notes: it.notes || '',
        created: it.created,
        updated: it.updated,
      }
    }
    return null
  } catch (err) {
    console.warn('[salesFunnelGoalsService] Erro ao buscar meta:', err)
    return null
  }
}

export async function saveFunnelGoal(
  data: Partial<SalesFunnelGoalRecord> & { period_month: string },
): Promise<SalesFunnelGoalRecord> {
  const existing = await getFunnelGoal(data.period_month)
  const payload = {
    period_month: data.period_month,
    target_views: Number(data.target_views) || 0,
    target_read_complete: Number(data.target_read_complete) || 0,
    target_product_clicks: Number(data.target_product_clicks) || 0,
    target_checkout_opens: Number(data.target_checkout_opens) || 0,
    target_purchases: Number(data.target_purchases) || 0,
    target_revenue_brl: Number(data.target_revenue_brl) || 0,
    notes: data.notes || '',
  }

  if (existing) {
    const updated = await pb.collection('sales_funnel_goals').update(existing.id, payload)
    return {
      id: updated.id,
      period_month: updated.period_month,
      target_views: Number(updated.target_views) || 0,
      target_read_complete: Number(updated.target_read_complete) || 0,
      target_product_clicks: Number(updated.target_product_clicks) || 0,
      target_checkout_opens: Number(updated.target_checkout_opens) || 0,
      target_purchases: Number(updated.target_purchases) || 0,
      target_revenue_brl: Number(updated.target_revenue_brl) || 0,
      notes: updated.notes || '',
      created: updated.created,
      updated: updated.updated,
    }
  }

  const created = await pb.collection('sales_funnel_goals').create(payload)
  return {
    id: created.id,
    period_month: created.period_month,
    target_views: Number(created.target_views) || 0,
    target_read_complete: Number(created.target_read_complete) || 0,
    target_product_clicks: Number(created.target_product_clicks) || 0,
    target_checkout_opens: Number(created.target_checkout_opens) || 0,
    target_purchases: Number(created.target_purchases) || 0,
    target_revenue_brl: Number(created.target_revenue_brl) || 0,
    notes: created.notes || '',
    created: created.created,
    updated: created.updated,
  }
}

/**
 * Calcula o progresso, % e projeção de fim de mês baseado no ritmo diário atual
 */
export function calculateGoalProgress(
  goal: SalesFunnelGoalRecord | null,
  actuals: {
    views: number
    readComplete: number
    productClicks: number
    checkoutOpens: number
    purchases: number
    revenue: number
  },
  periodMonth?: string,
): SalesFunnelGoalProgress {
  const currentPeriod = periodMonth || getCurrentMonthPeriod()
  const now = new Date()
  const [yearStr, monthStr] = currentPeriod.split('-')
  const year = parseInt(yearStr, 10) || now.getFullYear()
  const month = parseInt(monthStr, 10) || now.getMonth() + 1

  // Número total de dias no mês
  const daysInMonth = new Date(year, month, 0).getDate()
  // Dias já decorridos no mês
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1
  const daysPassed = isCurrentMonth ? Math.max(1, now.getDate()) : daysInMonth

  function buildItem(
    key: GoalProgressItem['key'],
    label: string,
    target: number,
    actual: number,
    isCurrency = false,
  ): GoalProgressItem {
    const percentage = target > 0 ? Math.round((actual / target) * 100) : 0
    const dailyRate = actual / daysPassed
    const projectedMonthEnd = Math.round(dailyRate * daysInMonth)

    let statusColor: 'green' | 'amber' | 'red' = 'red'
    if (percentage >= 100) {
      statusColor = 'green'
    } else if (percentage >= 70) {
      statusColor = 'amber'
    } else {
      statusColor = 'red'
    }

    return {
      key,
      label,
      target,
      actual,
      percentage,
      projectedMonthEnd,
      statusColor,
      isCurrency,
    }
  }

  const items: GoalProgressItem[] = [
    buildItem('views', 'Visualizações', goal?.target_views || 0, actuals.views),
    buildItem(
      'read_complete',
      'Leitura Completa',
      goal?.target_read_complete || 0,
      actuals.readComplete,
    ),
    buildItem(
      'product_clicks',
      'Cliques no Produto',
      goal?.target_product_clicks || 0,
      actuals.productClicks,
    ),
    buildItem(
      'checkout_opens',
      'Checkouts Abertos',
      goal?.target_checkout_opens || 0,
      actuals.checkoutOpens,
    ),
    buildItem('purchases', 'Cobranças Geradas', goal?.target_purchases || 0, actuals.purchases),
    buildItem('revenue', 'Receita Estimada', goal?.target_revenue_brl || 0, actuals.revenue, true),
  ]

  return {
    periodMonth: currentPeriod,
    daysPassed,
    daysInMonth,
    items,
    goalRecord: goal,
  }
}
