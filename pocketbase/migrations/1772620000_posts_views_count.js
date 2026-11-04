migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('posts')
    if (collection) {
      const existing = collection.fields.getByName('views_count')
      if (!existing) {
        collection.fields.add(
          new NumberField({
            name: 'views_count',
          }),
        )
        app.save(collection)
      }
    }
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('posts')
    if (collection) {
      collection.fields.removeByName('views_count')
      app.save(collection)
    }
  },
)
