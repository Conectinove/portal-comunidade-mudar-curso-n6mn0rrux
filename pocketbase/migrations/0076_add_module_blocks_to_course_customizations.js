migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('course_customizations')
      if (!col.fields.getByName('module_blocks')) {
        col.fields.add(
          new JSONField({
            name: 'module_blocks',
            maxSize: 2097152, // 2MB json
          }),
        )
        app.save(col)
      }
    } catch (err) {
      console.log('Migration 0076 warning:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('course_customizations')
      const field = col.fields.getByName('module_blocks')
      if (field) {
        col.fields.removeByName('module_blocks')
        app.save(col)
      }
    } catch (_) {}
  },
)
