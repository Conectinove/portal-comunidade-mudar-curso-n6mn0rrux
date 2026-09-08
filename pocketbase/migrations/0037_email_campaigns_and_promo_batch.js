migrate(
  (app) => {
    // 1. Criar coleção email_campaigns para registrar envios em massa com anti-spam e idempotência
    try {
      app.findCollectionByNameOrId('email_campaigns')
    } catch (_) {
      const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')

      const collection = new Collection({
        name: 'email_campaigns',
        type: 'base',
        listRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        viewRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          { name: 'campaign_key', type: 'text', required: true },
          { name: 'recipient_email', type: 'email', required: true },
          {
            name: 'user',
            type: 'relation',
            required: false,
            collectionId: usersCol.id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'sent_at', type: 'date', required: true },
          {
            name: 'status',
            type: 'select',
            required: true,
            values: ['enviado', 'falha', 'ignorado'],
            maxSelect: 1,
          },
          { name: 'error_message', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_campaign_key_recipient ON email_campaigns (campaign_key, recipient_email)',
          'CREATE INDEX idx_campaign_key ON email_campaigns (campaign_key)',
        ],
      })
      app.save(collection)
    }

    // 2. Criar configuração padrão do lote promocional SERPRÓ em app_settings se não existir
    try {
      const appSettingsCol = app.findCollectionByNameOrId('app_settings')
      try {
        app.findFirstRecordByData('app_settings', 'key', 'serpro_promo_batch')
      } catch (_) {
        const batchSetting = new Record(appSettingsCol)
        batchSetting.set('key', 'serpro_promo_batch')
        batchSetting.set('value_bool', true)
        batchSetting.set(
          'value_text',
          JSON.stringify({
            total_slots: 50,
            deadline: '2026-09-30T23:59:59.000Z',
            promo_price: 297,
            original_price: 597,
            batch_name: 'Lote 1 — Lançamento Oficial',
          }),
        )
        batchSetting.set(
          'description',
          'Configuração do lote promocional do curso SERPRÓ (total de vagas e data-limite)',
        )
        app.save(batchSetting)
      }
    } catch (_) {}
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('email_campaigns')
      app.delete(col)
    } catch (_) {}
  },
)
