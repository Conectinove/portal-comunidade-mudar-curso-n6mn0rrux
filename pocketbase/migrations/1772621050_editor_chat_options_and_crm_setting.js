/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // 1. Adicionar campos em editor_collab_messages: reactions, reply_to, edited, deleted
  try {
    const col = app.findCollectionByNameOrId('editor_collab_messages')
    if (col) {
      let modified = false
      if (!col.fields.getByName('reactions')) {
        col.fields.addAt(
          col.fields.length,
          new JSONField({
            name: 'reactions',
            required: false,
          }),
        )
        modified = true
      }
      if (!col.fields.getByName('reply_to')) {
        col.fields.addAt(
          col.fields.length,
          new JSONField({
            name: 'reply_to',
            required: false,
          }),
        )
        modified = true
      }
      if (!col.fields.getByName('edited')) {
        col.fields.addAt(
          col.fields.length,
          new BoolField({
            name: 'edited',
            required: false,
          }),
        )
        modified = true
      }
      if (!col.fields.getByName('deleted')) {
        col.fields.addAt(
          col.fields.length,
          new BoolField({
            name: 'deleted',
            required: false,
          }),
        )
        modified = true
      }
      if (modified) {
        app.save(col)
      }
    }
  } catch (err) {
    console.warn('[0294] Erro ao expandir editor_collab_messages:', err)
  }

  // 2. Garantir registro de crm_webhook_url em app_settings se não existir
  try {
    const settingsCol = app.findCollectionByNameOrId('app_settings')
    if (settingsCol) {
      let existing = null
      try {
        existing = app.findFirstRecordByFilter('app_settings', "key = 'crm_webhook_url'")
      } catch {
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
    console.warn('[0294] Erro ao seedar crm_webhook_url em app_settings:', err)
  }
})
