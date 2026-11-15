/// <reference path="../types.d.ts" />

// Coleção de buscas favoritas do Segundo Cérebro (MagicAuthor).
// Idempotente: se a coleção já existe, não faz nada.
migrate(
  (app) => {
    try {
      const usersCol = app.findCollectionByNameOrId('users')

      let savedSearchesCol
      try {
        savedSearchesCol = app.findCollectionByNameOrId('brain_saved_searches')
      } catch {
        savedSearchesCol = null
      }

      if (!savedSearchesCol) {
        const collection = new Collection({
          name: 'brain_saved_searches',
          type: 'base',
          listRule: "@request.auth.id != '' && user = @request.auth.id",
          viewRule: "@request.auth.id != '' && user = @request.auth.id",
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
              name: 'name',
              type: 'text',
              required: true,
            },
            {
              name: 'query',
              type: 'text',
            },
            {
              name: 'source',
              type: 'text',
            },
            {
              name: 'period',
              type: 'text',
            },
            {
              name: 'sort',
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
            'CREATE INDEX idx_brain_saved_searches_user ON brain_saved_searches (user)',
            'CREATE UNIQUE INDEX idx_brain_saved_searches_user_name ON brain_saved_searches (user, name)',
          ],
        })
        app.save(collection)
      }
    } catch (err) {
      console.warn('Erro ao criar coleção brain_saved_searches:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('brain_saved_searches')
      if (col) app.delete(col)
    } catch {}
  },
)
