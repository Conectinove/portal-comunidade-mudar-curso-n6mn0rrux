/// <reference path="../pb_data/types.d.ts" />
// Compartilhamento de aulas do MagicAuthor com outros professores.
// Idempotente: só cria a coleção se ela ainda não existir.
migrate(
  (app) => {
    // findCollectionByNameOrId LANÇA "sql: no rows in result set" quando não existe
    try {
      app.findCollectionByNameOrId('magic_author_lesson_shares')
      return
    } catch (_) {}

    const shares = new Collection({
      type: 'base',
      name: 'magic_author_lesson_shares',
      // Destinatário vê o compartilhamento; dono gerencia os seus
      listRule:
        '@request.auth.id != "" && (recipient = @request.auth.id || owner = @request.auth.id)',
      viewRule:
        '@request.auth.id != "" && (recipient = @request.auth.id || owner = @request.auth.id)',
      createRule: '@request.auth.id != "" && owner = @request.auth.id',
      updateRule: 'owner = @request.auth.id',
      deleteRule: 'owner = @request.auth.id',
      fields: [
        {
          name: 'owner',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'recipient',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'lesson_id', type: 'text', required: false },
        { name: 'lesson_title', type: 'text', required: true },
        { name: 'lesson_html', type: 'text', required: false },
        { name: 'lesson_blocks', type: 'json', required: false },
        { name: 'message', type: 'text', required: false },
      ],
    })
    shares.addIndex('idx_lesson_shares_recipient', false, 'recipient')
    shares.addIndex('idx_lesson_shares_owner', false, 'owner')
    app.save(shares)
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('magic_author_lesson_shares')
      app.delete(c)
    } catch (_) {}
  },
)
