/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Coleção central_posts
    try {
      const centralPostsCol = app.findCollectionByNameOrId('central_posts')
      if (centralPostsCol) {
        const fieldsToAdd = [
          { name: 'content_blocks', type: 'json' },
          { name: 'advanced_styles', type: 'json' },
          { name: 'canvas_bg_color', type: 'text' },
          { name: 'post_bg_color', type: 'text' },
          { name: 'border_color', type: 'text' },
          { name: 'margin_px', type: 'number' },
          { name: 'padding_px', type: 'number' },
          { name: 'border_radius_px', type: 'number' },
          { name: 'border_width_px', type: 'number' },
        ]

        for (const f of fieldsToAdd) {
          let exists = false
          try {
            exists = Boolean(centralPostsCol.fields.getByName(f.name))
          } catch (_) {
            exists = false
          }
          if (!exists) {
            if (f.type === 'text') {
              centralPostsCol.fields.add(new TextField({ name: f.name, required: false }))
            } else if (f.type === 'number') {
              centralPostsCol.fields.add(new NumberField({ name: f.name, required: false }))
            } else if (f.type === 'json') {
              centralPostsCol.fields.add(new JSONField({ name: f.name, required: false }))
            }
          }
        }
        app.save(centralPostsCol)
      }
    } catch (e) {
      console.log('Migração 0266 (central_posts):', e)
    }

    // 2. Coleção posts (espelho de feed)
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      if (postsCol) {
        const fieldsToAdd = [
          { name: 'content_blocks', type: 'json' },
          { name: 'blocks', type: 'json' },
          { name: 'advanced_styles', type: 'json' },
          { name: 'canvas_bg_color', type: 'text' },
          { name: 'post_bg_color', type: 'text' },
          { name: 'border_color', type: 'text' },
          { name: 'margin_px', type: 'number' },
          { name: 'padding_px', type: 'number' },
          { name: 'border_radius_px', type: 'number' },
          { name: 'border_width_px', type: 'number' },
        ]

        for (const f of fieldsToAdd) {
          let exists = false
          try {
            exists = Boolean(postsCol.fields.getByName(f.name))
          } catch (_) {
            exists = false
          }
          if (!exists) {
            if (f.type === 'text') {
              postsCol.fields.add(new TextField({ name: f.name, required: false }))
            } else if (f.type === 'number') {
              postsCol.fields.add(new NumberField({ name: f.name, required: false }))
            } else if (f.type === 'json') {
              postsCol.fields.add(new JSONField({ name: f.name, required: false }))
            }
          }
        }
        app.save(postsCol)
      }
    } catch (e) {
      console.log('Migração 0266 (posts):', e)
    }
  },
  () => {
    // Reversão no-op segura para não apagar dados existentes
  },
)
