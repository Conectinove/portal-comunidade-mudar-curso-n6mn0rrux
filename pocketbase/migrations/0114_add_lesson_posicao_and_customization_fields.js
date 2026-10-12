migrate(
  (app) => {
    // 1. Estender classroom_lessons com os campos: id_da_aula, posicao, professor_ia
    const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')
    if (!lessonsCol.fields.getByName('id_da_aula')) {
      lessonsCol.fields.add(new TextField({ name: 'id_da_aula' }))
    }
    if (!lessonsCol.fields.getByName('posicao')) {
      lessonsCol.fields.add(new NumberField({ name: 'posicao', min: 1 }))
    }
    if (!lessonsCol.fields.getByName('professor_ia')) {
      lessonsCol.fields.add(new TextField({ name: 'professor_ia' }))
    }
    app.save(lessonsCol)

    // 2. Estender course_customizations com onboarding_config e landing_page_config
    const customCol = app.findCollectionByNameOrId('course_customizations')
    if (!customCol.fields.getByName('onboarding_config')) {
      customCol.fields.add(new JSONField({ name: 'onboarding_config', maxSize: 2097152 }))
    }
    if (!customCol.fields.getByName('landing_page_config')) {
      customCol.fields.add(new JSONField({ name: 'landing_page_config', maxSize: 5242880 }))
    }
    app.save(customCol)
  },
  (app) => {
    // Rollback
  },
)
