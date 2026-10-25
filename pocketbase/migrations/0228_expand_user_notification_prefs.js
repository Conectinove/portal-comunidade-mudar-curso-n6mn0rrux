migrate(
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('user_notification_prefs')

      if (!collection.fields.getByName('daily_digest_enabled')) {
        collection.fields.add(
          new BoolField({
            name: 'daily_digest_enabled',
            required: false,
          }),
        )
      }

      if (!collection.fields.getByName('muted_posts')) {
        collection.fields.add(
          new JSONField({
            name: 'muted_posts',
            required: false,
          }),
        )
      }

      if (!collection.fields.getByName('comments_paused_until')) {
        collection.fields.add(
          new DateField({
            name: 'comments_paused_until',
            required: false,
          }),
        )
      }

      app.save(collection)
    } catch (err) {
      console.error('Erro na migracao 0228_expand_user_notification_prefs:', err)
    }
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('user_notification_prefs')
      if (collection.fields.getByName('daily_digest_enabled')) {
        collection.fields.removeByName('daily_digest_enabled')
      }
      if (collection.fields.getByName('muted_posts')) {
        collection.fields.removeByName('muted_posts')
      }
      if (collection.fields.getByName('comments_paused_until')) {
        collection.fields.removeByName('comments_paused_until')
      }
      app.save(collection)
    } catch (_) {}
  },
)
