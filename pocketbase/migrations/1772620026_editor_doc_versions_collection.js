// pocketbase/migrations/1772620026_editor_doc_versions_collection.js
// Criação e atualização da coleção editor_doc_versions (com campos origin e char_count).

migrate(
  (app) => {
    let versions = null
    try {
      versions = app.findCollectionByNameOrId('editor_doc_versions')
    } catch {
      versions = null
    }

    if (!versions) {
      try {
        const col = new Collection({
          name: 'editor_doc_versions',
          type: 'base',
          listRule: '@request.auth.id != ""',
          viewRule: '@request.auth.id != ""',
          createRule: '@request.auth.id != ""',
          updateRule: '@request.auth.id != ""',
          deleteRule: '@request.auth.id != ""',
          fields: [
            { name: 'document_key', type: 'text', required: true, max: 200 },
            { name: 'author_id', type: 'text', required: false, max: 100 },
            { name: 'author_name', type: 'text', required: false, max: 200 },
            { name: 'title', type: 'text', required: false, max: 300 },
            { name: 'content', type: 'text', required: false },
            { name: 'space', type: 'text', required: false, max: 50 },
            { name: 'metadata', type: 'json', required: false },
            { name: 'origin', type: 'text', required: false, max: 50 },
            { name: 'char_count', type: 'number', required: false, min: 0, noDecimal: true },
          ],
        })
        app.save(col)
      } catch (err) {
        console.warn('[1772620026_editor_doc_versions] Erro ao criar coleção:', err)
      }
    } else {
      try {
        let modified = false
        if (!versions.fields.getByName('origin')) {
          versions.fields.add(new TextField({ name: 'origin', required: false, max: 50 }))
          modified = true
        }
        if (!versions.fields.getByName('char_count')) {
          versions.fields.add(
            new NumberField({ name: 'char_count', required: false, min: 0, noDecimal: true }),
          )
          modified = true
        }
        if (modified) {
          app.save(versions)
        }
      } catch (err) {
        console.warn('[1772620026_editor_doc_versions] Erro ao atualizar campos:', err)
      }
    }
  },
  (app) => {
    // Reversão
  },
)
