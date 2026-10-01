// 0072_add_materials_to_classroom_lessons.js
// Adiciona campo 'materials' (JSON) na coleção classroom_lessons para suportar
// materiais de apoio por aula gerados por IA ou manuais (mesmo modelo dos bônus: PDF, Checklist, Template, etc.)

migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('classroom_lessons')
    if (!collection) return

    const existingField = collection.fields.getByName('materials')
    if (!existingField) {
      collection.fields.addAt(
        collection.fields.length,
        new JSONField({
          name: 'materials',
          required: false,
          maxSize: 2000000,
        }),
      )
      app.save(collection)
    }
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('classroom_lessons')
    if (!collection) return

    const existingField = collection.fields.getByName('materials')
    if (existingField) {
      collection.fields.removeByName('materials')
      app.save(collection)
    }
  },
)
