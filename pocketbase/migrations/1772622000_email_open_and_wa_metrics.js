/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // 1. Adicionar campo opened_at na coleção notification_logs
  try {
    const logCol = app.findCollectionByNameOrId('notification_logs')
    if (logCol) {
      const existingNames = logCol.fields.map((f) => f.name)
      if (!existingNames.includes('opened_at')) {
        logCol.fields.add(
          new TextField({
            name: 'opened_at',
            required: false,
          }),
        )
        app.save(logCol)
      }
    }
  } catch (err) {
    console.warn('[1772622000] Aviso ao adicionar opened_at em notification_logs:', err)
  }

  // 2. Criar coleção wa_link_clicks para rastrear cliques nos links WhatsApp do portal
  let waClicksCol = null
  try {
    waClicksCol = app.findCollectionByNameOrId('wa_link_clicks')
  } catch (_) {
    waClicksCol = null
  }

  if (!waClicksCol) {
    waClicksCol = new Collection({
      name: 'wa_link_clicks',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      viewRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      createRule: '', // Permite rastrear cliques de qualquer visitante/aluno
      updateRule: null,
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      fields: [
        { name: 'link_url', type: 'text', required: true, max: 1000 },
        { name: 'phone', type: 'text', required: false, max: 40 },
        { name: 'source', type: 'text', required: false, max: 200 },
        { name: 'user_id', type: 'text', required: false, max: 50 },
        { name: 'user_name', type: 'text', required: false, max: 200 },
        { name: 'session_ip', type: 'text', required: false, max: 100 },
        { name: 'user_agent', type: 'text', required: false, max: 500 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_wa_clicks_phone ON wa_link_clicks (phone)',
        'CREATE INDEX idx_wa_clicks_source ON wa_link_clicks (source)',
        'CREATE INDEX idx_wa_clicks_created ON wa_link_clicks (created)',
      ],
    })
    app.save(waClicksCol)
  }
})
