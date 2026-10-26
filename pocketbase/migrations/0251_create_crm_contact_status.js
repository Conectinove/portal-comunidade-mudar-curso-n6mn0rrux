/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Atualizar API rule de list/view de user_notification_prefs para permitir Admin Master visualizar ou gerenciar
    try {
      const prefsCol = app.findCollectionByNameOrId('user_notification_prefs')
      if (prefsCol) {
        prefsCol.listRule =
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'admin_master')"
        prefsCol.viewRule =
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'admin_master')"
        prefsCol.updateRule =
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin' || @request.auth.role = 'admin_master')"
        app.save(prefsCol)
      }
    } catch (err) {
      console.warn('[0251] Aviso ao atualizar regras de user_notification_prefs:', err)
    }

    // 2. Criar coleção crm_contact_status para rastrear status de sincronização por contato
    try {
      const existing = app.findCollectionByNameOrId('crm_contact_status')
      if (existing) return
    } catch (_) {}

    const collection = new Collection({
      name: 'crm_contact_status',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      viewRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      createRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
      fields: [
        {
          name: 'user',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'contact_name',
          type: 'text',
          required: true,
        },
        {
          name: 'contact_email',
          type: 'email',
          required: false,
        },
        {
          name: 'contact_phone',
          type: 'text',
          required: false,
        },
        {
          name: 'contact_type',
          type: 'select',
          values: ['aluno', 'lead', 'venda'],
          required: false,
        },
        {
          name: 'sync_status',
          type: 'select',
          values: ['sincronizado', 'erro', 'pendente'],
          required: true,
        },
        {
          name: 'last_sync_at',
          type: 'date',
          required: false,
        },
        {
          name: 'last_error',
          type: 'text',
          required: false,
        },
        {
          name: 'integration_id',
          type: 'text',
          required: false,
        },
        {
          name: 'metadata',
          type: 'json',
          required: false,
        },
      ],
      indexes: [
        'CREATE INDEX idx_crm_contact_status_user ON crm_contact_status (user)',
        'CREATE INDEX idx_crm_contact_status_status ON crm_contact_status (sync_status)',
        'CREATE INDEX idx_crm_contact_status_email ON crm_contact_status (contact_email)',
      ],
    })

    app.save(collection)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('crm_contact_status')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
