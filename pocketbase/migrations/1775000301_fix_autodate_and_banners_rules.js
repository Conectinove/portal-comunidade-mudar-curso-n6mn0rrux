/// <reference path="../pb_data/types.d.ts" />
/**
 * 0.0.930 — Correção definitiva das consultas reais que ainda falham com 400:
 *
 * 1. Autodate created/updated AUSENTES em banners, central_post_events e
 *    portal_custom_pages: as consultas reais do app usam `sort=-created` e
 *    `created >= "..."`, que respondem 400 quando a coleção não tem o campo.
 *    (As migrações originais não declararam os autodates.)
 * 2. banners: a 1775000300 pulou a coleção porque ela já existia (criada pela
 *    1775000000) com regras por `@request.auth.role = 'admin'` — papel que não
 *    existe neste projeto. Alinha list/view para autenticados e
 *    create/update/delete para admin_master, como o painel espera.
 *
 * Idempotente: ensureField via fields.getByName (lança quando ausente) e
 * findCollectionByNameOrId sempre em try/catch (armadilha conhecida do JSVM).
 */
migrate(
  (app) => {
    const ensureField = (collection, field) => {
      try {
        collection.fields.getByName(field.name)
      } catch {
        collection.fields.add(field)
      }
    }

    const collections = ['banners', 'central_post_events', 'portal_custom_pages']
    collections.forEach((name) => {
      let collection = null
      try {
        collection = app.findCollectionByNameOrId(name)
      } catch (e) {
        console.warn('[migracao 0.0.930] coleção não encontrada: ' + name + ' — ' + e)
        return
      }
      ensureField(collection, {
        name: 'created',
        type: 'autodate',
        onCreate: true,
        onUpdate: false,
      })
      ensureField(collection, {
        name: 'updated',
        type: 'autodate',
        onCreate: true,
        onUpdate: true,
      })
      app.save(collection)
    })

    /* banners: regras alinhadas com o uso real (roles 'admin' não existem aqui) */
    let banners = null
    try {
      banners = app.findCollectionByNameOrId('banners')
    } catch (e) {
      console.warn('[migracao 0.0.930] banners não encontrada: ' + e)
      banners = null
    }
    if (banners) {
      banners.listRule = '@request.auth.id != ""'
      banners.viewRule = '@request.auth.id != ""'
      banners.createRule = '@request.auth.role = "admin_master"'
      banners.updateRule = '@request.auth.role = "admin_master"'
      banners.deleteRule = '@request.auth.role = "admin_master"'
      app.save(banners)
    }
  },
  (app) => {
    // Down: remove os autodates adicionados e volta as regras da banners ao
    // estado deixado pela 1775000000 (roles admin/admin_master).
    const removeField = (app, name, fieldName) => {
      try {
        const collection = app.findCollectionByNameOrId(name)
        try {
          collection.fields.getByName(fieldName)
          collection.fields.removeByName(fieldName)
          app.save(collection)
        } catch {
          // campo ausente — nada a fazer
        }
      } catch {
        // coleção não existe — nada a fazer
      }
    }
    removeField(app, 'banners', 'created')
    removeField(app, 'banners', 'updated')
    removeField(app, 'central_post_events', 'created')
    removeField(app, 'central_post_events', 'updated')
    removeField(app, 'portal_custom_pages', 'created')
    removeField(app, 'portal_custom_pages', 'updated')

    try {
      const banners = app.findCollectionByNameOrId('banners')
      banners.listRule = ''
      banners.viewRule = ''
      banners.createRule = "@request.auth.role = 'admin' || @request.auth.role = 'admin_master'"
      banners.updateRule = "@request.auth.role = 'admin' || @request.auth.role = 'admin_master'"
      banners.deleteRule = "@request.auth.role = 'admin' || @request.auth.role = 'admin_master'"
      app.save(banners)
    } catch {}
  },
)
