/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')

    const userEmbeds = new Collection({
      name: 'user_embeds',
      type: 'base',
      listRule: '@request.auth.id != "" && user = @request.auth.id',
      viewRule: '@request.auth.id != "" && user = @request.auth.id',
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != "" && user = @request.auth.id',
      deleteRule: '@request.auth.id != "" && user = @request.auth.id',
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
          name: 'title',
          type: 'text',
          required: true,
        },
        {
          name: 'source_url',
          type: 'text',
          required: true,
        },
        {
          name: 'embed_type',
          type: 'select',
          values: ['youtube', 'vimeo', 'spotify', 'drive', 'iframe', 'generic'],
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_user_embeds_user ON user_embeds (user)'],
    })
    app.save(userEmbeds)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('user_embeds')
      app.delete(col)
    } catch (_) {}
  },
)
