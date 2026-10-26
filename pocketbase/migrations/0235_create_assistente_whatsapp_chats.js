migrate(
  (app) => {
    // Coleção assistente_whatsapp_chats para histórico de conversas do WhatsApp com a IA
    try {
      app.findCollectionByNameOrId('assistente_whatsapp_chats')
    } catch {
      const chatsCol = new Collection({
        name: 'assistente_whatsapp_chats',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: null, // superuser/hook
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'phone', type: 'text', required: true },
          { name: 'contact_name', type: 'text' },
          { name: 'conversation_id', type: 'text' },
          { name: 'last_user_message', type: 'text', max: 5000 },
          { name: 'last_assistant_response', type: 'text', max: 5000 },
          { name: 'message_count', type: 'number' },
          { name: 'last_interaction', type: 'date' },
          { name: 'status', type: 'text' }, // active, closed, failed
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_awc_phone ON assistente_whatsapp_chats (phone)',
          'CREATE INDEX idx_awc_updated ON assistente_whatsapp_chats (updated DESC)',
        ],
      })
      app.save(chatsCol)
    }

    // Configuração no app_settings para ativar/desativar atendimento do Assistente IA no WhatsApp
    try {
      const settingsCol = app.findCollectionByNameOrId('app_settings')
      let existFlag = null
      try {
        existFlag = app.findFirstRecordByData('app_settings', 'key', 'assistente_whatsapp_enabled')
      } catch (_) {}

      if (!existFlag) {
        const flagRec = new Record(settingsCol)
        flagRec.set('key', 'assistente_whatsapp_enabled')
        flagRec.set('value_bool', true)
        flagRec.set('value_text', 'Atendimento do Assistente IA pelo WhatsApp via Suri')
        app.save(flagRec)
      }
    } catch (setErr) {
      console.warn('Erro ao configurar flag assistente_whatsapp_enabled:', setErr)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('assistente_whatsapp_chats')
      app.delete(col)
    } catch {}
  },
)
