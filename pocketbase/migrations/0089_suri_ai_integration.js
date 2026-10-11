migrate(
  (app) => {
    // 1. Coleção integrations_settings (somente admins autenticados podem ver ou alterar)
    // Regra de RLS: apenas admin tem acesso
    try {
      app.findCollectionByNameOrId('integrations_settings')
    } catch (_) {
      const adminRule = "@request.auth.id != '' && @request.auth.role = 'admin'"
      const intCol = new Collection({
        name: 'integrations_settings',
        type: 'base',
        listRule: adminRule,
        viewRule: adminRule,
        createRule: adminRule,
        updateRule: adminRule,
        deleteRule: adminRule,
        fields: [
          { name: 'provider', type: 'text', required: true },
          { name: 'identifier', type: 'text' },
          { name: 'token', type: 'text' },
          { name: 'endpoint', type: 'text' },
          { name: 'phone', type: 'text' },
          { name: 'extra_config', type: 'json' },
          { name: 'is_active', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_integrations_provider ON integrations_settings (provider)',
        ],
      })
      app.save(intCol)

      // Inserir registro inicial da Suri AI com valores sugeridos (sem token hardcoded)
      const suriRec = new Record(intCol)
      suriRec.set('provider', 'suri')
      suriRec.set('identifier', 'cb11960664')
      suriRec.set('token', '') // Token NÃO inserido hardcoded
      suriRec.set('endpoint', 'https://cb11960664.api.suri.ai/')
      suriRec.set('phone', '556992680811')
      suriRec.set('is_active', true)
      suriRec.set('extra_config', {
        channel: 'WhatsApp',
        channel_id: 'wp464492136747879',
        channel_name: 'WhatsApp 01',
        provider_name: 'Suri',
        business_account_id: '1447402467266684',
        phone_number_id: '464492136747879',
      })
      app.save(suriRec)
    }

    // 2. Coleção whatsapp_messages para armazenar mensagens recebidas via webhook
    // e histórico de interações (somente admin visualiza)
    try {
      app.findCollectionByNameOrId('whatsapp_messages')
    } catch (_) {
      const adminRule = "@request.auth.id != '' && @request.auth.role = 'admin'"
      const msgCol = new Collection({
        name: 'whatsapp_messages',
        type: 'base',
        listRule: adminRule,
        viewRule: adminRule,
        createRule: adminRule,
        updateRule: adminRule,
        deleteRule: adminRule,
        fields: [
          { name: 'provider', type: 'text' }, // 'suri' | 'wati'
          { name: 'direction', type: 'select', values: ['inbound', 'outbound'], maxSelect: 1 },
          { name: 'sender', type: 'text' }, // Telefone remetente ou nome
          { name: 'recipient', type: 'text' }, // Telefone destinatário
          { name: 'text', type: 'text' },
          { name: 'channel', type: 'text' }, // 'WhatsApp' etc.
          { name: 'event_type', type: 'text' }, // 'message', 'status', 'contact'
          { name: 'status', type: 'text' }, // 'received', 'sent', 'delivered', 'read', 'failed'
          { name: 'raw_payload', type: 'json' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_wa_messages_created ON whatsapp_messages (created DESC)',
          'CREATE INDEX idx_wa_messages_sender ON whatsapp_messages (sender)',
        ],
      })
      app.save(msgCol)
    }
  },
  (app) => {
    try {
      const intCol = app.findCollectionByNameOrId('integrations_settings')
      app.delete(intCol)
    } catch (_) {}
    try {
      const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
      app.delete(msgCol)
    } catch (_) {}
  },
)
