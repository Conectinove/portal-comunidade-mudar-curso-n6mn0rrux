migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('classroom_lessons')
    if (!col.fields.getByName('module_id')) {
      col.fields.add(
        new TextField({
          name: 'module_id',
          required: false,
        }),
      )
      app.save(col)
    }
    try {
      col.addIndex('idx_classroom_lessons_module', false, 'module_id', '')
      app.save(col)
    } catch (_) {
      // index pode já existir ou ser opcional
    }
  },
  (app) => {
    const col = app.findCollectionByNameOrId('classroom_lessons')
    const field = col.fields.getByName('module_id')
    if (field) {
      col.fields.removeById(field.id)
      app.save(col)
    }
  },
)
