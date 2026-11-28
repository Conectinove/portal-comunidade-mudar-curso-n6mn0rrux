// Migration: expande o enum event_type de central_post_events para aceitar
// os eventos de checkout (checkout_open e checkout_purchase) que o frontend
// (CentralProductCheckoutModal / centralAnalyticsService) já envia — hoje
// gravados como falha silenciosa por não estar no select.
// Também cria app_settings 'ad_platforms_config' vazio (no-op silencioso)
// como registro canônico dos IDs de plataformas de anúncios.

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('central_post_events')
    const field = col.fields.find((f) => f.name === 'event_type')
    if (field) {
      const values = field.values || []
      const wanted = ['checkout_open', 'checkout_purchase']
      for (const v of wanted) {
        if (values.indexOf(v) === -1) values.push(v)
      }
      field.values = values
      app.save(col)
    }

    // app_settings canônico para ad_platforms_config (idempotente)
    try {
      app.findFirstRecordByFilter('app_settings', "key = 'ad_platforms_config'")
    } catch (_) {
      const settingsCol = app.findCollectionByNameOrId('app_settings')
      const rec = new Record(settingsCol)
      rec.set('key', 'ad_platforms_config')
      rec.set('value_text', '{}')
      rec.set('value_bool', true)
      rec.set(
        'description',
        'IDs das plataformas de anúncios e pixels: Meta Pixel, TikTok, Microsoft Clarity, Google Ads e GA4',
      )
      app.save(rec)
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('central_post_events')
    const field = col.fields.find((f) => f.name === 'event_type')
    if (field) {
      const kept = []
      const current = field.values || []
      for (let i = 0; i < current.length; i++) {
        if (current[i] !== 'checkout_open' && current[i] !== 'checkout_purchase')
          kept.push(current[i])
      }
      field.values = kept
      app.save(col)
    }
  },
)
