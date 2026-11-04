/// <reference path="../types.d.ts" />

migrate(
  (app) => {
    try {
      const usersCol = app.findCollectionByNameOrId('users')
      const postsCol = app.findCollectionByNameOrId('posts')

      let savedPostsCol
      try {
        savedPostsCol = app.findCollectionByNameOrId('saved_posts')
      } catch {
        savedPostsCol = null
      }

      if (!savedPostsCol) {
        const collection = new Collection({
          name: 'saved_posts',
          type: 'base',
          listRule: "@request.auth.id != '' && user = @request.auth.id",
          viewRule: "@request.auth.id != '' && user = @request.auth.id",
          createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
          updateRule: "@request.auth.id != '' && user = @request.auth.id",
          deleteRule: "@request.auth.id != '' && user = @request.auth.id",
          fields: [
            {
              name: 'user',
              type: 'relation',
              required: true,
              collectionId: usersCol.id,
              cascadeDelete: true,
              maxSelect: 1,
            },
            {
              name: 'post',
              type: 'relation',
              required: true,
              collectionId: postsCol.id,
              cascadeDelete: true,
              maxSelect: 1,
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
            'CREATE UNIQUE INDEX idx_saved_posts_user_post ON saved_posts (user, post)',
            'CREATE INDEX idx_saved_posts_user ON saved_posts (user)',
          ],
        })
        app.save(collection)
      }
    } catch (err) {
      console.warn('Erro ao criar coleção saved_posts:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('saved_posts')
      if (col) app.delete(col)
    } catch {}
  },
)
