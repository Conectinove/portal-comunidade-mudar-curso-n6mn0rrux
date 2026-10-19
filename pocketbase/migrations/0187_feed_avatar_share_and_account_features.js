// Migração 0187 — Avatar personalizado, compartilhamento no feed e opções avançadas de conta
// 1. users: avatar_config (json) e is_online (bool)
// 2. posts: shares_count (number) e inclusão de 'rascunho' em status
// 3. feed_share_events: rastreamento de compartilhamentos de posts (canal, autor, url)
// 4. user_post_history: histórico de posts visitados/interagidos pelo usuário
migrate(
  (app) => {
    // 1. users: campos avatar_config e is_online
    try {
      const users = app.findCollectionByNameOrId('users')
      if (!users.fields.getByName('avatar_config')) {
        users.fields.add(
          new JSONField({
            name: 'avatar_config',
            required: false,
          }),
        )
      }
      if (!users.fields.getByName('is_online')) {
        users.fields.add(
          new BoolField({
            name: 'is_online',
            required: false,
          }),
        )
      }
      app.save(users)
    } catch (err) {
      console.log('users schema update notice:', err)
    }

    // 2. posts: shares_count e atualização do status para aceitar 'rascunho'
    const posts = app.findCollectionByNameOrId('posts')
    if (!posts.fields.getByName('shares_count')) {
      posts.fields.add(
        new NumberField({
          name: 'shares_count',
          required: false,
          min: 0,
        }),
      )
    }

    const statusField = posts.fields.getByName('status')
    if (statusField && statusField.values) {
      if (!statusField.values.includes('rascunho')) {
        statusField.values = [...statusField.values, 'rascunho']
      }
    }
    app.save(posts)

    // Backfill shares_count = 0 caso seja null
    try {
      app.db().newQuery('UPDATE posts SET shares_count = 0 WHERE shares_count IS NULL').execute()
    } catch (e) {
      console.log('posts shares_count backfill notice:', e)
    }

    // 3. Coleção feed_share_events
    let feedShares = null
    try {
      feedShares = app.findCollectionByNameOrId('feed_share_events')
    } catch (_) {
      feedShares = null
    }

    if (!feedShares) {
      const shareCol = new Collection({
        name: 'feed_share_events',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: '',
        updateRule: null,
        deleteRule: null,
        fields: [
          {
            name: 'post',
            type: 'relation',
            required: true,
            collectionId: posts.id,
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'shared_by',
            type: 'relation',
            required: false,
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
            cascadeDelete: false,
          },
          {
            name: 'channel',
            type: 'select',
            required: true,
            values: [
              'copiar_link',
              'whatsapp',
              'telegram',
              'facebook',
              'email',
              'incorporar',
              'mais',
            ],
            maxSelect: 1,
          },
          {
            name: 'share_url',
            type: 'text',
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
          'CREATE INDEX idx_feed_share_events_post ON feed_share_events (post)',
          'CREATE INDEX idx_feed_share_events_shared_by ON feed_share_events (shared_by)',
        ],
      })
      app.save(shareCol)
    }

    // 4. Coleção user_post_history
    let historyCol = null
    try {
      historyCol = app.findCollectionByNameOrId('user_post_history')
    } catch (_) {
      historyCol = null
    }

    if (!historyCol) {
      const histCol = new Collection({
        name: 'user_post_history',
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
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'post',
            type: 'relation',
            required: true,
            collectionId: posts.id,
            maxSelect: 1,
            cascadeDelete: true,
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
          'CREATE INDEX idx_user_post_history_user ON user_post_history (user)',
          'CREATE INDEX idx_user_post_history_post ON user_post_history (post)',
        ],
      })
      app.save(histCol)
    }
  },
  (app) => {
    try {
      const histCol = app.findCollectionByNameOrId('user_post_history')
      if (histCol) app.delete(histCol)
    } catch (_) {}

    try {
      const shareCol = app.findCollectionByNameOrId('feed_share_events')
      if (shareCol) app.delete(shareCol)
    } catch (_) {}

    try {
      const posts = app.findCollectionByNameOrId('posts')
      if (posts.fields.getByName('shares_count')) {
        posts.fields.removeByName('shares_count')
      }
      app.save(posts)
    } catch (_) {}

    try {
      const users = app.findCollectionByNameOrId('users')
      if (users.fields.getByName('avatar_config')) {
        users.fields.removeByName('avatar_config')
      }
      if (users.fields.getByName('is_online')) {
        users.fields.removeByName('is_online')
      }
      app.save(users)
    } catch (_) {}
  },
)
