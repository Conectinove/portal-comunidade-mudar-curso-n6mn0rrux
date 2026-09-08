migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')

    // 1. Criar coleção 'ambassador_milestones'
    try {
      app.findCollectionByNameOrId('ambassador_milestones')
    } catch (_) {
      const ambassadorMilestones = new Collection({
        name: 'ambassador_milestones',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
        viewRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin')",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'", // criado via hook/endpoint com segurança
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'user',
            type: 'relation',
            collectionId: usersCol.id,
            required: true,
            maxSelect: 1,
          },
          {
            name: 'level_key',
            type: 'select',
            required: true,
            values: ['bronze', 'prata', 'ouro', 'diamante'],
            maxSelect: 1,
          },
          { name: 'level_title', type: 'text', required: true },
          { name: 'friends_threshold', type: 'number', required: true, min: 1 },
          { name: 'bonus_xp', type: 'number', required: true, min: 1 },
          { name: 'awarded_at', type: 'date', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_ambassador_user_level ON ambassador_milestones (user, level_key)',
          'CREATE INDEX idx_ambassador_user ON ambassador_milestones (user)',
        ],
      })
      app.save(ambassadorMilestones)
    }

    // 2. Preencher um sample PDF para algum material de estudo caso esteja sem arquivo físico
    // Deixando o campo file nos study_materials pronto para upload
  },
  (app) => {
    try {
      const ambassadorMilestones = app.findCollectionByNameOrId('ambassador_milestones')
      app.delete(ambassadorMilestones)
    } catch (_) {}
  },
)
