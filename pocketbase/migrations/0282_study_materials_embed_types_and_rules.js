/// <reference path="../pb_data/types.d.ts" />
// 0282 — study_materials: valores Embed/HTML no select `type` + regras de escrita.
// A migration 0019 criou o select type com ['PDF','Resumo'] — criar um material
// Embed/HTML falhava com 400 (valor fora do enum). Regras de escrita também são
// reafirmadas aqui (idempotente: try/catch em findCollectionByNameOrId).
migrate(
  (app) => {
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('study_materials')
    } catch (e) {
      console.log('0282: study_materials não encontrado — nada a fazer.', e)
      collection = null
    }
    if (!collection) return

    let changed = false

    try {
      const typeField = collection.fields.getByName('type')
      if (typeField && typeField.type === 'select') {
        const values = typeField.values || []
        const missing = ['Embed', 'HTML'].filter((v) => !values.includes(v))
        if (missing.length > 0) {
          typeField.values = values.concat(missing)
          changed = true
        }
      }
    } catch (err) {
      console.log('0282: campo type (select):', err)
    }

    const idAuth = '@request.auth.id != ""'
    const createOrUpdate = `${idAuth} && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')`
    const deleteRule = `${idAuth} && @request.auth.role = 'admin_master'`

    if (
      collection.createRule !== createOrUpdate ||
      collection.updateRule !== createOrUpdate ||
      collection.deleteRule !== deleteRule
    ) {
      collection.listRule = idAuth
      collection.viewRule = idAuth
      collection.createRule = createOrUpdate
      collection.updateRule = createOrUpdate
      collection.deleteRule = deleteRule
      changed = true
    }

    if (changed) {
      app.save(collection)
      console.log('0282: study_materials — types Embed/HTML + regras admin_master aplicadas.')
    }
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('study_materials')
      let changed = false
      try {
        const typeField = c.fields.getByName('type')
        if (typeField && typeField.type === 'select') {
          const values = (typeField.values || []).filter((v) => v !== 'Embed' && v !== 'HTML')
          typeField.values = values
          changed = true
        }
      } catch {}
      if (changed) app.save(c)
    } catch (e) {
      console.log('0282 rollback: study_materials ausente — ok.', e)
    }
  },
)
