/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // 1. Criar ou expandir editor_collab_messages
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
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'document_key', type: 'text', required: true },
        { name: 'user_id', type: 'text', required: true },
        { name: 'user_name', type: 'text', required: true },
        { name: 'message', type: 'text', required: false, max: 3000 },
        { name: 'attachment_url', type: 'text', required: false, max: 5000000 },
        { name: 'attachment_name', type: 'text', required: false, max: 300 },
        { name: 'attachment_type', type: 'text', required: false, max: 100 },
        { name: 'attachment_size', type: 'number', required: false },
        { name: 'reactions', type: 'json', required: false },
        { name: 'reply_to', type: 'json', required: false },
        { name: 'edited', type: 'bool', required: false },
        { name: 'deleted', type: 'bool', required: false },
      ],
      indexes: [
        'CREATE INDEX idx_collab_messages_doc ON editor_collab_messages (document_key, created)',
      ],
    })
    app.save(messages)
  } else {
    // Garante os novos campos
    const existingFields = messages.fields.map((f) => f.name)
    const needed = [
      { name: 'attachment_url', type: 'text', required: false, max: 5000000 },
      { name: 'attachment_name', type: 'text', required: false, max: 300 },
      { name: 'attachment_type', type: 'text', required: false, max: 100 },
      { name: 'attachment_size', type: 'number', required: false },
      { name: 'reactions', type: 'json', required: false },
      { name: 'reply_to', type: 'json', required: false },
      { name: 'edited', type: 'bool', required: false },
      { name: 'deleted', type: 'bool', required: false },
    ]
    let changed = false
    needed.forEach((fieldDef) => {
      if (!existingFields.includes(fieldDef.name)) {
        messages.fields.add(new Field(fieldDef))
        changed = true
      }
    })
    if (changed) {
      app.save(messages)
    }
  }

  // 2. Criar ou expandir editor_collab_actions se não existir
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
      ],
      indexes: [
        'CREATE INDEX idx_collab_actions_doc ON editor_collab_actions (document_key, created)',
      ],
    })
    app.save(actions)
  }

  // 3. Criar ou expandir editor_collab_sessions se não existir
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
        { name: 'content_json', type: 'json' },
        { name: 'active_editors', type: 'json' },
        { name: 'last_editor_id', type: 'text' },
        { name: 'last_editor_name', type: 'text' },
        { name: 'guest_can_edit', type: 'bool' },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_collab_sessions_doc ON editor_collab_sessions (document_key)',
      ],
    })
    app.save(sessions)
  }

  // 4. Garantir registro de crm_webhook_url em app_settings se não existir
  try {
    const settingsCol = app.findCollectionByNameOrId('app_settings')
    if (settingsCol) {
      let existing = null
      try {
        existing = app.findFirstRecordByFilter('app_settings', "key = 'crm_webhook_url'")
      } catch (_) {
        existing = null
      }

      if (!existing) {
        const record = new Record(settingsCol)
        record.set('key', 'crm_webhook_url')
        record.set('description', 'URL do Webhook do CRM para agendamento de revisões e eventos')
        record.set('value_text', 'https://api.exemplo-crm.com/v1/webhook')
        record.set('value_bool', true)
        app.save(record)
      }
    }
  } catch (err) {
    console.warn('[0295] Erro ao seedar crm_webhook_url em app_settings:', err)
  }
})
