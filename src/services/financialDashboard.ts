// Serviço do Dashboard Financeiro (/gestao) — FRENTE 3
// Fonte primária: agregação SERVIDOR-side (hook financial_dashboard.js, rota
// GET /backend/v1/financeiro/dashboard?months=N) — receita por mês/método/curso
// e por CATEGORIA calculadas no backend sobre course_payments + courses.category.
// Fallback: agregação client-side (para admins sem acesso à rota ou instâncias
// sem o hook) mantendo o mesmo shape.
import pb from '@/lib/pocketbase/client'

export interface MethodBreakdown {
  method: string
  label: string
  total: number
  count: number
}

export interface CourseBreakdown {
  course_id: string
  course_title: string
  total: number
  count: number
}

export interface CategoryBreakdown {
  category: string
  total: number
  count: number
}

export interface FinancialTotals {
  total_revenue: number
  month_revenue: number
  average_ticket: number
  pending_count: number
  pending_amount: number
  payments_count: number
}

export interface FinancialDashboardData {
  source: 'server' | 'client'
  monthly: { month: string; label: string; total: number; count: number }[]
  byMethod: MethodBreakdown[]
  byCourse: CourseBreakdown[]
  byCategory: CategoryBreakdown[]
  totals: FinancialTotals
}

const METHOD_LABELS: Record<string, string> = {
  pix: 'Pix',
  boleto: 'Boleto',
  cartao: 'Cartão de crédito',
  credito: 'Cartão de crédito',
  credit_card: 'Cartão de crédito',
}

const MONTH_LABELS = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
]

function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

function monthLabel(key: string): string {
  const [y, m] = key.split('-')
  const idx = parseInt(m, 10) - 1
  return (MONTH_LABELS[idx] || m) + '/' + (y || '').slice(2)
}

function lastNMonths(n: number): string[] {
  const keys: string[] = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    keys.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'))
  }
  return keys
}

interface ServerDashboardPayload {
  totals: FinancialTotals
  monthly: { month: string; label: string; total: number; count: number }[]
  byMethod: MethodBreakdown[]
  byCourse: CourseBreakdown[]
  byCategory: CategoryBreakdown[]
}

async function fetchFromServer(months: number): Promise<FinancialDashboardData | null> {
  try {
    const res = await pb.send<ServerDashboardPayload>(
      '/backend/v1/financeiro/dashboard?months=' + months,
      { method: 'GET' },
    )
    if (!res || !res.totals) return null
    return {
      source: 'server',
      monthly: res.monthly || [],
      byMethod: res.byMethod || [],
      byCourse: res.byCourse || [],
      byCategory: res.byCategory || [],
      totals: res.totals,
    }
  } catch (_) {
    return null
  }
}

// ---- Fallback client-side (mesma regra da janela e dos status) ----
interface ClientPaymentRecord {
  amount: number
  method: string
  status: string
  created: string
  course: string
}

async function fetchClientSide(months: number): Promise<FinancialDashboardData> {
  const all: ClientPaymentRecord[] = []
  let page = 1
  let done = false
  while (!done && page <= 15) {
    const res = await pb.collection('course_payments').getList(page, 200, {
      sort: '-created',
      fields: 'id,amount,method,status,created,course',
    })
    const items = (res.items || []) as unknown as ClientPaymentRecord[]
    all.push(...items)
    const oldest = items.length > 0 ? items[items.length - 1].created : null
    if (!res.total_items || res.total_items <= page * 200) done = true
    else if (oldest) {
      const cutoff = new Date()
      cutoff.setMonth(cutoff.getMonth() - months)
      if (new Date(oldest).getTime() < cutoff.getTime()) done = true
      else page++
    } else done = true
  }

  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - (months - 1))
  cutoff.setDate(1)
  cutoff.setHours(0, 0, 0, 0)
  const inWindow = all.filter((p) => new Date(p.created).getTime() >= cutoff.getTime())

  const monthKeys = lastNMonths(months)
  const monthlyMap = new Map<
    string,
    { month: string; label: string; total: number; count: number }
  >()
  for (const k of monthKeys) {
    monthlyMap.set(k, { month: k, label: monthLabel(k), total: 0, count: 0 })
  }
  const methodMap = new Map<string, MethodBreakdown>()
  const courseMap = new Map<string, CourseBreakdown>()

  let totalRevenue = 0
  let confirmedCount = 0
  let pendingCount = 0
  let pendingAmount = 0
  const nowKey = monthKey(new Date().toISOString())
  let monthRevenue = 0

  for (const p of inWindow) {
    const amount = Number(p.amount) || 0
    const status = (p.status || '').toLowerCase()
    if (status === 'confirmed') {
      totalRevenue += amount
      confirmedCount++
      const key = monthKey(p.created)
      if (monthlyMap.has(key)) {
        const m = monthlyMap.get(key)!
        m.total += amount
        m.count++
      }
      if (key === nowKey) monthRevenue += amount
      const rawMethod = (p.method || 'outros').toLowerCase()
      const label = METHOD_LABELS[rawMethod] || rawMethod
      if (!methodMap.has(label))
        methodMap.set(label, { method: rawMethod, label, total: 0, count: 0 })
      const mb = methodMap.get(label)!
      mb.total += amount
      mb.count++
      if (p.course) {
        if (!courseMap.has(p.course)) {
          courseMap.set(p.course, {
            course_id: p.course,
            course_title: p.course,
            total: 0,
            count: 0,
          })
        }
        const cb = courseMap.get(p.course)!
        cb.total += amount
        cb.count++
      }
    } else if (status === 'pending') {
      pendingCount++
      pendingAmount += amount
    }
  }

  // Categoria resolvida em lote também no fallback
  const categoryMap = new Map<string, CategoryBreakdown>()
  const byCourse: CourseBreakdown[] = []
  for (const c of courseMap.values()) {
    let category = ''
    try {
      const rec = await pb.collection('courses').getOne(c.course_id, { fields: 'id,category' })
      category = (rec as { category?: string }).category || ''
    } catch {
      /* intentionally ignored */
    }
    byCourse.push(c)
    const cat = category.trim() || 'Sem categoria'
    if (!categoryMap.has(cat)) categoryMap.set(cat, { category: cat, total: 0, count: 0 })
    const bucket = categoryMap.get(cat)!
    bucket.total += c.total
    bucket.count += c.count
  }

  return {
    source: 'client',
    monthly: monthKeys.map((k) => monthlyMap.get(k)!),
    byMethod: Array.from(methodMap.values()).sort((a, b) => b.total - a.total),
    byCourse: byCourse.sort((a, b) => b.total - a.total).slice(0, 8),
    byCategory: Array.from(categoryMap.values()).sort((a, b) => b.total - a.total),
    totals: {
      total_revenue: totalRevenue,
      month_revenue: monthRevenue,
      average_ticket: confirmedCount > 0 ? totalRevenue / confirmedCount : 0,
      pending_count: pendingCount,
      pending_amount: pendingAmount,
      payments_count: confirmedCount,
    },
  }
}

export async function fetchFinancialDashboard(months = 12): Promise<FinancialDashboardData> {
  const fromServer = await fetchFromServer(months)
  if (fromServer) return fromServer
  return fetchClientSide(months)
}
