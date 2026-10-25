migrate(
  (app) => {
    const usersCollectionId = '_pb_users_auth_'

    const collection = new Collection({
      name: 'boletim_reengagement_campaigns',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || created_by = @request.auth.id)",
      viewRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || created_by = @request.auth.id)",
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
      fields: [
        { name: 'title', type: 'text', required: true, max: 200 },
        {
          name: 'channel',
          type: 'select',
          values: ['email', 'whatsapp', 'ambos'],
          maxSelect: 1,
          required: true,
        },
        { name: 'active', type: 'bool' },
        { name: 'created_by', type: 'relation', collectionId: usersCollectionId, maxSelect: 1 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })

    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('boletim_reengagement_campaigns')
    app.delete(collection)
  },
)
