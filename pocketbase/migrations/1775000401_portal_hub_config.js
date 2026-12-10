/// <reference path="../pb_data/types.d.ts" />
// Edição Avançada de Portais — cria (idempotente) a coleção portal_hub_config,
// configuração global do hub /portais (registro único, lida pela GeralTab).
// Mesmo padrão das corretivas 1775000302/1775000312: ensure por campo.
migrate(
  (app) => {
    const ADMIN_WRITE =
      "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')"
    const AUTH_READ = "@request.auth.id != ''"

    let col
    try {
      col = app.findCollectionByNameOrId('portal_hub_config')
    } catch (_) {
      col = new Collection({
        name: 'portal_hub_config',
        type: 'base',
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
      app.save(col)
      return
    }

    let dirty = false
    const ensureText = (name, max) => {
      if (!col.fields.getByName(name)) {
        col.fields.add(new TextField({ name, max, required: false }))
        dirty = true
      }
    }
    const ensureBool = (name) => {
      if (!col.fields.getByName(name)) {
        col.fields.add(new BoolField({ name, required: false }))
        dirty = true
      }
    }
    ensureText('default_portal', 60)
    ensureText('hero_title', 120)
    ensureText('hero_subtitle', 300)
    ensureBool('show_stats_row')
    ensureBool('show_custom_pages')
    ensureBool('announcements_enabled')

    // Garante as regras de acesso (escrita admin-only, leitura autenticada)
    if (col.listRule !== AUTH_READ) {
      col.listRule = AUTH_READ
      dirty = true
    }
    if (col.viewRule !== AUTH_READ) {
      col.viewRule = AUTH_READ
      dirty = true
    }
    if (col.createRule !== ADMIN_WRITE) {
      col.createRule = ADMIN_WRITE
      col.updateRule = ADMIN_WRITE
      col.deleteRule = ADMIN_WRITE
      dirty = true
    }

    if (dirty) app.save(col)
  },
  (app) => {
    // down: não remove nada — a coleção pode conter a configuração real do hub.
  },
)
