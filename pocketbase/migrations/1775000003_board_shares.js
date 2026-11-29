/// <reference path="../pb_data/types.d.ts" />
// Compartilhamento de quadros (InfiniteBoard) entre usuários.
// Idempotente: findCollectionByNameOrId LANÇA "sql: no rows in result set"
// quando a coleção não existe — checagem SEMPRE em try/catch.
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('board_shares')
      return
    } catch (_) {}

    const shares = new Collection({
      type: 'base',
      name: 'board_shares',
      // Destinatário vê o compartilhamento; dono gerencia os seus
      listRule:
        '@request.auth.id != "" && (shared_with = @request.auth.id || board_owner = @request.auth.id)',
      viewRule:
        '@request.auth.id != "" && (shared_with = @request.auth.id || board_owner = @request.auth.id)',
      createRule: '@request.auth.id != "" && board_owner = @request.auth.id',
      updateRule: 'board_owner = @request.auth.id',
      deleteRule: 'board_owner = @request.auth.id',
      fields: [
        {
          name: 'board_owner',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'shared_with',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
          cascadeDelete: true,
        },
        { name: 'board_id', type: 'text', required: true },
        {
          name: 'permission',
          type: 'select',
          required: true,
          maxSelect: 1,
          values: ['view', 'edit'],
        },
      ],
    })
    shares.addIndex('idx_board_shares_shared_with', false, 'shared_with')
    shares.addIndex('idx_board_shares_owner', false, 'board_owner')
    shares.addIndex('idx_board_shares_board_id', false, 'board_id')
    app.save(shares)
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('board_shares')
      app.delete(c)
    } catch (_) {}
  },
)
