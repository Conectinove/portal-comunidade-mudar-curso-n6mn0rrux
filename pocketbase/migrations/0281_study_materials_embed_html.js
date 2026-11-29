/// <reference path="../pb_data/types.d.ts" />
// 0281 — study_materials: campos html_content (HTML/JS do Admin Master) e published.
// Idempotente: try/catch em findCollectionByNameOrId (lança 'sql: no rows in result set').
migrate(
  (app) => {
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('study_materials')
    } catch (e) {
      console.log('0281: study_materials não encontrado — nada a fazer.', e)
      collection = null
    }
    if (!collection) return

    let changed = false

    try {
      if (!collection.fields.getByName('html_content')) {
        collection.fields.add(
          new Field({
            type: 'text',
            name: 'html_content',
            maxSize: 0,
          }),
        )
        changed = true
      }
    } catch (err) {
      console.log('0281: campo html_content:', err)
    }

    try {
      if (!collection.fields.getByName('published')) {
        collection.fields.add(
          new Field({
            type: 'bool',
            name: 'published',
          }),
        )
        changed = true
      }
    } catch (err) {
      console.log('0281: campo published:', err)
    }

    if (changed) {
      app.save(collection)
      console.log('0281: study_materials atualizado com html_content + published.')
    }
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('study_materials')
      let changed = false
      try {
        if (c.fields.getByName('html_content')) {
          c.fields.removeByName('html_content')
          changed = true
        }
      } catch {}
      try {
        if (c.fields.getByName('published')) {
          c.fields.removeByName('published')
          changed = true
        }
      } catch {}
      if (changed) app.save(c)
    } catch (e) {
      console.log('0281 rollback: study_materials ausente — ok.', e)
    }
  },
)
