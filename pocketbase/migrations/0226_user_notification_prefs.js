migrate(
  (app) => {
    let collection
    try {
      collection = app.findCollectionByNameOrId('user_notification_prefs')
    } catch (_) {
      const usersCollection = app.findCollectionByNameOrId('users')

      collection = new Collection({
        name: 'user_notification_prefs',
        type: 'base',
        listRule: "@request.auth.id != '' && user = @request.auth.id",
        viewRule: "@request.auth.id != '' && user = @request.auth.id",
        createRule: "@request.auth.id != '' && user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersCollection.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'comments_on_my_posts',
            type: 'bool',
            required: false,
          },
          {
            name: 'replies_to_my_comments',
            type: 'bool',
            required: false,
          },
          {
            name: 'likes_on_my_posts',
            type: 'bool',
            required: false,
          },
          {
            name: 'comments_on_commented_posts',
            type: 'bool',
            required: false,
          },
          {
            name: 'events_webinars',
            type: 'bool',
            required: false,
          },
          {
            name: 'forum_activities',
            type: 'bool',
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
          'CREATE UNIQUE INDEX idx_user_notif_prefs_user ON user_notification_prefs (user)',
        ],
      })

      app.save(collection)
    }
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('user_notification_prefs')
      app.delete(collection)
    } catch (_) {}
  },
)
