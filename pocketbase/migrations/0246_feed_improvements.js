/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Adicionar content_blocks nas coleções posts e central_posts se ainda não tiver
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      if (postsCol) {
        let hasContentBlocks = false
        try {
          hasContentBlocks = Boolean(postsCol.fields.getByName('content_blocks'))
        } catch (_) {
          hasContentBlocks = false
        }
        if (!hasContentBlocks) {
          postsCol.fields.add(
            new JSONField({
              name: 'content_blocks',
              required: false,
            }),
          )
          app.save(postsCol)
        }
      }
    } catch (err) {
      console.log('Aviso ao adicionar content_blocks em posts:', err)
    }

    try {
      const centralPostsCol = app.findCollectionByNameOrId('central_posts')
      if (centralPostsCol) {
        let hasContentBlocks = false
        try {
          hasContentBlocks = Boolean(centralPostsCol.fields.getByName('content_blocks'))
        } catch (_) {
          hasContentBlocks = false
        }
        if (!hasContentBlocks) {
          centralPostsCol.fields.add(
            new JSONField({
              name: 'content_blocks',
              required: false,
            }),
          )
          app.save(centralPostsCol)
        }
      }
    } catch (err) {
      console.log('Aviso ao adicionar content_blocks em central_posts:', err)
    }

    // 2. Adicionar likes_count em post_comments e ajustar updateRule para curtidas
    try {
      const postCommentsCol = app.findCollectionByNameOrId('post_comments')
      if (postCommentsCol) {
        let hasLikes = false
        try {
          hasLikes = Boolean(postCommentsCol.fields.getByName('likes_count'))
        } catch (_) {
          hasLikes = false
        }
        if (!hasLikes) {
          postCommentsCol.fields.add(
            new NumberField({
              name: 'likes_count',
              required: false,
            }),
          )
        }

        // Permite que qualquer usuário autenticado comente, e atualizar curtidas ou editar próprio
        postCommentsCol.createRule = "@request.auth.id != '' && author = @request.auth.id"
        postCommentsCol.updateRule =
          "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.body.likes_count:changed = true)"
        postCommentsCol.deleteRule =
          "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')"

        app.save(postCommentsCol)
      }
    } catch (err) {
      console.log('Aviso ao ajustar post_comments:', err)
    }
  },
  (app) => {
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      if (postsCol) {
        try {
          postsCol.fields.removeByName('content_blocks')
          app.save(postsCol)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
