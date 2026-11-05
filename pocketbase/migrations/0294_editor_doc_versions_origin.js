// pocketbase/migrations/0294_editor_doc_versions_origin.js
// Adiciona campos origin e char_count na coleção editor_doc_versions se ainda não existirem.
// Totalmente idempotente.

migrate(
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('editor_doc_versions')
      if (!collection) return

      let modified = false

      // Campo origin: manual_snapshot | autosave | restore
      const hasOrigin = collection.fields.getByName('origin')
      if (!hasOrigin) {
        collection.fields.add(
          new TextField({
            name: 'origin',
            required: false,
            max: 50,
          }),
        )
        modified = true
      }

      // Campo char_count: tamanho numérico de caracteres do documento
      const hasCharCount = collection.fields.getByName('char_count')
      if (!hasCharCount) {
        collection.fields.add(
          new NumberField({
            name: 'char_count',
            required: false,
            min: 0,
            noDecimal: true,
          }),
        )
        modified = true
      }

      if (modified) {
        app.save(collection)
      }
    } catch (err) {
      console.warn('[0294_editor_doc_versions_origin] aviso ao atualizar coleção:', err)
    }
  },
  (app) => {
    // Reversão opcional (no-op para segurança)
  },
)
