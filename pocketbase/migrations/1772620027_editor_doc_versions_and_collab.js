// pocketbase/migrations/1772620027_editor_doc_versions_and_collab.js
// Cria as coleções editor_doc_versions, editor_collab_messages, editor_collab_actions, editor_collab_sessions
// com suporte a PocketBase v0.23+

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
            { name: 'document_key', type: 'text', required: true, max: 200 },
            { name: 'author_id', type: 'text', required: false, max: 100 },
            { name: 'author_name', type: 'text', required: false, max: 200 },
            { name: 'title', type: 'text', required: false, max: 300 },
            { name: 'content', type: 'text', required: false },
            { name: 'space', type: 'text', required: false, max: 50 },
            { name: 'metadata', type: 'json', required: false },
            { name: 'origin', type: 'text', required: false, max: 50 },
            { name: 'char_count', type: 'number', required: false, min: 0, onlyInt: true },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
        })
        app.save(col)
      }
    } catch (err) {
      console.warn('[1772620027] Falha ao criar editor_doc_versions:', err)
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
            { name: 'document_key', type: 'text', required: true, max: 200 },
            { name: 'user_id', type: 'text', required: true, max: 100 },
            { name: 'user_name', type: 'text', required: true, max: 200 },
            { name: 'message', type: 'text', required: false, max: 3000 },
            { name: 'attachment_url', type: 'text', required: false, max: 5000000 },
            { name: 'attachment_name', type: 'text', required: false, max: 300 },
            { name: 'attachment_type', type: 'text', required: false, max: 100 },
            { name: 'attachment_size', type: 'number', required: false, min: 0, onlyInt: true },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
        })
        app.save(col)
      }
    } catch (err) {
      console.warn('[1772620027] Falha ao criar editor_collab_messages:', err)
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
            { name: 'document_key', type: 'text', required: true, max: 200 },
            { name: 'user_id', type: 'text', required: true, max: 100 },
            { name: 'user_name', type: 'text', required: true, max: 200 },
            { name: 'action_type', type: 'text', required: true, max: 100 },
            { name: 'description', type: 'text', required: true, max: 500 },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
        })
        app.save(col)
      }
    } catch (err) {
      console.warn('[1772620027] Falha ao criar editor_collab_actions:', err)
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
            { name: 'document_key', type: 'text', required: true, max: 200 },
            { name: 'payload', type: 'json', required: false },
            { name: 'presence', type: 'json', required: false },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
        })
        app.save(col)
      }
    } catch (err) {
      console.warn('[1772620027] Falha ao criar editor_collab_sessions:', err)
    }
  },
  (app) => {
    // Reversão
  },
)
