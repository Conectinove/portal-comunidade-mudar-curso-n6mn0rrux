/// <reference path="../pb_data/types.d.ts" />

/**
 * Migração 0293: adiciona campos de anexo em editor_collab_messages
 * e cria a coleção editor_doc_versions para versionamento de documentos.
 * Idempotente: pode rodar várias vezes sem falhar.
 */

migrate(
  (app) => {
    function ensureField(collection, name, def) {
      const existing = collection.fields.getByName(name)
      if (existing) return
      collection.fields.add(new Field({ name, ...def }))
    }

    // ── 1. Anexos em editor_collab_messages ──────────────────────────────────
    try {
      const messages = app.findCollectionByNameOrId('editor_collab_messages')
      if (messages) {
        ensureField(messages, 'attachment_url', { type: 'text' })
        ensureField(messages, 'attachment_name', { type: 'text' })
        ensureField(messages, 'attachment_type', { type: 'text' })
        ensureField(messages, 'attachment_size', { type: 'number' })
        app.save(messages)
      }
    } catch (err) {
      console.log('[Migração 0293] Aviso ao atualizar editor_collab_messages:', err)
    }

    // ── 2. Coleção de versionamento: editor_doc_versions ────────────────────
    let versions = null
    try {
      versions = app.findCollectionByNameOrId('editor_doc_versions')
    } catch (_) {
      versions = null
    }

    if (!versions) {
      versions = new Collection({
        name: 'editor_doc_versions',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: '@request.auth.id = author_id',
        deleteRule: '@request.auth.id = author_id',
        fields: [
          { name: 'document_key', type: 'text', required: true },
          { name: 'version_title', type: 'text', required: true },
          { name: 'author_id', type: 'text', required: true },
          { name: 'author_name', type: 'text', required: true },
          { name: 'space_id', type: 'text' },
          { name: 'content_html', type: 'text', required: true },
          { name: 'content_text', type: 'text' },
          { name: 'chars_count', type: 'number' },
          { name: 'words_count', type: 'number' },
          { name: 'is_restoration', type: 'bool' },
          { name: 'restored_from_id', type: 'text' },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
        ],
        indexes: [
          'CREATE INDEX idx_editor_doc_versions_lookup ON editor_doc_versions (document_key, created)',
        ],
      })
      app.save(versions)
    } else {
      ensureField(versions, 'version_title', { type: 'text' })
      ensureField(versions, 'author_id', { type: 'text' })
      ensureField(versions, 'author_name', { type: 'text' })
      ensureField(versions, 'space_id', { type: 'text' })
      ensureField(versions, 'content_html', { type: 'text' })
      ensureField(versions, 'content_text', { type: 'text' })
      ensureField(versions, 'chars_count', { type: 'number' })
      ensureField(versions, 'words_count', { type: 'number' })
      ensureField(versions, 'is_restoration', { type: 'bool' })
      ensureField(versions, 'restored_from_id', { type: 'text' })
      app.save(versions)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('editor_doc_versions')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
