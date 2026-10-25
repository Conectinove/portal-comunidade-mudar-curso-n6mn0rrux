migrate(
  (app) => {
    try {
      const existing = app.findCollectionByNameOrId('course_feedback')
      if (existing) {
        return
      }
    } catch (_) {}

    const usersCol = app.findCollectionByNameOrId('users')
    const coursesCol = app.findCollectionByNameOrId('courses')

    const courseFeedback = new Collection({
      name: 'course_feedback',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != '' && user = @request.auth.id",
      updateRule:
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
      deleteRule:
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: usersCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'course',
          type: 'relation',
          required: true,
          collectionId: coursesCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'rating',
          type: 'number',
          required: true,
          min: 1,
          max: 5,
        },
        {
          name: 'comment',
          type: 'text',
          required: false,
        },
        {
          name: 'modulo',
          type: 'text',
          required: false,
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
        'CREATE INDEX idx_cf_user ON course_feedback (user)',
        'CREATE INDEX idx_cf_course ON course_feedback (course)',
        'CREATE INDEX idx_cf_rating ON course_feedback (rating)',
      ],
    })

    app.save(courseFeedback)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('course_feedback')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
