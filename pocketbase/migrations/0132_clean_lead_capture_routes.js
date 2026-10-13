migrate(
  (app) => {
    try {
      const records = app.findRecordsByFilter('lead_capture_settings', '', '-created', 1, 0)
      if (records && records.length > 0) {
        const record = records[0]
        const cleanRoutes = [
          '/catalogo',
          '/comunidade',
          '/comunidade/feed',
          '/cursos/:slug',
          '/lp/:slug',
          '/curso/serpro',
        ]
        record.set('popup_enabled', true)
        record.set('band_enabled', true)
        record.set('popup_routes', cleanRoutes)
        record.set('band_routes', cleanRoutes)
        app.save(record)
      }
    } catch (err) {
      console.log('[0131_lead_capture_settings_update] Erro ao limpar rotas:', err)
    }
  },
  (app) => {},
)
