migrate(
  (app) => {
    // 1. Criar collection user_post_states se não existir
    let userPostStatesCol
    try {
      userPostStatesCol = app.findCollectionByNameOrId('user_post_states')
    } catch {
      userPostStatesCol = null
    }

    if (!userPostStatesCol) {
      const usersCol = app.findCollectionByNameOrId('users')
      const postsCol = app.findCollectionByNameOrId('posts')

      const collection = new Collection({
        name: 'user_post_states',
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
            name: 'post',
            type: 'relation',
            required: true,
            collectionId: postsCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'saved',
            type: 'bool',
          },
          {
            name: 'hidden',
            type: 'bool',
          },
          {
            name: 'following',
            type: 'bool',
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
          'CREATE UNIQUE INDEX idx_user_post_states_pair ON user_post_states (user, post)',
          'CREATE INDEX idx_user_post_states_saved ON user_post_states (user, saved)',
          'CREATE INDEX idx_user_post_states_hidden ON user_post_states (user, hidden)',
        ],
      })
      app.save(collection)
    }

    // 2. Registrar configuração default no app_settings para feed_thematic_series_enabled (default: false)
    try {
      const settingsCol = app.findCollectionByNameOrId('app_settings')
      try {
        settingsCol.findFirstRecordByFilter("key = 'feed_thematic_series_enabled'")
      } catch {
        const record = new Record(settingsCol, {
          key: 'feed_thematic_series_enabled',
          value_bool: false,
          value_text: 'false',
          description: 'Exibir Séries Temáticas no Feed (habilitado pelo Admin Master)',
        })
        app.save(record)
      }
    } catch (err) {
      console.warn('Aviso ao configurar feed_thematic_series_enabled:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('user_post_states')
      if (col) app.delete(col)
    } catch {}
  },
)
