/// <reference path="../pb_data/types.d.ts" />
// 0.0.908 — portal_custom_pages: analytics, agendamento e blocos editáveis.
// - scheduled_at (date opcional): quando definido no futuro, a página é tratada
//   como 'agendada' (a rota pública só libera quando a hora chega).
// - blocks (json): conteúdo da página como lista de blocos editáveis
//   (texto, título, imagem, botão/link, espaçador/divisor, embed/iframe).
// - views / unique_visitors (number): contadores incrementados por hook
//   no backend quando /paginas/:slug é aberta (ver portal_custom_pages_view.js).
// - last_viewed_at (date opcional): momento da última visualização.
migrate(
  (app) => {
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('portal_custom_pages')
    } catch {
      collection = null
    }
    if (!collection) {
      // Coleção ainda não existe nesta cópia (a 1772631000 cria na origem):
      // garante que os campos novos existam em qualquer cópia do projeto.
      collection = new Collection({
        type: 'base',
        name: 'portal_custom_pages',
        indexes: [
          'CREATE UNIQUE INDEX idx_portal_custom_pages_slug_unique ON portal_custom_pages (slug)',
        ],
        listRule: "status = 'published' || @request.auth.id != ''",
        viewRule: "status = 'published' || @request.auth.id != ''",
        createRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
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
          { name: 'blocks', type: 'json' },
          { name: 'scheduled_at', type: 'date' },
          { name: 'views', type: 'number', min: 0 },
          { name: 'unique_visitors', type: 'number', min: 0 },
          { name: 'last_viewed_at', type: 'date' },
        ],
      })
      app.save(collection)
      return
    }

    // Helper: adiciona o campo se ainda não existir (replay idempotente).
    const ensureField = (name, field) => {
      try {
        collection.fields.getByName(name)
      } catch {
        collection.fields.add(field)
      }
    }

    ensureField('blocks', { name: 'blocks', type: 'json' })
    ensureField('scheduled_at', { name: 'scheduled_at', type: 'date' })
    ensureField('views', { name: 'views', type: 'number', min: 0 })
    ensureField('unique_visitors', { name: 'unique_visitors', type: 'number', min: 0 })
    ensureField('last_viewed_at', { name: 'last_viewed_at', type: 'date' })

    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('portal_custom_pages')
      const remove = (name) => {
        try {
          collection.fields.getByName(name)
          collection.fields.removeByName(name)
        } catch {
          // campo ausente — nada a fazer
        }
      }
      remove('blocks')
      remove('scheduled_at')
      remove('views')
      remove('unique_visitors')
      remove('last_viewed_at')
      app.save(collection)
    } catch {
      // coleção não existe — nada a desfazer
    }
  },
)
