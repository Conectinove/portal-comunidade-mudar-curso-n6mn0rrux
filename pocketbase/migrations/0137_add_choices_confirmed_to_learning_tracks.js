// 0137_add_choices_confirmed_to_learning_tracks.js
// Adiciona os campos 'choices_confirmed' e 'status' à coleção learning_tracks
// Permite ao usuário/admin marcar e persistir a conclusão das escolhas de cursos da trilha/série

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('learning_tracks')
    if (!col) return

    let changed = false

    if (!col.fields.getByName('choices_confirmed')) {
      col.fields.add(
        new BoolField({
          name: 'choices_confirmed',
          required: false,
        }),
      )
      changed = true
    }

    if (!col.fields.getByName('status')) {
      col.fields.add(
        new SelectField({
          name: 'status',
          required: false,
          values: ['em_andamento', 'concluida', 'rascunho'],
          maxSelect: 1,
        }),
      )
      changed = true
    }

    if (changed) {
      app.save(col)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('learning_tracks')
      if (!col) return
      let changed = false
      if (col.fields.getByName('choices_confirmed')) {
        col.fields.removeByName('choices_confirmed')
        changed = true
      }
      if (col.fields.getByName('status')) {
        col.fields.removeByName('status')
        changed = true
      }
      if (changed) {
        app.save(col)
      }
    } catch {
      /* ok */
    }
  },
)
