/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Garantir campo lesson_structure (JSON) em classroom_lessons e class_lessons
    const collectionsToUpdate = ['classroom_lessons', 'class_lessons']
    for (const colName of collectionsToUpdate) {
      try {
        const col = app.findCollectionByNameOrId(colName)
        if (col) {
          let hasField = false
          try {
            hasField = Boolean(col.fields.getByName('lesson_structure'))
          } catch (_) {
            hasField = false
          }
          if (!hasField) {
            col.fields.add(
              new JSONField({
                name: 'lesson_structure',
                required: false,
              }),
            )
            app.save(col)
            console.log(`Campo lesson_structure adicionado com sucesso em ${colName}`)
          }
        }
      } catch (err) {
        console.log(`Aviso ao adicionar lesson_structure em ${colName}:`, err)
      }
    }

    // 2. Garantir content_blocks em classroom_lessons também se ausente
    try {
      const col = app.findCollectionByNameOrId('classroom_lessons')
      if (col) {
        let hasCb = false
        try {
          hasCb = Boolean(col.fields.getByName('content_blocks'))
        } catch (_) {
          hasCb = false
        }
        if (!hasCb) {
          col.fields.add(
            new JSONField({
              name: 'content_blocks',
              required: false,
            }),
          )
          app.save(col)
        }
      }
    } catch (err) {
      console.log('Aviso ao adicionar content_blocks em classroom_lessons:', err)
    }
  },
  (app) => {
    for (const colName of ['classroom_lessons', 'class_lessons']) {
      try {
        const col = app.findCollectionByNameOrId(colName)
        if (col) {
          try {
            col.fields.removeByName('lesson_structure')
            app.save(col)
          } catch (_) {}
        }
      } catch (_) {}
    }
  },
)
