/**
 * 1775000014 — Campo slug nos templates do portal (duplicação).
 *
 * Adiciona o campo `slug` (text, opcional) na coleção
 * `ctlabs_portal_templates` para que a ação DUPLICAR (aba Catálogo do
 * AdvancedEditorDrawer) gere cópias com slug único. A unicidade é garantida
 * no cliente (usePortalTemplates.duplicateTemplate consulta antes de criar),
 * sem índice UNIQUE para não quebrar registros antigos sem slug.
 *
 * Idempotente: try/catch em findCollectionByNameOrId (lança
 * 'sql: no rows in result set' quando a coleção não existe) e verificação
 * campo a campo.
 */
migrate(
  (app) => {
    let templates = null
    try {
      templates = app.findCollectionByNameOrId('ctlabs_portal_templates')
    } catch {
      templates = null
    }
    if (!templates) return

    if (!templates.fields.getByName('slug')) {
      templates.fields.add(
        new Field({
          name: 'slug',
          type: 'text',
          required: false,
        }),
      )
      app.save(templates)
    }
  },
  (app) => {
    try {
      const t = app.findCollectionByNameOrId('ctlabs_portal_templates')
      if (t.fields.getByName('slug')) {
        t.fields.removeByName('slug')
        app.save(t)
      }
    } catch {
      /* noop */
    }
  },
)
