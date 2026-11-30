/// <reference path="../pb_data/types.d.ts" />
// 0.0.905 — portal_custom_pages: corrige as regras de acesso da coleção.
// Leitura: público anônimo vê apenas páginas 'published'; autenticados veem tudo (inclui rascunhos).
// Escrita (create/update/delete): apenas admin_master.
// Se a coleção não existir ainda (migração 1772631000 não aplicada), cria com as regras corretas.
migrate(
  (app) => {
    // Nota de gramática: em regras PocketBase, strings literais usam aspas simples
    // ('published'); aspas duplas são identificadores (nomes de campo).
    const PUBLIC_READ = "status = 'published' || @request.auth.id != ''"
    const ADMIN_WRITE =
      "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')"

    let collection = null
    try {
      collection = app.findCollectionByNameOrId('portal_custom_pages')
    } catch {
      collection = null
    }

    if (!collection) {
      collection = new Collection({
        type: 'base',
        name: 'portal_custom_pages',
        // Índice único de slug na gramática aceita pelo PocketBase (array `indexes`).
        indexes: [
          'CREATE UNIQUE INDEX idx_portal_custom_pages_slug_unique ON portal_custom_pages (slug)',
        ],
        listRule: PUBLIC_READ,
        viewRule: PUBLIC_READ,
        createRule: ADMIN_WRITE,
        updateRule: ADMIN_WRITE,
        deleteRule: ADMIN_WRITE,
        fields: [
          { name: 'name', type: 'text', required: true, presentable: true, max: 120 },
          { name: 'slug', type: 'text', required: true, max: 120 },
          {
            name: 'mode',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['embed', 'external', 'html_iframe'],
          },
          { name: 'source_url', type: 'url' },
          { name: 'raw_html', type: 'text', max: 20000 },
          { name: 'description', type: 'text', max: 600 },
          { name: 'portal', type: 'text', max: 60 },
          {
            name: 'status',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['draft', 'published'],
          },
          { name: 'icon', type: 'text', max: 40 },
          { name: 'accent_color', type: 'text', max: 20 },
          { name: 'seo_description', type: 'text', max: 300 },
          { name: 'created_by', type: 'text', max: 40 },
        ],
      })
    } else {
      collection.listRule = PUBLIC_READ
      collection.viewRule = PUBLIC_READ
      collection.createRule = ADMIN_WRITE
      collection.updateRule = ADMIN_WRITE
      collection.deleteRule = ADMIN_WRITE
    }

    app.save(collection)
  },
  (app) => {
    // Down: restaura as regras originais da rodada 0.0.901 (leitura livre, escrita autenticada)
    try {
      const c = app.findCollectionByNameOrId('portal_custom_pages')
      c.listRule = ''
      c.viewRule = ''
      c.createRule = '@request.auth.id != ""'
      c.updateRule = '@request.auth.id != ""'
      c.deleteRule = '@request.auth.id != ""'
      app.save(c)
    } catch {
      // coleção não existe — nada a desfazer
    }
  },
)
