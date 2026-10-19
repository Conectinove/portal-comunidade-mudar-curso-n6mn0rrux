migrate(
  (app) => {
    const enrollments = app.findCollectionByNameOrId('enrollments')
    if (!enrollments.fields.getByName('notes')) {
      enrollments.fields.add(new TextField({ name: 'notes' }))
    }
    if (!enrollments.fields.getByName('justificativa_cancelamento')) {
      enrollments.fields.add(new TextField({ name: 'justificativa_cancelamento' }))
    }
    app.save(enrollments)
  },
  (app) => {
    const enrollments = app.findCollectionByNameOrId('enrollments')
    const field1 = enrollments.fields.getByName('justificativa_cancelamento')
    if (field1) {
      enrollments.fields.remove(field1)
    }
    app.save(enrollments)
  },
)
