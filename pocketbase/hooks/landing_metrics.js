// landing_metrics.js — registra visualizações e cliques das landing pages públicas.
// Rotas PÚBLICAS (sem middleware de auth) chamadas pela /lp/:slug via pb.send().
// Padrões obrigatórios deste projeto (JSVM v0.23+):
//  - Rotas com prefixo /backend/v1/
//  - $apis.requestInfo NÃO existe: usar e.requestInfo()
//  - $apis.guestsOnly NÃO existe: rota pública = routerAdd sem middleware
//  - Toda saída de handler responde (e.json / e.badRequestError) — nunca cair fora
//  - Constantes/helpers do topo do arquivo NÃO são visíveis dentro dos callbacks:
//    lógica inline nos callbacks
//  - Collection não tem .set(): atribuição direta só em Record

routerAdd(
  'POST',
  '/backend/v1/lp-metrics/track',
  (e) => {
    const body = e.requestInfo().body || {}
    const landingId = String(body.landing_id || '').trim()
    const type = String(body.type || '').trim()
    const variantId = String(body.variant_id || '').trim()

    if (!landingId) {
      return e.badRequestError('landing_id é obrigatório.')
    }
    if (type !== 'view' && type !== 'click') {
      return e.badRequestError('type deve ser "view" ou "click".')
    }

    try {
      const page = $app.findRecordById('landing_pages', landingId)

      if (type === 'view') {
        page.set('views_count', (page.getInt('views_count') || 0) + 1)
      } else {
        page.set('clicks_count', (page.getInt('clicks_count') || 0) + 1)
      }

      // Contador por variante A/B (inline — nada do topo do arquivo é visível aqui)
      if (variantId) {
        try {
          let cfg = page.get('config')
          if (typeof cfg === 'string') {
            try {
              cfg = JSON.parse(cfg)
            } catch (_) {
              cfg = null
            }
          }
          if (cfg && cfg.ab_test && cfg.ab_test.enabled && Array.isArray(cfg.ab_test.variants)) {
            cfg.ab_test.variants = cfg.ab_test.variants.map((v) => {
              if (v.id === variantId) {
                if (type === 'view') {
                  return { ...v, views_count: (v.views_count || 0) + 1 }
                }
                return { ...v, clicks_count: (v.clicks_count || 0) + 1 }
              }
              return v
            })
            page.set('config', JSON.stringify(cfg))
          }
        } catch (cfgErr) {
          console.log('lp-metrics: aviso ao computar variante A/B:', cfgErr)
        }
      }

      $app.save(page)
      return e.json(200, { success: true })
    } catch (err) {
      console.log('lp-metrics/track: landing não encontrada:', landingId, err)
      return e.badRequestError('Landing page não encontrada.')
    }
  } /* sem middleware: rota pública */,
)

routerAdd(
  'POST',
  '/backend/v1/lp-metrics-bulk',
  (e) => {
    const body = e.requestInfo().body || {}
    const events = Array.isArray(body.events) ? body.events : []

    if (events.length === 0) {
      return e.badRequestError('events é obrigatório (lista com landing_id e type).')
    }
    if (events.length > 50) {
      return e.badRequestError('Máximo de 50 eventos por requisição.')
    }

    let applied = 0
    let ignored = 0

    for (const ev of events) {
      const landingId = String(ev.landing_id || '').trim()
      const type = String(ev.type || '').trim()
      const variantId = String(ev.variant_id || '').trim()

      if (!landingId || (type !== 'view' && type !== 'click')) {
        ignored++
        continue
      }

      try {
        const page = $app.findRecordById('landing_pages', landingId)

        if (type === 'view') {
          page.set('views_count', (page.getInt('views_count') || 0) + 1)
        } else {
          page.set('clicks_count', (page.getInt('clicks_count') || 0) + 1)
        }

        if (variantId) {
          try {
            let cfg = page.get('config')
            if (typeof cfg === 'string') {
              try {
                cfg = JSON.parse(cfg)
              } catch (_) {
                cfg = null
              }
            }
            if (cfg && cfg.ab_test && cfg.ab_test.enabled && Array.isArray(cfg.ab_test.variants)) {
              cfg.ab_test.variants = cfg.ab_test.variants.map((v) => {
                if (v.id === variantId) {
                  if (type === 'view') {
                    return { ...v, views_count: (v.views_count || 0) + 1 }
                  }
                  return { ...v, clicks_count: (v.clicks_count || 0) + 1 }
                }
                return v
              })
              page.set('config', JSON.stringify(cfg))
            }
          } catch (_) {}
        }

        $app.save(page)
        applied++
      } catch (err) {
        ignored++
        console.log('lp-metrics-bulk: landing ignorada:', landingId, err)
      }
    }

    return e.json(200, { success: true, applied: applied, ignored: ignored })
  } /* sem middleware: rota pública */,
)
