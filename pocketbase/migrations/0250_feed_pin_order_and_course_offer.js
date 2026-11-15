/// <reference path="../pb_data/types.d.ts" />
// Migração idempotente (0250): frentes 1 e 3 do feed.
// - posts.pin_order (número): data/ordem de fixação para ordenar fixados no topo.
// - posts.promoted_course (relação 1:1 com courses): curso divulgado no post (oferta).
// Não destrutiva: apenas adiciona campos que ainda não existem.
migrate(
  (app) => {
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      if (postsCol) {
        let hasPinOrder = false
        try {
          hasPinOrder = Boolean(postsCol.fields.getByName('pin_order'))
        } catch (_) {
          hasPinOrder = false
        }
        if (!hasPinOrder) {
          postsCol.fields.add(
            new NumberField({
              name: 'pin_order',
              required: false,
            }),
          )
          app.save(postsCol)
        }

        let hasPromotedCourse = false
        try {
          hasPromotedCourse = Boolean(postsCol.fields.getByName('promoted_course'))
        } catch (_) {
          hasPromotedCourse = false
        }
        if (!hasPromotedCourse) {
          const coursesCol = app.findCollectionByNameOrId('courses')
          postsCol.fields.add(
            new RelationField({
              name: 'promoted_course',
              required: false,
              maxSelect: 1,
              collectionId: coursesCol ? coursesCol.id : '',
              cascadeDelete: false,
            }),
          )
          app.save(postsCol)
        }
      }
    } catch (err) {
      console.log('Aviso migração 0250 (posts):', err)
    }
  },
  (app) => {
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      if (postsCol) {
        try {
          postsCol.fields.removeByName('promoted_course')
        } catch (_) {}
        try {
          postsCol.fields.removeByName('pin_order')
        } catch (_) {}
        app.save(postsCol)
      }
    } catch (_) {}
  },
)
