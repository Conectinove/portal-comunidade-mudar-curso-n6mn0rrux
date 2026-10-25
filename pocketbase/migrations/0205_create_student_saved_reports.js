migrate(
  (app) => {
    try {
      const existing = app.findCollectionByNameOrId('student_saved_reports')
      if (existing) {
        return
      }
    } catch (_) {}

    const collection = new Collection({
      name: 'student_saved_reports',
      type: 'base',
      listRule: "@request.auth.id != '' && user = @request.auth.id",
      viewRule: "@request.auth.id != '' && user = @request.auth.id",
      createRule: "@request.auth.id != '' && user = @request.auth.id",
      updateRule: "@request.auth.id != '' && user = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user = @request.auth.id",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: '_pb_users_auth_',
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'title',
          type: 'text',
          required: true,
        },
        {
          name: 'period_days',
          type: 'number',
        },
        {
          name: 'included_sections',
          type: 'json',
        },
        {
          name: 'notes',
          type: 'text',
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE INDEX idx_student_reports_user ON student_saved_reports (user)',
        'CREATE INDEX idx_student_reports_created ON student_saved_reports (created DESC)',
      ],
    })

    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('student_saved_reports')
      if (collection) {
        app.delete(collection)
      }
    } catch (_) {}
  },
)
