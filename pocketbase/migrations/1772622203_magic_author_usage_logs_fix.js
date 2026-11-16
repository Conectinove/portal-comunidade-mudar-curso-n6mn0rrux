/// <reference path="../types.d.ts" />

// Corretiva: a migração 1772622201 marcou-se como aplicada mas a coleção
// magic_author_usage_logs NÃO existe no servidor (o try/catch engoliu a
// falha). Recria a coleção de telemetria do MagicAuthor de forma idempotente,
// sem engolir erros desta vez.
migrate(
  (app) => {
    let col
    try {
      col = app.findCollectionByNameOrId('magic_author_usage_logs')
    } catch {
      col = null
    }
    if (col) return // já existe — nada a fazer

    const usersCol = app.findCollectionByNameOrId('users')
    const collection = new Collection({
      name: 'magic_author_usage_logs',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
      updateRule: "@request.auth.id != '' && user = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user = @request.auth.id",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: usersCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'event',
          type: 'text',
          required: true,
        },
        {
          name: 'detail',
          type: 'text',
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE INDEX idx_magic_author_usage_logs_user ON magic_author_usage_logs (user)',
        'CREATE INDEX idx_magic_author_usage_logs_event ON magic_author_usage_logs (event)',
        'CREATE INDEX idx_magic_author_usage_logs_created ON magic_author_usage_logs (created)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('magic_author_usage_logs')
      if (col) app.delete(col)
    } catch {}
  },
)
