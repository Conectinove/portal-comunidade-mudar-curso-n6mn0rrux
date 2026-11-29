/// <reference path="../pb_data/types.d.ts" />
// Comentários nos registros (cards) dos portais.
// Idempotente: findCollectionByNameOrId LANÇA "sql: no rows in result set"
// quando a coleção não existe — checagem SEMPRE em try/catch.
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('portal_comments')
      return
    } catch (_) {}

    const comments = new Collection({
      type: 'base',
      name: 'portal_comments',
      // Leitura para autenticados; criação autenticada com author = quem loga;
      // edição/exclusão apenas do próprio autor.
      listRule: '@request.auth.id != ""',
      viewRule: '@request.auth.id != ""',
      createRule: '@request.auth.id != "" && author = @request.auth.id',
      updateRule: '@request.auth.id != "" && author = @request.auth.id',
      deleteRule: '@request.auth.id != "" && author = @request.auth.id',
      fields: [
        { name: 'portal_item_id', type: 'text', required: true },
        {
          name: 'author',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'content', type: 'text', required: true, max: 2000 },
      ],
    })
    comments.addIndex('idx_portal_comments_item', false, 'portal_item_id')
    comments.addIndex('idx_portal_comments_author', false, 'author')
    app.save(comments)
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('portal_comments')
      app.delete(c)
    } catch (_) {}
  },
)
