/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const postsCol = app.findCollectionByNameOrId('posts')
    if (postsCol) {
      const fieldsToAdd = [
        { name: 'canvas_bg_color', type: 'text' },
        { name: 'post_bg_color', type: 'text' },
        { name: 'border_color', type: 'text' },
        { name: 'margin_px', type: 'number' },
        { name: 'padding_px', type: 'number' },
        { name: 'border_radius_px', type: 'number' },
        { name: 'border_width_px', type: 'number' },
        { name: 'advanced_styles', type: 'json' },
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
  },
  (app) => {
    const postsCol = app.findCollectionByNameOrId('posts')
    if (postsCol) {
      const fieldNames = [
        'canvas_bg_color',
        'post_bg_color',
        'border_color',
        'margin_px',
        'padding_px',
        'border_radius_px',
        'border_width_px',
        'advanced_styles',
      ]
      for (const name of fieldNames) {
        try {
          postsCol.fields.removeByName(name)
        } catch (_) {}
      }
      app.save(postsCol)
    }
  },
)
