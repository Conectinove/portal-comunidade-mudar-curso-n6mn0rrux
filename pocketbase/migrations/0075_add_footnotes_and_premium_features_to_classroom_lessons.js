// 0075_add_footnotes_and_premium_features_to_classroom_lessons.js
// Adiciona campos JSON 'footnotes' e 'premium_features' à coleção classroom_lessons

migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('classroom_lessons')

    if (!collection.fields.getByName('footnotes')) {
      collection.fields.add(
        new JSONField({
          name: 'footnotes',
          required: false,
        }),
      )
    }

    if (!collection.fields.getByName('premium_features')) {
      collection.fields.add(
        new JSONField({
          name: 'premium_features',
          required: false,
        }),
      )
    }

    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('classroom_lessons')
      const footnotesField = collection.fields.getByName('footnotes')
      if (footnotesField) {
        collection.fields.removeByName('footnotes')
      }
      const premiumFeaturesField = collection.fields.getByName('premium_features')
      if (premiumFeaturesField) {
        collection.fields.removeByName('premium_features')
      }
      app.save(collection)
    } catch (_) {}
  },
)
