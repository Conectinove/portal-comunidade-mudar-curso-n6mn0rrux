// Relatório financeiro por curso — Frente 4 (/gestao)
//
// Rotas admin (exigem login + role admin/admin_master):
//   GET /backend/v1/financeiro/course-report?course_id=X&period=day|week|month|custom&from=YYYY-MM-DD&to=YYYY-MM-DD
//
// Fonte real: course_payments (status confirmado) — agrega no servidor para não
// trazer a coleção inteira para o cliente. Sem course_id → consolida todos os
// cursos (uma linha por curso com título).
//
// Convenções do projeto (JSVM v0.23+): toda a lógica DENTRO do callback;
// filtros literais; e.requestInfo().query; $os.getenv para segredos.

routerAdd(
  'GET',
  '/backend/v1/financeiro/course-report',
  (e) => {
    const ADMIN_ROLES = ['admin', 'admin_master']
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || ADMIN_ROLES.indexOf(role) === -1) {
      return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
    }

    const q = e.requestInfo().query || {}
    const courseId = (q.course_id || '').toString().trim()
    const period = (q.period || 'month').toString().trim()
    const methodParam = ((q.method || 'todos') + '').toString().trim().toLowerCase()

    // Janela: pré-definida (dia/semana/mês) ou custom (from/to)
    const now = new Date()
    let fromMs = 0
    let toMs = Date.now() + 24 * 60 * 60 * 1000
    let label = 'último mês'
    if (period === 'day') {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      fromMs = d.getTime()
      label = 'hoje'
    } else if (period === 'week') {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      d.setDate(d.getDate() - 6)
      fromMs = d.getTime()
      label = 'últimos 7 dias'
    } else if (period === 'month') {
      const d = new Date(now.getFullYear(), now.getMonth(), 1)
      fromMs = d.getTime()
      label = 'mês corrente'
    } else if (period === 'custom') {
      const f = (q.from || '').toString().trim()
      const t = (q.to || '').toString().trim()
      if (f) {
        const d = new Date(f + 'T00:00:00')
        if (!isNaN(d.getTime())) fromMs = d.getTime()
      }
      if (t) {
        const d = new Date(t + 'T23:59:59')
        if (!isNaN(d.getTime())) toMs = d.getTime()
      }
      label = 'período personalizado'
    } else {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate())
      d.setDate(d.getDate() - 29)
      fromMs = d.getTime()
      label = 'últimos 30 dias'
    }

    // Pagamentos confirmados na janela, com filtros combinados (curso + método)
    const CONFIRMED = ['pago', 'confirmed', 'paid', 'received']

    // Grupo de métodos brutos que compõem cada opção de filtro (valores reais
    // gravados em course_payments.method, incluindo variações do Asaas)
    const METHOD_GROUPS = {
      pix: ['pix'],
      cartao: ['cartao', 'cartão', 'credit_card', 'credito', 'card'],
      boleto: ['boleto', 'slip'],
    }
    const methodVals = METHOD_GROUPS[methodParam] || null // null = todos

    let filter =
      'created >= "' +
      new Date(fromMs).toISOString() +
      '" && created <= "' +
      new Date(toMs).toISOString() +
      '"'
    if (courseId) filter += ' && course = "' + courseId + '"'
    if (methodVals) {
      const parts = []
      for (const mv of methodVals) parts.push('method = "' + mv + '"')
      filter += ' && (' + parts.join(' || ') + ')'
    }

    let payments = []
    try {
      payments = $app.findRecordsByFilter('course_payments', filter, '-created', 2000, 0)
    } catch (err) {
      console.warn('[financeiro-report] erro ao ler course_payments: ' + err)
    }

    // Rótulo legível por método bruto (bug corrigido: methodLabel era referenciada
    // sem definição na resposta anterior — agora é um Map construído aqui dentro)
    const methodLabelMap = new Map([
      ['pix', 'pix'],
      ['cartao', 'cartao'],
      ['cartão', 'cartao'],
      ['credit_card', 'cartao'],
      ['credito', 'cartao'],
      ['card', 'cartao'],
      ['boleto', 'boleto'],
      ['slip', 'boleto'],
    ])

    // Agregação (lookup map construída com new Map — padrão do projeto)
    const byCourse = new Map()
    const byCategory = new Map()
    let totalRevenue = 0
    let confirmedCount = 0
    let pendingCount = 0
    let pendingAmount = 0

    function bucketFor(courseIdKey) {
      if (!byCourse.has(courseIdKey)) {
        byCourse.set(courseIdKey, {
          course_id: courseIdKey,
          course_title: '',
          total: 0,
          count: 0,
          by_method: { pix: 0, cartao: 0, boleto: 0, outros: 0 },
          count_by_method: { pix: 0, cartao: 0, boleto: 0, outros: 0 },
        })
      }
      return byCourse.get(courseIdKey)
    }

    for (const p of payments) {
      const status = (p.getString('status') || '').toLowerCase()
      const amount = Number(p.getString('amount')) || Number(p.getFloat('amount')) || 0
      const bucket = bucketFor(p.getString('course') || '_sem_curso')
      if (CONFIRMED.indexOf(status) !== -1) {
        const rawMethod = (p.getString('method') || 'outros').toLowerCase()
        const method = methodLabelMap.get(rawMethod) || 'outros'
        bucket.total += amount
        bucket.count += 1
        bucket.by_method[method] = (bucket.by_method[method] || 0) + amount
        bucket.count_by_method[method] = (bucket.count_by_method[method] || 0) + 1
        totalRevenue += amount
        confirmedCount += 1
      } else if (status === 'pending' || status === 'pendente' || status === 'awaiting_payment') {
        pendingCount += 1
        pendingAmount += amount
        bucket.pending_count = (bucket.pending_count || 0) + 1
        bucket.pending_amount = (bucket.pending_amount || 0) + amount
      }
    }

    // Títulos dos cursos em lote + agregação de receita por courses.category
    // (campo texto: 'Geral', 'Marketing', …). Sem curso → bucket 'Geral'.
    const coursesOut = []
    for (const [cid, b] of byCourse) {
      if (cid !== '_sem_curso') {
        try {
          const c = $app.findRecordById('courses', cid)
          b.course_title = c.getString('title') || cid
          b.category = (c.getString('category') || '').trim() || 'Geral'
        } catch (_) {
          b.course_title = cid
          b.category = 'Geral'
        }
      } else {
        b.course_title = 'Sem curso vinculado'
        b.category = 'Geral'
      }
      b.average_ticket = b.count > 0 ? b.total / b.count : 0
      coursesOut.push(b)

      const cat = b.category || 'Geral'
      if (!byCategory.has(cat)) byCategory.set(cat, { category: cat, total: 0, count: 0 })
      const catBucket = byCategory.get(cat)
      catBucket.total += b.total
      catBucket.count += b.count
    }
    coursesOut.sort((a, b) => b.total - a.total)

    const byCategoryOut = []
    for (const [, cb] of byCategory) byCategoryOut.push(cb)
    byCategoryOut.sort((a, b) => b.total - a.total)

    return e.json(200, {
      success: true,
      period: period,
      period_label: label,
      from: new Date(fromMs).toISOString(),
      to: new Date(toMs).toISOString(),
      totals: {
        total_revenue: totalRevenue,
        payments_count: confirmedCount,
        average_ticket: confirmedCount > 0 ? totalRevenue / confirmedCount : 0,
        pending_count: pendingCount,
        pending_amount: pendingAmount,
      },
      by_method: (function () {
        const m = { pix: 0, cartao: 0, boleto: 0, outros: 0 }
        for (const b of coursesOut) {
          m.pix += b.by_method.pix || 0
          m.cartao += b.by_method.cartao || 0
          m.boleto += b.by_method.boleto || 0
          m.outros += b.by_method.outros || 0
        }
        return m
      })(),
      applied_filters: {
        course_id: courseId || null,
        method: methodParam,
      },
      byCategory: byCategoryOut,
      courses: coursesOut,
    })
  },
  $apis.requireAuth(),
)
