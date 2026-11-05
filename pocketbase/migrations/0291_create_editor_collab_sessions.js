// pocketbase/migrations/0291_create_editor_collab_sessions.js
// Coleção dedicada para colaboração em tempo real no Editor Avançado (Typing Lab).
// Permite que usuários autenticados compartilhem a mesma sala/documento, sincronizem
// alterações com last-write-wins e publiquem batimentos de presença (heartbeat).

migrate(
  (app) => {
    try {
      const existing = app.findCollectionByNameOrId('editor_collab_sessions')
      if (existing) return
    } catch (_) {
      // not found, proceed to create
    }

    const collection = new Collection({
      name: 'editor_collab_sessions',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'doc_id',
          type: 'text',
          required: true,
        },
        {
          name: 'title',
          type: 'text',
        },
        {
          name: 'active_space',
          type: 'text',
        },
        {
          name: 'state_json',
          type: 'json',
          maxSize: 5000000,
        },
        {
          name: 'last_editor_id',
          type: 'text',
        },
        {
          name: 'last_editor_name',
          type: 'text',
        },
        {
          name: 'active_users',
          type: 'json',
          maxSize: 200000,
        },
        {
          name: 'version',
          type: 'number',
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_collab_doc_id ON editor_collab_sessions (doc_id)',
        'CREATE INDEX idx_collab_last_editor ON editor_collab_sessions (last_editor_id)',
      ],
    })

    app.save(collection)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('editor_collab_sessions')
      if (col) {
        app.delete(col)
      }
    } catch (_) {}
  },
)
