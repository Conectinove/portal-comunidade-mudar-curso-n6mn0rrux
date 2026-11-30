/// <reference path="../pb_data/types.d.ts" />
// 0.0.908 — libera o modo 'blocks' (blocos editáveis) no select `mode` de
// portal_custom_pages. A 1775000101 adicionou os campos; aqui apenas o valor
// novo entra na lista do select (idempotente).
migrate(
  (app) => {
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('portal_custom_pages')
    } catch {
      return
    }
    const field = collection.fields.getByName('mode')
    const values = []
    let hasBlocks = false
    for (const v of field.values) {
      values.push(String(v))
      if (String(v) === 'blocks') hasBlocks = true
    }
    if (!hasBlocks) {
      values.push('blocks')
      field.values = values
      app.save(collection)
    }
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('portal_custom_pages')
      const field = collection.fields.getByName('mode')
      const values = []
      for (const v of field.values) {
        if (String(v) !== 'blocks') values.push(String(v))
      }
      field.values = values
      app.save(collection)
    } catch {
      // coleção/campo ausente — nada a desfazer
    }
  },
)
