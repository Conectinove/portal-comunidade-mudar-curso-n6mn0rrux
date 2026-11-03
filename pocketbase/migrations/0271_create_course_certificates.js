migrate(
  (app) => {
    let col
    try {
      col = app.findCollectionByNameOrId('course_certificates')
    } catch (e) {
      col = null
    }

    if (!col) {
      const coursesCol = app.findCollectionByNameOrId('courses')
      const newCol = new Collection({
        name: 'course_certificates',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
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
            name: 'course',
            type: 'relation',
            required: true,
            collectionId: coursesCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'code', type: 'text', required: true },
          { name: 'issued_at', type: 'text', required: false },
          { name: 'score', type: 'number', required: false, min: 0, max: 100 },
          { name: 'student_name', type: 'text', required: false },
          { name: 'course_title', type: 'text', required: false },
          { name: 'instructor_name', type: 'text', required: false },
          { name: 'track', type: 'text', required: false },
          { name: 'duration_hours', type: 'number', required: false, min: 1 },
          { name: 'metadata', type: 'json', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_course_certificates_course ON course_certificates (course)',
          'CREATE INDEX idx_course_certificates_user ON course_certificates (user)',
          'CREATE UNIQUE INDEX idx_course_certificates_code ON course_certificates (code)',
          'CREATE UNIQUE INDEX idx_course_certificates_unique_user_course ON course_certificates (user, course)',
        ],
      })
      app.save(newCol)
    }
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('course_certificates')
      if (c) app.delete(c)
    } catch (e) {}
  },
)
