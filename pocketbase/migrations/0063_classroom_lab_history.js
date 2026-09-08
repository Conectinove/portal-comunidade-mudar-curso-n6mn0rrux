migrate(
  (app) => {
    const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')

    const historyCol = new Collection({
      name: 'classroom_lab_history',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'lesson',
          type: 'relation',
          required: false,
          collectionId: lessonsCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'user',
          type: 'relation',
          required: false,
          collectionId: usersCol.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'type',
          type: 'text',
          required: true,
        },
        {
          name: 'summary',
          type: 'text',
          required: true,
        },
        {
          name: 'prompt',
          type: 'text',
          required: false,
        },
        {
          name: 'lab_config_snapshot',
          type: 'json',
          required: false,
        },
        {
          name: 'audit_result',
          type: 'json',
          required: false,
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
        'CREATE INDEX idx_lab_history_lesson ON classroom_lab_history (lesson)',
        'CREATE INDEX idx_lab_history_created ON classroom_lab_history (created DESC)',
      ],
    })

    app.save(historyCol)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('classroom_lab_history')
      app.delete(col)
    } catch (_) {}
  },
)
