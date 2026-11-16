/// <reference path="../types.d.ts" />

// Coleção de telemetria de uso do MagicAuthor (sala de aula).
// Um registro por evento (módulo gerado, aula completada com IA, quiz, PDF,
// importações). Idempotente: se a coleção já existe, não recria nada.
// Leitura aberta a autenticados (agregação no painel de gestão); escrita só do
// próprio usuário logado — mesmo modelo de brain_usage_logs (1772622200).
migrate(
  (app) => {
    try {
      const usersCol = app.findCollectionByNameOrId('users')

      let col
      try {
        col = app.findCollectionByNameOrId('magic_author_usage_logs')
      } catch {
        col = null
      }

      if (!col) {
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
      }
    } catch (err) {
      console.warn('Erro ao criar coleção magic_author_usage_logs:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('magic_author_usage_logs')
      if (col) app.delete(col)
    } catch {}
  },
)
