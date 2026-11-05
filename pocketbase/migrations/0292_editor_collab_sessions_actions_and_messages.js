// pocketbase/migrations/0292_editor_collab_sessions_actions_and_messages.js
// Infra de colaboração do Editor Avançado (Typing Lab):
// - editor_collab_sessions: sessão/presença do documento (campos usados por editorCollabService);
// - editor_collab_actions: histórico das últimas ações do documento;
// - editor_collab_messages: chat da colaboração.
// Idempotente: cria a coleção apenas se não existir; se existir, garante os campos usados pelo serviço.

function ensureField(app, collectionName, fieldName, fieldDef) {
  try {
    const col = app.findCollectionByNameOrId(collectionName)
    if (!col) return
    if (col.fields.getByName && col.fields.getByName(fieldName)) return
    col.fields.add(new Field(fieldDef))
    app.save(col)
  } catch (_) {
    // coleção não existe ainda — será criada abaixo
  }
}

migrate(
  (app) => {
    // ── editor_collab_sessions ──────────────────────────────────────────────
    let sessions = null
    try {
      sessions = app.findCollectionByNameOrId('editor_collab_sessions')
    } catch (_) {
      sessions = null
    }

    if (!sessions) {
      sessions = new Collection({
        name: 'editor_collab_sessions',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'document_key', type: 'text', required: true },
          { name: 'title', type: 'text' },
          { name: 'active_space', type: 'text' },
          { name: 'content_json', type: 'json', maxSize: 5000000 },
          { name: 'active_editors', type: 'json', maxSize: 200000 },
          { name: 'last_editor_id', type: 'text' },
          { name: 'last_editor_name', type: 'text' },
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
          'CREATE UNIQUE INDEX idx_collab_sessions_doc ON editor_collab_sessions (document_key)',
          'CREATE INDEX idx_collab_sessions_editor ON editor_collab_sessions (last_editor_id)',
        ],
      })
      app.save(sessions)
    } else {
      // Garante os campos esperados pelo editorCollabService (caso venha de uma 0291 antiga)
      ensureField(app, 'editor_collab_sessions', 'document_key', { type: 'text' })
      ensureField(app, 'editor_collab_sessions', 'title', { type: 'text' })
      ensureField(app, 'editor_collab_sessions', 'active_space', { type: 'text' })
      ensureField(app, 'editor_collab_sessions', 'content_json', {
        type: 'json',
        maxSize: 5000000,
      })
      ensureField(app, 'editor_collab_sessions', 'active_editors', {
        type: 'json',
        maxSize: 200000,
      })
      ensureField(app, 'editor_collab_sessions', 'last_editor_id', { type: 'text' })
      ensureField(app, 'editor_collab_sessions', 'last_editor_name', { type: 'text' })
    }

    // ── editor_collab_actions ───────────────────────────────────────────────
    let actions = null
    try {
      actions = app.findCollectionByNameOrId('editor_collab_actions')
    } catch (_) {
      actions = null
    }
    if (!actions) {
      actions = new Collection({
        name: 'editor_collab_actions',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: null,
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'document_key', type: 'text', required: true },
          { name: 'user_id', type: 'text', required: true },
          { name: 'user_name', type: 'text' },
          { name: 'action_type', type: 'text' },
          { name: 'description', type: 'text', required: true },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
        ],
        indexes: [
          'CREATE INDEX idx_collab_actions_doc ON editor_collab_actions (document_key, created)',
        ],
      })
      app.save(actions)
    }

    // ── editor_collab_messages ──────────────────────────────────────────────
    let messages = null
    try {
      messages = app.findCollectionByNameOrId('editor_collab_messages')
    } catch (_) {
      messages = null
    }
    if (!messages) {
      messages = new Collection({
        name: 'editor_collab_messages',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: '@request.auth.id = user_id',
        deleteRule: '@request.auth.id = user_id',
        fields: [
          { name: 'document_key', type: 'text', required: true },
          { name: 'user_id', type: 'text', required: true },
          { name: 'user_name', type: 'text', required: true },
          { name: 'message', type: 'text', required: true, max: 2000 },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
        ],
        indexes: [
          'CREATE INDEX idx_collab_messages_doc ON editor_collab_messages (document_key, created)',
        ],
      })
      app.save(messages)
    }
  },
  (app) => {
    // Down: remove apenas o que esta migração criou do zero
    ;['editor_collab_messages', 'editor_collab_actions', 'editor_collab_sessions'].forEach(
      (name) => {
        try {
          const col = app.findCollectionByNameOrId(name)
          if (col) app.delete(col)
        } catch (_) {}
      },
    )
  },
)
