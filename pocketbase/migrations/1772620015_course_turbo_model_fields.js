// pocketbase/migrations/1772620015_course_turbo_model_fields.js
migrate(
  (app) => {
    try {
      const coursesCol = app.findCollectionByNameOrId('courses')
      let changed = false

      if (!coursesCol.fields.getByName('turbo_metadata')) {
        coursesCol.fields.add(
          new JSONField({
            name: 'turbo_metadata',
            required: false,
          }),
        )
        changed = true
      }

      if (!coursesCol.fields.getByName('final_delivery')) {
        coursesCol.fields.add(
          new JSONField({
            name: 'final_delivery',
            required: false,
          }),
        )
        changed = true
      }

      if (!coursesCol.fields.getByName('weekly_pace')) {
        coursesCol.fields.add(
          new JSONField({
            name: 'weekly_pace',
            required: false,
          }),
        )
        changed = true
      }

      if (!coursesCol.fields.getByName('duration_weeks')) {
        coursesCol.fields.add(
          new TextField({
            name: 'duration_weeks',
            required: false,
          }),
        )
        changed = true
      }

      if (changed) {
        app.save(coursesCol)
      }
    } catch (e) {
      console.log('Aviso ao aplicar migração de campos turbo em courses:', String(e))
    }
  },
  (app) => {
    // Revert opcional
  },
)
