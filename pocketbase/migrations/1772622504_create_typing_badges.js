migrate(
  (app) => {
    // Idempotente: só cria a coleção se ela ainda não existir
    try {
      app.findCollectionByNameOrId('typing_badges')
      return
    } catch {
      /* não existe ainda — cria abaixo */
    }

    const col = new Collection({
      name: 'typing_badges',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != '' && user = @request.auth.id",
      updateRule: "@request.auth.id != '' && user = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user = @request.auth.id",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'badge_key', type: 'text', required: true },
        { name: 'earned_at', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_typing_badges_user_key ON typing_badges (user, badge_key)',
      ],
    })
    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('typing_badges')
      app.delete(col)
    } catch (err) {
      // ignora se não existir
    }
  },
)
