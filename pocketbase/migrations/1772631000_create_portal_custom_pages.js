/// <reference path="../pb_data/types.d.ts" />
// 0.0.901 — Cria a coleção portal_custom_pages (páginas avançadas do hub /portais)
migrate(
  (app) => {
    const collection = new Collection({
      type: 'base',
      name: 'portal_custom_pages',
      // Índice único de slug na gramática aceita pelo PocketBase (array `indexes`,
      // mesmo padrão das migrações 0001/0005/0007).
      indexes: [
        'CREATE UNIQUE INDEX idx_portal_custom_pages_slug_unique ON portal_custom_pages (slug)',
      ],
      listRule: '',
      viewRule: '',
      // Gramática de regras do PocketBase: usa @request.auth.* (não "auth_record")
      createRule: '@request.auth.id != ""',
      updateRule: '@request.auth.id != ""',
      deleteRule: '@request.auth.id != ""',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          presentable: true,
          max: 120,
        },
        {
          name: 'slug',
          type: 'text',
          required: true,
          presentable: false,
          max: 120,
        },
        {
          name: 'mode',
          type: 'select',
          required: true,
          maxSelect: 1,
          values: ['embed', 'external', 'html_iframe'],
        },
        // Conteúdo: URL https para embed/external ou src extraída do iframe colado
        {
          name: 'source_url',
          type: 'url',
        },
        // HTML bruto colado pelo admin (apenas se mode = html_iframe)
        {
          name: 'raw_html',
          type: 'text',
          max: 20000,
        },
        {
          name: 'description',
          type: 'text',
          max: 600,
        },
        {
          name: 'portal',
          type: 'text',
          max: 60,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          maxSelect: 1,
          values: ['draft', 'published'],
        },
        {
          name: 'icon',
          type: 'text',
          max: 40,
        },
        {
          name: 'accent_color',
          type: 'text',
          max: 20,
        },
        {
          name: 'seo_description',
          type: 'text',
          max: 300,
        },
        {
          name: 'created_by',
          type: 'text',
          max: 40,
        },
      ],
    })

    app.save(collection)
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('portal_custom_pages')
      app.delete(c)
    } catch {
      // já removida
    }
  },
)
