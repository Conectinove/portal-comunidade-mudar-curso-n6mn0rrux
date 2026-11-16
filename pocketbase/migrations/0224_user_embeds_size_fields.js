// pocketbase/migrations/0224_user_embeds_size_fields.js
// Campos embed_width / embed_height na coleção user_embeds: tamanho ajustável
// pelo usuário (inputs + presets Desktop/Tablet/Mobile) para o embed renderizar
// "como se fosse nativa" no editor.
// Idempotente: se os campos já existirem, não faz nada.

function ensureField(app, collectionName, fieldName, fieldDef) {
  try {
    const col = app.findCollectionByNameOrId(collectionName)
    if (!col) return
    if (col.fields.getByName && col.fields.getByName(fieldName)) return
    col.fields.add(new Field(fieldDef))
    app.save(col)
  } catch (_) {
    // coleção não existe — nada a fazer nesta migração
  }
}

migrate(
  (app) => {
    ensureField(app, 'user_embeds', 'embed_width', { type: 'number', onlyInt: true })
    ensureField(app, 'user_embeds', 'embed_height', { type: 'number', onlyInt: true })
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('user_embeds')
      if (!col) return
      if (col.fields.getByName && col.fields.getByName('embed_width')) {
        col.fields.removeByName('embed_width')
      }
      if (col.fields.getByName && col.fields.getByName('embed_height')) {
        col.fields.removeByName('embed_height')
      }
      app.save(col)
    } catch (_) {
      // coleção não existe — nada a reverter
    }
  },
)
