migrate(
  (app) => {
    // 1. Criar coleção overdue_reminders para controle anti-spam dos lembretes de cobrança
    try {
      app.findCollectionByNameOrId('overdue_reminders')
    } catch (_) {
      const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
      const enrollCol = app.findCollectionByNameOrId('enrollments')

      const collection = new Collection({
        name: 'overdue_reminders',
        type: 'base',
        listRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        viewRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'enrollment',
            type: 'relation',
            required: true,
            collectionId: enrollCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'student',
            type: 'relation',
            required: false,
            collectionId: usersCol.id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'sent_at', type: 'date', required: true },
          { name: 'days_overdue', type: 'number' },
          { name: 'recipient_email', type: 'email' },
          { name: 'channel', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_overdue_reminders_enrollment ON overdue_reminders (enrollment)',
          'CREATE INDEX idx_overdue_reminders_sent_at ON overdue_reminders (sent_at)',
        ],
      })
      app.save(collection)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('overdue_reminders')
      app.delete(col)
    } catch (_) {}
  },
)
