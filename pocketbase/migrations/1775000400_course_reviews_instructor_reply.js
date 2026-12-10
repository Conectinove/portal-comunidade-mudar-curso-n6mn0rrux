// Migração: campos de resposta do instrutor na coleção course_reviews.
// instructor_reply (texto, editável pelo instrutor/admin) + instructor_reply_at (data).
// Convenção JSVM: NUNCA .set() em Collection — atribuição direta de propriedades.

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('course_reviews')

    if (!col.fields.getByName('instructor_reply')) {
      col.fields.add(new TextField({ name: 'instructor_reply', max: 2000 }))
    }
    if (!col.fields.getByName('instructor_reply_at')) {
      col.fields.add(
        new AutodateField({ name: 'instructor_reply_at', onCreate: false, onUpdate: true }),
      )
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('course_reviews')
    const f1 = col.fields.getByName('instructor_reply')
    if (f1) col.fields.removeByName('instructor_reply')
    const f2 = col.fields.getByName('instructor_reply_at')
    if (f2) col.fields.removeByName('instructor_reply_at')
    app.save(col)
  },
)
