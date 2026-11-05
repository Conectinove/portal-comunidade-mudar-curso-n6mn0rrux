// pocketbase/migrations/1772620028_editor_doc_versions_fixed.js
// Cria as coleções editor_doc_versions, editor_collab_messages, editor_collab_actions, editor_collab_sessions
// usando instâncias de Field (TextField, NumberField, JSONField, etc.)

migrate(
  (app) => {
    // 1. editor_doc_versions
    try {
      let versions = null
      try {
        versions = app.findCollectionByNameOrId('editor_doc_versions')
      } catch {
        versions = null
      }
      if (!versions) {
        const col = new Collection({
          name: 'editor_doc_versions',
          type: 'base',
          listRule: '@request.auth.id != ""',
          viewRule: '@request.auth.id != ""',
          createRule: '@request.auth.id != ""',
          updateRule: '@request.auth.id != ""',
          deleteRule: '@request.auth.id != ""',
          fields: [
            new TextField({ name: 'document_key', required: true, max: 200 }),
            new TextField({ name: 'author_id', required: false, max: 100 }),
            new TextField({ name: 'author_name', required: false, max: 200 }),
            new TextField({ name: 'title', required: false, max: 300 }),
            new TextField({ name: 'content', required: false }),
            new TextField({ name: 'space', required: false, max: 50 }),
            new JSONField({ name: 'metadata', required: false }),
            new TextField({ name: 'origin', required: false, max: 50 }),
            new NumberField({ name: 'char_count', required: false, min: 0, noDecimal: true }),
          ],
        })
        app.save(col)
      }
    } catch (err) {
      console.warn('[1772620028] Falha ao criar editor_doc_versions:', String(err))
    }

    // 2. editor_collab_messages
    try {
      let msgs = null
      try {
        msgs = app.findCollectionByNameOrId('editor_collab_messages')
      } catch {
        msgs = null
      }
      if (!msgs) {
        const col = new Collection({
          name: 'editor_collab_messages',
          type: 'base',
          listRule: '@request.auth.id != ""',
          viewRule: '@request.auth.id != ""',
          createRule: '@request.auth.id != ""',
          updateRule: '@request.auth.id != ""',
          deleteRule: '@request.auth.id != ""',
          fields: [
            new TextField({ name: 'document_key', required: true, max: 200 }),
            new TextField({ name: 'user_id', required: true, max: 100 }),
            new TextField({ name: 'user_name', required: true, max: 200 }),
            new TextField({ name: 'message', required: false, max: 3000 }),
            new TextField({ name: 'attachment_url', required: false, max: 5000000 }),
            new TextField({ name: 'attachment_name', required: false, max: 300 }),
            new TextField({ name: 'attachment_type', required: false, max: 100 }),
            new NumberField({ name: 'attachment_size', required: false, min: 0, noDecimal: true }),
          ],
        })
        app.save(col)
      }
    } catch (err) {
      console.warn('[1772620028] Falha ao criar editor_collab_messages:', String(err))
    }

    // 3. editor_collab_actions
    try {
      let actions = null
      try {
        actions = app.findCollectionByNameOrId('editor_collab_actions')
      } catch {
        actions = null
      }
      if (!actions) {
        const col = new Collection({
          name: 'editor_collab_actions',
          type: 'base',
          listRule: '@request.auth.id != ""',
          viewRule: '@request.auth.id != ""',
          createRule: '@request.auth.id != ""',
          updateRule: '@request.auth.id != ""',
          deleteRule: '@request.auth.id != ""',
          fields: [
            new TextField({ name: 'document_key', required: true, max: 200 }),
            new TextField({ name: 'user_id', required: true, max: 100 }),
            new TextField({ name: 'user_name', required: true, max: 200 }),
            new TextField({ name: 'action_type', required: true, max: 100 }),
            new TextField({ name: 'description', required: true, max: 500 }),
          ],
        })
        app.save(col)
      }
    } catch (err) {
      console.warn('[1772620028] Falha ao criar editor_collab_actions:', String(err))
    }

    // 4. editor_collab_sessions
    try {
      let sessions = null
      try {
        sessions = app.findCollectionByNameOrId('editor_collab_sessions')
      } catch {
        sessions = null
      }
      if (!sessions) {
        const col = new Collection({
          name: 'editor_collab_sessions',
          type: 'base',
          listRule: '@request.auth.id != ""',
          viewRule: '@request.auth.id != ""',
          createRule: '@request.auth.id != ""',
          updateRule: '@request.auth.id != ""',
          deleteRule: '@request.auth.id != ""',
          fields: [
            new TextField({ name: 'document_key', required: true, max: 200 }),
            new JSONField({ name: 'payload', required: false }),
            new JSONField({ name: 'presence', required: false }),
          ],
        })
        app.save(col)
      }
    } catch (err) {
      console.warn('[1772620028] Falha ao criar editor_collab_sessions:', String(err))
    }
  },
  (app) => {
    // Reversão
  },
)
