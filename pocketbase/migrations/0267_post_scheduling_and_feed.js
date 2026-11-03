/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    try {
      const postsCollection = app.findCollectionByNameOrId('posts')
      if (postsCollection) {
        let changed = false
        if (!postsCollection.fields.getByName('scheduled_at')) {
          postsCollection.fields.add(
            new DateField({
              name: 'scheduled_at',
              required: false,
            }),
          )
          changed = true
        }
        if (changed) {
          app.save(postsCollection)
        }
      }
    } catch (err) {
      console.log('[Migration 0267] Erro ao adicionar scheduled_at em posts:', err)
    }

    try {
      const centralPostsCollection = app.findCollectionByNameOrId('central_posts')
      if (centralPostsCollection) {
        let changed = false
        if (!centralPostsCollection.fields.getByName('scheduled_at')) {
          centralPostsCollection.fields.add(
            new DateField({
              name: 'scheduled_at',
              required: false,
            }),
          )
          changed = true
        }
        if (changed) {
          app.save(centralPostsCollection)
        }
      }
    } catch (err) {
      console.log('[Migration 0267] Erro ao verificar scheduled_at em central_posts:', err)
    }
  },
  (app) => {
    // rollback silencioso
  },
)
