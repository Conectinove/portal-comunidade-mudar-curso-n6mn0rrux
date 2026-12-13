// Migração 1775001001 — Frente 4: coleção scheduled_notifications
// Agendamento de notificações do sino: um cron (a cada 5 min) entrega as
// notificações cujo scheduled_at <= agora, criando registros em `notifications`
// (o sino do Layout e o push_notify.js cuidam da exibição/push).
// Segue o padrão do projeto: migrate(up,down), fields.getByName antes de add,
// new SelectField/DateField/BooleanField e app.save.
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('scheduled_notifications')
      return // já existe — idempotente
    } catch (_) {
      // coleção não existe — cria abaixo
    }

    const usersCol = app.findCollectionByNameOrId('users')

    const collection = new Collection({
      name: 'scheduled_notifications',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'message', type: 'text' },
        { name: 'scheduled_at', type: 'date', required: true },
        { name: 'sent', type: 'bool' },
        { name: 'sent_at', type: 'date' },
        {
          name: 'created_by',
          type: 'relation',
          required: false,
          collectionId: usersCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_sched_notif_sent_at ON scheduled_notifications (sent, scheduled_at)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('scheduled_notifications')
      app.delete(col)
    } catch (_) {}
  },
)
