migrate(
  (app) => {
    // 1. Criar coleção course_reviews se não existir
    let reviewsCol
    try {
      reviewsCol = app.findCollectionByNameOrId('course_reviews')
    } catch (e) {
      reviewsCol = null
    }

    if (!reviewsCol) {
      const coursesCol = app.findCollectionByNameOrId('courses')
      const col = new Collection({
        name: 'course_reviews',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'course',
            type: 'relation',
            required: true,
            collectionId: coursesCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'user_name', type: 'text', required: false },
          { name: 'rating', type: 'number', required: true, min: 1, max: 5 },
          { name: 'comment', type: 'text', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_course_reviews_course ON course_reviews (course)',
          'CREATE INDEX idx_course_reviews_user ON course_reviews (user)',
          'CREATE UNIQUE INDEX idx_course_reviews_unique_user_course ON course_reviews (course, user)',
        ],
      })
      app.save(col)
    }

    // 2. Garantir campo rating na tabela courses se ainda não existir
    try {
      const coursesCol = app.findCollectionByNameOrId('courses')
      let hasRating = false
      for (const field of coursesCol.fields) {
        if (field.name === 'rating') {
          hasRating = true
          break
        }
      }
      if (!hasRating) {
        coursesCol.fields.add(
          new NumberField({
            name: 'rating',
            min: 0,
            max: 5,
          }),
        )
        app.save(coursesCol)
      }
    } catch (e) {
      // Ignora se o campo já existir
    }
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('course_reviews')
      if (c) app.delete(c)
    } catch (e) {}
  },
)
