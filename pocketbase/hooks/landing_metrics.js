// Métricas de conversão das landings públicas (views, cliques no CTA) + leitura agregada.
// Views/cliques são contadores direto no registro landing_pages (padrão portal_custom_pages_view).
// Leads vêm da coleção landing_leads (persistidos pelo formulário); compras de course_payments.
const LANDED = 'landing_pages'

function safeCount(collection, filter, params) {
  try {
    const rows = $app.findRecordsByFilter(collection, filter, '', 500, 0, params || {})
    return rows ? rows.length : 0
  } catch (err) {
    return 0 // coleção ausente ou filtro inválido: métrica honesta como 0
  }
}

function metricsFor(rec) {
  const params = { landingId: rec.id, courseId: rec.getString('curso_id') || '' }
  const leads = safeCount('landing_leads', 'landing_id = {:landingId}', params)
  const purchases = rec.getString('curso_id')
    ? safeCount('course_payments', 'course = {:courseId} && status = {:st}', {
        courseId: params.courseId,
        st: 'paid',
      })
    : 0
  return {
    id: rec.id,
    views: rec.getInt('views_count') || 0,
    ctaClicks: rec.getInt('cta_clicks') || 0,
    leads,
    purchases,
  }
}

// Contador público: POST /api/lp-metrics/track { id, kind: 'view' | 'cta' }
routerAdd(
  'POST',
  '/api/lp-metrics/track',
  (e) => {
    const info = e.requestInfo()
    const id = (info.body && info.body.id) || ''
    const kind = (info.body && info.body.kind) || 'view'
    if (!id) return e.json(400, { error: 'id obrigatório' })
    try {
      const rec = $app.findRecordById(LANDED, id)
      if (kind === 'cta') {
        rec.set('cta_clicks', (rec.getInt('cta_clicks') || 0) + 1)
      } else {
        rec.set('views_count', (rec.getInt('views_count') || 0) + 1)
      }
      $app.save(rec)
      return e.json(200, { ok: true })
    } catch (err) {
      return e.json(404, { error: 'landing não encontrada' })
    }
  },
  $apis.guestsOnly,
)

// Métricas agregadas por landing: GET /api/lp-metrics-bulk?ids=a,b,c
routerAdd(
  'GET',
  '/api/lp-metrics-bulk',
  (e) => {
    const info = e.requestInfo()
    const ids = String((info.query && info.query.ids) || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 100)
    const out = {}
    for (const id of ids) {
      try {
        out[id] = metricsFor($app.findRecordById(LANDED, id))
      } catch (err) {
        out[id] = { id, views: 0, ctaClicks: 0, leads: 0, purchases: 0 }
      }
    }
    return e.json(200, out)
  },
  $apis.guestsOnly,
)
