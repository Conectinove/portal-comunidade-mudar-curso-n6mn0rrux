// Serviço do Dashboard Financeiro (/gestao) — Frente 1
// Lê course_payments (coleção 0214) diretamente via pb (PocketBase client) e agrega
// client-side: receita por mês, por método de pagamento, por curso + totais no topo.
import pb from '@/lib/pocketbase/client'

export interface CoursePaymentRecord {
  id: string
  amount: number
  currency: string
  method: string
  status: string
  created: string
  course: string
  user: string
  origin: string
}

export interface MonthlyRevenue {
  month: string // "2026-01"
  label: string // "jan/26"
  total: number
  count: number
}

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
  payments: CoursePaymentRecord[]
  monthly: MonthlyRevenue[]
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

export async function fetchFinancialDashboard(months = 12): Promise<FinancialDashboardData> {
  const all: CoursePaymentRecord[] = []
  let page = 1
  const perPage = 200
  // Pagina por created DESC até cobrir a janela de meses pedida
  let done = false
  while (!done && page <= 15) {
    const res = await pb.collection('course_payments').getList(page, perPage, {
      sort: '-created',
      fields: 'id,amount,currency,method,status,created,course,user,origin',
    })
    const items = (res.items || []) as unknown as CoursePaymentRecord[]
    all.push(...items)
    const oldest = items.length > 0 ? items[items.length - 1].created : null
    if (!res.total_items || res.total_items <= page * perPage) done = true
    else if (oldest) {
      const oldestMs = new Date(oldest).getTime()
      const cutoff = new Date()
      cutoff.setMonth(cutoff.getMonth() - months)
      if (oldestMs < cutoff.getTime()) done = true
      else page++
    } else done = true
  }

  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - (months - 1))
  cutoff.setDate(1)
  cutoff.setHours(0, 0, 0, 0)
  const inWindow = all.filter((p) => new Date(p.created).getTime() >= cutoff.getTime())

  const monthKeys = lastNMonths(months)
  const monthlyMap = new Map<string, MonthlyRevenue>()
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
    const confirmed =
      status === 'pago' || status === 'confirmed' || status === 'paid' || status === 'received'
    if (confirmed) {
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
      if (!methodMap.has(label)) {
        methodMap.set(label, { method: rawMethod, label: label, total: 0, count: 0 })
      }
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
    } else if (status === 'pendente' || status === 'pending' || status === 'awaiting_payment') {
      pendingCount++
      pendingAmount += amount
    }
  }

  // Resolve títulos + categoria de curso em lote (cache simples)
  const courseIds = Array.from(courseMap.keys())
  const titleCache = new Map<string, string>()
  const categoryCache = new Map<string, string>()
  for (const cid of courseIds) {
    try {
      const rec = await pb.collection('courses').getOne(cid, { fields: 'id,title,category' })
      titleCache.set(cid, (rec as { title?: string }).title || cid)
      categoryCache.set(cid, (rec as { category?: string }).category || '')
    } catch (_) {
      titleCache.set(cid, cid)
      categoryCache.set(cid, '')
    }
  }
  const byCourse = Array.from(courseMap.values())
    .map((c) => ({ ...c, course_title: titleCache.get(c.course_id) || c.course_id }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8)

  // Receita por categoria do curso (courses.category — texto livre)
  const categoryMap = new Map<string, CategoryBreakdown>()
  for (const c of courseMap.values()) {
    const raw = (categoryCache.get(c.course_id) || '').trim()
    const cat = raw || 'Sem categoria'
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, { category: cat, total: 0, count: 0 })
    }
    const catBucket = categoryMap.get(cat)!
    catBucket.total += c.total
    catBucket.count += c.count
  }
  const byCategory = Array.from(categoryMap.values()).sort((a, b) => b.total - a.total)

  return {
    payments: inWindow,
    monthly: monthKeys.map((k) => monthlyMap.get(k)!),
    byMethod: Array.from(methodMap.values()).sort((a, b) => b.total - a.total),
    byCourse: byCourse,
    byCategory: byCategory,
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
