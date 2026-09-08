migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const userSettingsCol = app.findCollectionByNameOrId('user_settings')
    const eventsCol = app.findCollectionByNameOrId('events')

    // 1. Adicionar campo 'custom_invite_message' na coleção 'users' (para embaixador personalizar mensagem de convite)
    if (!usersCol.fields.getByName('custom_invite_message')) {
      usersCol.fields.add(
        new TextField({
          name: 'custom_invite_message',
          required: false,
          max: 600,
        }),
      )
      app.save(usersCol)
    }

    // 2. Adicionar campo 'notify_event_reminder_24h' na coleção 'user_settings'
    if (!userSettingsCol.fields.getByName('notify_event_reminder_24h')) {
      userSettingsCol.fields.add(
        new BoolField({
          name: 'notify_event_reminder_24h',
          required: false,
        }),
      )
      app.save(userSettingsCol)
    }

    // Preencher como true para registros existentes de user_settings que estejam nulos
    try {
      const allSettings = app.findRecordsByFilter('user_settings', "id != ''", 'created', 500, 0)
      for (const s of allSettings) {
        if (
          s.get('notify_event_reminder_24h') === null ||
          s.get('notify_event_reminder_24h') === undefined
        ) {
          s.set('notify_event_reminder_24h', true)
          app.save(s)
        }
      }
    } catch (_) {}

    // 3. Criar coleção 'event_reminders' para deduplicar envios de lembrete por evento e usuário
    try {
      app.findCollectionByNameOrId('event_reminders')
    } catch (_) {
      const eventReminders = new Collection({
        name: 'event_reminders',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
        viewRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'event',
            type: 'relation',
            collectionId: eventsCol.id,
            required: true,
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'user',
            type: 'relation',
            collectionId: usersCol.id,
            required: true,
            maxSelect: 1,
            cascadeDelete: true,
          },
          { name: 'sent_at', type: 'date', required: true },
          { name: 'channel', type: 'text', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_event_reminders_event_user ON event_reminders (event, user)',
          'CREATE INDEX idx_event_reminders_user ON event_reminders (user)',
        ],
      })
      app.save(eventReminders)
    }
  },
  (app) => {
    try {
      const reminders = app.findCollectionByNameOrId('event_reminders')
      app.delete(reminders)
    } catch (_) {}

    try {
      const userSettingsCol = app.findCollectionByNameOrId('user_settings')
      if (userSettingsCol.fields.getByName('notify_event_reminder_24h')) {
        userSettingsCol.fields.removeByName('notify_event_reminder_24h')
        app.save(userSettingsCol)
      }
    } catch (_) {}

    try {
      const usersCol = app.findCollectionByNameOrId('users')
      if (usersCol.fields.getByName('custom_invite_message')) {
        usersCol.fields.removeByName('custom_invite_message')
        app.save(usersCol)
      }
    } catch (_) {}
  },
)
