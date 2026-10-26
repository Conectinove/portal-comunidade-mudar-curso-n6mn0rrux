/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Criar coleção email_marketing_logs
    try {
      try {
        const existing = app.findCollectionByNameOrId('email_marketing_logs')
        if (existing) return
      } catch (_) {}

      const logsCol = new Collection({
        name: 'email_marketing_logs',
        type: 'base',
        listRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        viewRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        createRule: '', // Server-side or authenticated
        updateRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        deleteRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        fields: [
          { name: 'provider', type: 'text', required: true }, // mailchimp, brevo, activecampaign, webhook
          { name: 'event_type', type: 'text', required: true }, // lead_captado, cadastro_conta, quiz_concluido, checkout_iniciado, matricula_paga
          { name: 'contact_email', type: 'text', required: true },
          { name: 'contact_name', type: 'text' },
          { name: 'tags', type: 'json' },
          { name: 'status', type: 'text', required: true }, // success, error
          { name: 'status_code', type: 'number' },
          { name: 'response_time_ms', type: 'number' },
          { name: 'response_body', type: 'text' },
          { name: 'error_message', type: 'text' },
          { name: 'is_test', type: 'bool' },
          { name: 'is_resend', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_em_logs_provider ON email_marketing_logs (provider)',
          'CREATE INDEX idx_em_logs_event ON email_marketing_logs (event_type)',
          'CREATE INDEX idx_em_logs_status ON email_marketing_logs (status)',
          'CREATE INDEX idx_em_logs_created ON email_marketing_logs (created DESC)',
        ],
      })
      app.save(logsCol)
    } catch (err) {
      console.warn('[0240] Erro ao criar email_marketing_logs:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('email_marketing_logs')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
