migrate(
  (app) => {
    // 1. Atualizar lead_capture_settings para incluir /curso/serpro e garantir regras públicas de list/view
    try {
      const settingsCol = app.findCollectionByNameOrId('lead_capture_settings')
      settingsCol.listRule = ''
      settingsCol.viewRule = ''
      app.save(settingsCol)

      // Atualiza o registro singleton com todas as rotas pedidas pelo usuário
      const records = app.findRecordsByFilter('lead_capture_settings', '', '-created', 1, 0)
      if (records && records.length > 0) {
        const record = records[0]
        const currentPopupRoutes = record.get('popup_routes') || []
        const currentBandRoutes = record.get('band_routes') || []

        const requiredRoutes = [
          '/catalogo',
          '/comunidade',
          '/comunidade/feed',
          '/cursos/:slug',
          '/lp/:slug',
          '/curso/serpro',
        ]

        const mergedPopupRoutes = Array.from(new Set([...currentPopupRoutes, ...requiredRoutes]))
        const mergedBandRoutes = Array.from(new Set([...currentBandRoutes, ...requiredRoutes]))

        record.set('popup_enabled', true)
        record.set('band_enabled', true)
        record.set('popup_routes', mergedPopupRoutes)
        record.set('band_routes', mergedBandRoutes)
        app.save(record)
      }
    } catch (err) {
      console.log('[0131_lead_capture_settings_update] Erro em lead_capture_settings:', err)
    }

    // 2. Garantir que newsletter_leads tem createRule público e list/view restritos a usuários autenticados
    try {
      const leadsCol = app.findCollectionByNameOrId('newsletter_leads')
      leadsCol.createRule = '' // Criação pública para visitantes anônimos
      leadsCol.listRule = "@request.auth.id != ''"
      leadsCol.viewRule = "@request.auth.id != ''"
      app.save(leadsCol)
    } catch (err) {
      console.log('[0131_lead_capture_settings_update] Erro em newsletter_leads:', err)
    }
  },
  (app) => {
    // Reversão defensiva
  },
)
