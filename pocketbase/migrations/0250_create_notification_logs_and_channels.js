/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Expandir user_notification_prefs para canais e novos eventos
    try {
      const prefsCol = app.findCollectionByNameOrId('user_notification_prefs')
      if (prefsCol) {
        const fieldsToAdd = [
          { name: 'channel_portal', type: 'bool' },
          { name: 'channel_email', type: 'bool' },
          { name: 'channel_whatsapp', type: 'bool' },
          { name: 'notify_lesson_completed', type: 'bool' },
          { name: 'notify_certificate_issued', type: 'bool' },
          { name: 'notify_enrollment_welcome', type: 'bool' },
          { name: 'notify_abandoned_cart', type: 'bool' },
          { name: 'notify_group_posts', type: 'bool' },
          { name: 'notify_admin_sales', type: 'bool' },
        ]

        for (const f of fieldsToAdd) {
          let exists = false
          try {
            exists = Boolean(prefsCol.fields.getByName(f.name))
          } catch (_) {
            exists = false
          }
          if (!exists) {
            prefsCol.fields.add(
              new BoolField({
                name: f.name,
                required: false,
              }),
            )
          }
        }
        app.save(prefsCol)
      }
    } catch (err) {
      console.log('Aviso ao atualizar user_notification_prefs:', err)
    }

    // 2. Criar coleção notification_logs para rastreabilidade de cada canal
    try {
      const existing = app.findCollectionByNameOrId('notification_logs')
      if (existing) return
    } catch (_) {}

    const usersCol = app.findCollectionByNameOrId('users')

    const logCol = new Collection({
      name: 'notification_logs',
      type: 'base',
      listRule:
        '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")',
      viewRule:
        '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")',
      createRule: '@request.auth.id != ""',
      updateRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      deleteRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: false,
          collectionId: usersCol.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'channel',
          type: 'select',
          required: true,
          values: ['portal', 'email', 'whatsapp', 'crm'],
        },
        { name: 'event_type', type: 'text', required: true },
        { name: 'recipient_masked', type: 'text', required: false },
        { name: 'status', type: 'select', required: true, values: ['success', 'error', 'skipped'] },
        { name: 'status_code', type: 'number', required: false },
        { name: 'title', type: 'text', required: false },
        { name: 'message_snippet', type: 'text', required: false },
        { name: 'error_message', type: 'text', required: false },
        { name: 'metadata', type: 'json', required: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_notif_logs_user ON notification_logs (user)',
        'CREATE INDEX idx_notif_logs_channel ON notification_logs (channel)',
        'CREATE INDEX idx_notif_logs_event ON notification_logs (event_type)',
        'CREATE INDEX idx_notif_logs_created ON notification_logs (created)',
      ],
    })

    app.save(logCol)
  },
  (app) => {
    try {
      const logCol = app.findCollectionByNameOrId('notification_logs')
      if (logCol) app.delete(logCol)
    } catch (_) {}
  },
)
