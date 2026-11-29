/**
 * 1775000013 — Métricas de uso dos templates do portal.
 *
 * Adiciona o campo `use_count` (number, default 0) na coleção
 * `ctlabs_portal_templates` para contar quantas vezes cada modelo foi
 * aplicado (incrementado pelo hook `usePortalTemplateApply`).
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

    if (!templates.fields.getByName('use_count')) {
      templates.fields.add(new Field({ name: 'use_count', type: 'number', onlyInt: true }))
      app.save(templates)
    }
  },
  (app) => {
    try {
      const t = app.findCollectionByNameOrId('ctlabs_portal_templates')
      if (t.fields.getByName('use_count')) {
        t.fields.removeByName('use_count')
        app.save(t)
      }
    } catch {
      /* noop */
    }
  },
)
