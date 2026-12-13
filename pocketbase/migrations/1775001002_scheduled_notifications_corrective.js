// Migração 1775001002 — corretiva da coleção scheduled_notifications.
// A 1775001001 está marcada como aplicada no backend, mas a coleção não existe
// (aplicação parcial/exclusão acidental). Recria de forma idempotente, com os
// campos que o painel de /gestao usa (destinatários, e-mail e status de erro).
// Padrão do projeto: migrate(up,down), findCollectionByNameOrId antes de criar.
migrate(
  (app) => {
    let collection
    try {
      collection = app.findCollectionByNameOrId('scheduled_notifications')
    } catch (_) {
      const usersCol = app.findCollectionByNameOrId('users')
      collection = new Collection({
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
      return
    }

    // Coleção existe — garante os campos novos (idempotente)
    const ensureField = (name, config) => {
      if (collection.fields.getByName(name)) return
      collection.fields.add(config)
    }
    ensureField(
      'status',
      new SelectField({
        name: 'status',
        values: ['scheduled', 'sent', 'error', 'cancelled'],
        maxSelect: 1,
      }),
    )
    ensureField('error', new TextField({ name: 'error', max: 500 }))
    ensureField(
      'audience',
      new SelectField({ name: 'audience', values: ['all', 'admins'], maxSelect: 1 }),
    )
    ensureField('email_enabled', new BoolField({ name: 'email_enabled' }))
    app.save(collection)
  },
  (app) => {
    // down: não destrói dados — apenas remove os campos adicionados por esta mig
    try {
      const col = app.findCollectionByNameOrId('scheduled_notifications')
      for (const f of ['status', 'error', 'audience', 'email_enabled']) {
        const field = col.fields.getByName(f)
        if (field) col.fields.removeByName(f)
      }
      app.save(col)
    } catch (_) {}
  },
)
