// pocketbase/migrations/0146_expand_landing_pages_features.js
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('landing_pages')

    // 1. modo_render: 'builder' (padrão blocos/visual), 'html_importado' (HTML completo standalone/full-bleed), 'embed_url' (página externa embutida full-page)
    if (!col.fields.getByName('modo_render')) {
      col.fields.add(
        new SelectField({
          name: 'modo_render',
          values: ['builder', 'html_importado', 'embed_url'],
          maxSelect: 1,
        }),
      )
    }

    // 2. html_raw: armazena o HTML completo importado pelo admin (arquivo ou colado)
    if (!col.fields.getByName('html_raw')) {
      col.fields.add(
        new EditorField({
          name: 'html_raw',
          maxSize: 10485760, // até 10MB para HTMLs ricos
        }),
      )
    }

    // 3. embed_url: URL externa para importar página embed inteira
    if (!col.fields.getByName('embed_url')) {
      col.fields.add(
        new TextField({
          name: 'embed_url',
        }),
      )
    }

    // 4. canonical_url: URL canônica para SEO
    if (!col.fields.getByName('canonical_url')) {
      col.fields.add(
        new TextField({
          name: 'canonical_url',
        }),
      )
    }

    // 5. robots: controle de indexação (index,follow | noindex,nofollow | etc)
    if (!col.fields.getByName('robots')) {
      col.fields.add(
        new TextField({
          name: 'robots',
        }),
      )
    }

    // 6. json_ld: dados estruturados customizados ou enriquecidos
    if (!col.fields.getByName('json_ld')) {
      col.fields.add(
        new JSONField({
          name: 'json_ld',
        }),
      )
    }

    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('landing_pages')
      const fieldsToRemove = [
        'modo_render',
        'html_raw',
        'embed_url',
        'canonical_url',
        'robots',
        'json_ld',
      ]
      for (let i = 0; i < fieldsToRemove.length; i++) {
        const f = col.fields.getByName(fieldsToRemove[i])
        if (f) col.fields.remove(f)
      }
      app.save(col)
    } catch (_) {}
  },
)
