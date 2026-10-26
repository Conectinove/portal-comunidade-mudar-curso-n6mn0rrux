/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Expandir user_notification_prefs para incluir channel_push
    try {
      const prefsCol = app.findCollectionByNameOrId('user_notification_prefs')
      if (prefsCol) {
        let exists = false
        try {
          exists = Boolean(prefsCol.fields.getByName('channel_push'))
        } catch (_) {
          exists = false
        }
        if (!exists) {
          prefsCol.fields.add(
            new BoolField({
              name: 'channel_push',
              required: false,
            }),
          )
          app.save(prefsCol)
        }
      }
    } catch (err) {
      console.log('Aviso ao adicionar channel_push a user_notification_prefs:', err)
    }

    // 2. Expandir notification_logs select de channel para incluir 'push'
    try {
      const logCol = app.findCollectionByNameOrId('notification_logs')
      if (logCol) {
        const channelField = logCol.fields.getByName('channel')
        if (channelField) {
          const vals = channelField.values || []
          if (!vals.includes('push')) {
            vals.push('push')
            channelField.values = vals
            app.save(logCol)
          }
        }
      }
    } catch (err) {
      console.log('Aviso ao atualizar canal em notification_logs:', err)
    }

    // 3. Criar coleção push_subscriptions para armazenar tokens Web Push por usuário
    try {
      const existing = app.findCollectionByNameOrId('push_subscriptions')
      if (existing) return
    } catch (_) {}

    const usersCol = app.findCollectionByNameOrId('users')

    const pushCol = new Collection({
      name: 'push_subscriptions',
      type: 'base',
      listRule:
        '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")',
      viewRule:
        '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")',
      createRule: '@request.auth.id != ""',
      updateRule:
        '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")',
      deleteRule:
        '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")',
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: usersCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'endpoint', type: 'text', required: true },
        { name: 'p256dh', type: 'text', required: false },
        { name: 'auth', type: 'text', required: false },
        { name: 'user_agent', type: 'text', required: false },
        { name: 'active', type: 'bool', required: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_push_sub_user ON push_subscriptions (user)',
        'CREATE INDEX idx_push_sub_endpoint ON push_subscriptions (endpoint)',
      ],
    })

    app.save(pushCol)
  },
  (app) => {
    try {
      const pushCol = app.findCollectionByNameOrId('push_subscriptions')
      if (pushCol) app.delete(pushCol)
    } catch (_) {}
  },
)
