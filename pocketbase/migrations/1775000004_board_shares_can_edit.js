// Migration 1775000004 — board_shares: campo de permissão de edição (colaboração
// em tempo real). Idempotente: try/catch em torno de cada operação.
// NÃO TOCAR em: skipConnectors.ts, suri_integration.js, crm_webhook_leads.js.

migrate(
  (app) => {
    let collection
    try {
      collection = app.findCollectionByNameOrId('board_shares')
    } catch (err) {
      console.log('[1775000004] Coleção board_shares não existe — nada a fazer.')
      return
    }

    if (!collection.fields.getByName('can_edit')) {
      collection.fields.add(
        new Field({
          name: 'can_edit',
          type: 'bool',
          required: false,
        }),
      )
      app.save(collection)
      console.log('[1775000004] Campo can_edit adicionado a board_shares.')
    }

    // Shares antigos (readOnly) permanecem can_edit=false — default do PocketBase.
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('board_shares')
      const field = collection.fields.getByName('can_edit')
      if (field) {
        collection.fields.removeByName('can_edit')
        app.save(collection)
      }
    } catch (err) {
      // coleção pode não existir — ok
    }
  },
)
