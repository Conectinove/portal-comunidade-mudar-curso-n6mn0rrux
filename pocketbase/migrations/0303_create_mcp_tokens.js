/// <reference path="../pb_data/types.d.ts" />
/**
 * 0303 — Migração idempotente: coleção mcp_tokens (tokens do Servidor MCP nativo).
 * Id: id autogerado; owner (relation users); name; token_hash (sha256 app-scoped);
 * token_prefix (12 chars exibidos na UI); revoked (bool); last_used_at (date); created.
 */
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('mcp_tokens')
      console.log('0303: coleção mcp_tokens já existe, nada a fazer')
      return
    } catch (_) {
      /* segue para criar */
    }

    let usersCol
    try {
      usersCol = app.findCollectionByNameOrId('users')
    } catch (_) {
      throw new Error('0303: coleção users não encontrada')
    }

    const col = new Collection({
      type: 'base',
      name: 'mcp_tokens',
      fields: [
        {
          name: 'owner',
          type: 'relation',
          collectionId: usersCol.id,
          maxSelect: 1,
          required: true,
          cascadeDelete: true,
        },
        { name: 'name', type: 'text', required: false },
        { name: 'token_hash', type: 'text', required: true },
        { name: 'token_prefix', type: 'text', required: false },
        { name: 'revoked', type: 'bool', required: false },
        { name: 'last_used_at', type: 'date', required: false },
      ],
    })

    try {
      col.indexes = [
        'CREATE INDEX idx_mcp_tokens_hash ON mcp_tokens (token_hash)',
        'CREATE INDEX idx_mcp_tokens_owner ON mcp_tokens (owner)',
      ]
    } catch (e) {
      console.log('0303: índice não criado: ' + e)
    }

    app.save(col)
    console.log('0303: coleção mcp_tokens criada')
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('mcp_tokens')
      app.delete(col)
      console.log('0303: coleção mcp_tokens removida (down)')
    } catch (_) {
      /* ausente */
    }
  },
)
