migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('course_modules')

    // Adiciona unlock_all_lessons (bool) para admin master liberar sequência de aulas deste módulo
    if (!col.fields.getByName('unlock_all_lessons')) {
      col.fields.add(
        new BoolField({
          name: 'unlock_all_lessons',
          required: false,
        }),
      )
    }

    // Adiciona status (select: publicado | rascunho)
    if (!col.fields.getByName('status')) {
      col.fields.add(
        new SelectField({
          name: 'status',
          values: ['publicado', 'rascunho'],
          maxSelect: 1,
          required: false,
        }),
      )
    }

    // Adiciona highlight_color (text) para cor/destaque visual do módulo
    if (!col.fields.getByName('highlight_color')) {
      col.fields.add(
        new TextField({
          name: 'highlight_color',
          required: false,
        }),
      )
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('course_modules')
    if (col.fields.getByName('unlock_all_lessons')) {
      col.fields.removeByName('unlock_all_lessons')
    }
    if (col.fields.getByName('status')) {
      col.fields.removeByName('status')
    }
    if (col.fields.getByName('highlight_color')) {
      col.fields.removeByName('highlight_color')
    }
    app.save(col)
  },
)
