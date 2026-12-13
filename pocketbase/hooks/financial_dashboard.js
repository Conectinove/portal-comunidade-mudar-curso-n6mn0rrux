// Hook do Dashboard Financeiro — FRENTE 3: agregações SERVIDOR-side reais.
// Rota admin:
//   GET /backend/v1/financeiro/dashboard?months=6|12
//     → { success, totals, monthly[], byMethod[], byCourse[], byCategory[] }
// Agrega course_payments (status confirmed) por mês/método/curso e resolve a
// CATEGORIA em lote na coleção courses — nada é calculado no cliente.
// Convenções do projeto (JSVM v0.23+): lógica dentro do callback; filtros
// literais; $apis.requireAuth() para exigir login.
routerAdd(
  'GET',
  '/backend/v1/financeiro/dashboard',
  (e) => {
    const ADMIN_ROLES = ['admin', 'admin_master']
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || ADMIN_ROLES.indexOf(role) === -1) {
      return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
    }

    // Período (meses) — coerente com o seletor do painel (6 ou 12)
    let months = 12
    try {
      const q = e.requestInfo().query || {}
      const raw = parseInt(q.months, 10)
      if (!isNaN(raw) && raw >= 1 && raw <= 24) months = raw
    } catch (_) {}

    const METHOD_LABELS = {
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

    function pad2(n) {
      return String(n).padStart(2, '0')
    }
    function monthKeyFromIso(iso) {
      return String(iso || '').slice(0, 7)
    }
    function monthLabel(key) {
      const parts = String(key).split('-')
      const idx = parseInt(parts[1], 10) - 1
      return (MONTH_LABELS[idx] || parts[1]) + '/' + String(parts[0] || '').slice(2)
    }

    // Janela [primeiro dia do mês (months-1) atrás, agora]
    const now = new Date()
    const cutoff = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1, 0, 0, 0, 0)
    const cutoffIso = cutoff.toISOString().replace('T', ' ').slice(0, 19) + '.000Z'
    const filter = 'created >= "' + cutoffIso + '"'

    let pays = []
    try {
      pays = $app.findRecordsByFilter('course_payments', filter, '-created', 5000, 0)
    } catch (err) {
      console.warn('[financeiro-dashboard] erro ao ler course_payments: ' + err)
    }

    // Buckets
    const monthKeys = []
    for (let i = months - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
      monthKeys.push(d.getFullYear() + '-' + pad2(d.getMonth() + 1))
    }
    const monthlyMap = {}
    for (const k of monthKeys) {
      monthlyMap[k] = { month: k, label: monthLabel(k), total: 0, count: 0 }
    }
    const methodMap = {}
    const courseMap = {}
    const nowKey = now.getFullYear() + '-' + pad2(now.getMonth() + 1)

    let totalRevenue = 0
    let confirmedCount = 0
    let pendingCount = 0
    let pendingAmount = 0
    let monthRevenue = 0

    for (const p of pays) {
      const amount = Number(p.get('amount')) || 0
      const status = String(p.get('status') || '').toLowerCase()
      const createdIso = String(p.get('created') || '')
      if (status === 'confirmed') {
        totalRevenue += amount
        confirmedCount++
        const key = monthKeyFromIso(createdIso)
        if (monthlyMap[key]) {
          monthlyMap[key].total += amount
          monthlyMap[key].count++
        }
        if (key === nowKey) monthRevenue += amount

        const rawMethod = String(p.get('method') || 'outros').toLowerCase()
        const label = METHOD_LABELS[rawMethod] || rawMethod
        if (!methodMap[label])
          methodMap[label] = { method: rawMethod, label: label, total: 0, count: 0 }
        methodMap[label].total += amount
        methodMap[label].count++

        const courseId = p.getString('course') || ''
        if (courseId) {
          if (!courseMap[courseId]) {
            courseMap[courseId] = {
              course_id: courseId,
              course_title: courseId,
              total: 0,
              count: 0,
            }
          }
          courseMap[courseId].total += amount
          courseMap[courseId].count++
        }
      } else if (status === 'pending') {
        pendingCount++
        pendingAmount += amount
      }
    }

    // Resolve título + CATEGORIA de cada curso em lote (a agregação por
    // categoria acontece no servidor, não no cliente)
    const categoryMap = {}
    const byCourse = []
    for (const cid of Object.keys(courseMap)) {
      let title = cid
      let category = ''
      try {
        const c = $app.findRecordById('courses', cid)
        title = c.getString('title') || cid
        category = String(c.get('category') || '').trim()
      } catch (_) {}
      courseMap[cid].course_title = title
      byCourse.push(courseMap[cid])
      const cat = category || 'Sem categoria'
      if (!categoryMap[cat]) categoryMap[cat] = { category: cat, total: 0, count: 0 }
      categoryMap[cat].total += courseMap[cid].total
      categoryMap[cat].count += courseMap[cid].count
    }

    const byCategory = Object.values(categoryMap).sort(function (a, b) {
      return b.total - a.total
    })
    const byMethod = Object.values(methodMap).sort(function (a, b) {
      return b.total - a.total
    })
    byCourse.sort(function (a, b) {
      return b.total - a.total
    })

    return e.json(200, {
      success: true,
      months: months,
      totals: {
        total_revenue: totalRevenue,
        month_revenue: monthRevenue,
        average_ticket: confirmedCount > 0 ? totalRevenue / confirmedCount : 0,
        pending_count: pendingCount,
        pending_amount: pendingAmount,
        payments_count: confirmedCount,
      },
      monthly: monthKeys.map(function (k) {
        return monthlyMap[k]
      }),
      byMethod: byMethod,
      byCourse: byCourse.slice(0, 8),
      byCategory: byCategory,
    })
  },
  $apis.requireAuth(),
)
