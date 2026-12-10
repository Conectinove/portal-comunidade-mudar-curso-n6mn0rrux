/// <reference path="../pb_data/types.d.ts" />
// 1775000408 — Corretiva: portal_custom_pages no live não tem os campos
// scheduled_at / blocks / views / unique_visitors / last_viewed_at (a 0404 só
// os cria quando a coleção não existe) e o cron portalPagesScheduledPublish
// falha com "unknown field scheduled_at". Padrão provado: objeto plain em
// fields.add, values explícitos em SelectField, ensure idempotente, down no-op.
migrate(
  (app) => {
    let pages = null
    try {
      pages = app.findCollectionByNameOrId('portal_custom_pages')
    } catch {
      pages = null
    }
    if (!pages) {
      console.error('[1775000408] portal_custom_pages não existe')
      return
    }

    let dirty = false
    const ensure = (field) => {
      try {
        pages.fields.getByName(field.name)
      } catch {
        pages.fields.add(field)
        dirty = true
      }
    }

    ensure({ name: 'scheduled_at', type: 'date' })
    ensure({ name: 'blocks', type: 'json' })
    ensure({ name: 'views', type: 'number', min: 0 })
    ensure({ name: 'unique_visitors', type: 'number', min: 0 })
    ensure({ name: 'last_viewed_at', type: 'date' })

    if (dirty) {
      try {
        app.save(pages)
        console.log('[1775000408] portal_custom_pages: campos de agendamento/views garantidos')
      } catch (err) {
        console.error('[1775000408] falha ao salvar portal_custom_pages:', err)
      }
    }
  },
  (app) => {
    // down: no-op — dados reais podem existir nesses campos.
  },
)
