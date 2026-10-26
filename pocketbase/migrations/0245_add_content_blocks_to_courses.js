/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('courses')
    collection.fields.add(
      new JSONField({
        name: 'content_blocks',
        required: false,
      }),
    )
    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('courses')
    collection.fields.removeByName('content_blocks')
    app.save(collection)
  },
)
