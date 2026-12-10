/// <reference path="../pb_data/types.d.ts" />
// Corretiva IDEMPOTENTE (0.0.1004) — recria portal_custom_pages e portal_hub_config
// no live. A 1775000401 ficou marcada como aplicada mas NÃO persistiu (mesmo problema
// já visto com banners e goodbarber_settings). Padrão das corretivas 1775000312/0101:
// try/catch em findCollectionByNameOrId (lança 'sql: no rows in result set'),
// criação com atribuição direta (Collection NÃO tem .set()) e ensure de campos.
migrate(
  (app) => {
    const ADMIN_WRITE =
      "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')"
    const AUTH_READ = "@request.auth.id != ''"

    // ---------- portal_custom_pages ----------
    let pages = null
    try {
      pages = app.findCollectionByNameOrId('portal_custom_pages')
    } catch {
      pages = null
    }
    if (!pages) {
      pages = new Collection({
        type: 'base',
        name: 'portal_custom_pages',
        indexes: [
          'CREATE UNIQUE INDEX idx_portal_custom_pages_slug_unique ON portal_custom_pages (slug)',
        ],
        listRule: "status = 'published' || @request.auth.id != ''",
        viewRule: "status = 'published' || @request.auth.id != ''",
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
            values: ['embed', 'external', 'html_iframe', 'blocks'],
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
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(pages)
    } else {
      let dirty = false
      const ensureField = (name, field) => {
        try {
          pages.fields.getByName(name)
        } catch {
          pages.fields.add(field)
          dirty = true
        }
      }
      ensureField('blocks', { name: 'blocks', type: 'json' })
      ensureField('scheduled_at', { name: 'scheduled_at', type: 'date' })
      ensureField('views', { name: 'views', type: 'number', min: 0 })
      ensureField('unique_visitors', { name: 'unique_visitors', type: 'number', min: 0 })
      ensureField('last_viewed_at', { name: 'last_viewed_at', type: 'date' })
      ensureField('created', { name: 'created', type: 'autodate', onCreate: true, onUpdate: false })
      ensureField('updated', { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true })
      if (dirty) app.save(pages)
    }

    // ---------- portal_hub_config ----------
    let hub = null
    try {
      hub = app.findCollectionByNameOrId('portal_hub_config')
    } catch {
      hub = null
    }
    if (!hub) {
      hub = new Collection({
        type: 'base',
        name: 'portal_hub_config',
        listRule: AUTH_READ,
        viewRule: AUTH_READ,
        createRule: ADMIN_WRITE,
        updateRule: ADMIN_WRITE,
        deleteRule: ADMIN_WRITE,
        fields: [
          { name: 'default_portal', type: 'text', max: 60 },
          { name: 'hero_title', type: 'text', max: 120 },
          { name: 'hero_subtitle', type: 'text', max: 300 },
          { name: 'show_stats_row', type: 'bool' },
          { name: 'show_custom_pages', type: 'bool' },
          { name: 'announcements_enabled', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(hub)
    } else {
      let dirty = false
      const ensureText = (name, max) => {
        try {
          hub.fields.getByName(name)
        } catch {
          hub.fields.add({ name, type: 'text', max, required: false })
          dirty = true
        }
      }
      const ensureBool = (name) => {
        try {
          hub.fields.getByName(name)
        } catch {
          hub.fields.add({ name, type: 'bool', required: false })
          dirty = true
        }
      }
      ensureText('default_portal', 60)
      ensureText('hero_title', 120)
      ensureText('hero_subtitle', 300)
      ensureBool('show_stats_row')
      ensureBool('show_custom_pages')
      ensureBool('announcements_enabled')
      if (hub.listRule !== AUTH_READ) {
        hub.listRule = AUTH_READ
        dirty = true
      }
      if (hub.viewRule !== AUTH_READ) {
        hub.viewRule = AUTH_READ
        dirty = true
      }
      if (hub.createRule !== ADMIN_WRITE) {
        hub.createRule = ADMIN_WRITE
        hub.updateRule = ADMIN_WRITE
        hub.deleteRule = ADMIN_WRITE
        dirty = true
      }
      if (dirty) app.save(hub)
    }
  },
  (app) => {
    // down: no-op — as coleções podem conter dados reais do portal.
  },
)
