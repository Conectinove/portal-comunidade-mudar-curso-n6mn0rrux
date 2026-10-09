migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('course_customizations')
      if (!col.fields.getByName('enabled_blocks')) {
        col.fields.add(
          new JSONField({
            name: 'enabled_blocks',
            maxSize: 1048576, // 1MB json
          }),
        )
        app.save(col)
      }
    } catch (err) {
      console.log('Migration 0083 warning:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('course_customizations')
      const field = col.fields.getByName('enabled_blocks')
      if (field) {
        col.fields.removeByName('enabled_blocks')
        app.save(col)
      }
    } catch (_) {}
  },
)
