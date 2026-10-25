migrate(
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('user_notification_prefs')
      if (!collection.fields.getByName('sales')) {
        collection.fields.add(
          new BoolField({
            name: 'sales',
            required: false,
          }),
        )
        app.save(collection)
      }
    } catch (_) {}
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('user_notification_prefs')
      const salesField = collection.fields.getByName('sales')
      if (salesField) {
        collection.fields.removeByName('sales')
        app.save(collection)
      }
    } catch (_) {}
  },
)
