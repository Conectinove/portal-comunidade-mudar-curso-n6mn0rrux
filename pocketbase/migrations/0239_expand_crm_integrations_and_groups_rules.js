/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Expandir crm_integrations com novos campos de configuração avançada
    try {
      const crmCol = app.findCollectionByNameOrId('crm_integrations')
      if (crmCol) {
        // http_method: POST ou PUT
        try {
          crmCol.fields.add(
            new SelectField({
              name: 'http_method',
              values: ['POST', 'PUT'],
              maxSelect: 1,
            }),
          )
        } catch (_) {}

        // custom_headers: pares chave/valor [{ name: "X-Token", value: "xyz" }]
        try {
          crmCol.fields.add(
            new JSONField({
              name: 'custom_headers',
            }),
          )
        } catch (_) {}

        // payload_format: "flat_json" | "nested_crm" | "form_urlencoded"
        try {
          crmCol.fields.add(
            new SelectField({
              name: 'payload_format',
              values: ['flat_json', 'nested_crm', 'form_urlencoded'],
              maxSelect: 1,
            }),
          )
        } catch (_) {}

        // field_mapping: mapeamento campo interno -> campo CRM { "nome": "firstname", "email": "contact_email", ... }
        try {
          crmCol.fields.add(
            new JSONField({
              name: 'field_mapping',
            }),
          )
        } catch (_) {}

        app.save(crmCol)
      }
    } catch (err) {
      console.warn('[0239] Erro ao expandir crm_integrations:', err)
    }

    // 2. Criar coleção crm_logs para histórico de sincronizações, reenvios e auditoria
    try {
      try {
        const existingLogs = app.findCollectionByNameOrId('crm_logs')
        if (existingLogs) return
      } catch (_) {}

      const logsCol = new Collection({
        name: 'crm_logs',
        type: 'base',
        listRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        viewRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        createRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        updateRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        deleteRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        fields: [
          { name: 'integration_id', type: 'text' },
          { name: 'integration_name', type: 'text' },
          { name: 'event_type', type: 'text', required: true }, // lead_novo, lead_qualificado, venda, matricula, etc.
          { name: 'endpoint_url', type: 'url', required: true },
          { name: 'http_method', type: 'text' }, // POST, PUT
          { name: 'status', type: 'text', required: true }, // success, error
          { name: 'status_code', type: 'number' },
          { name: 'response_time_ms', type: 'number' },
          { name: 'payload_sent', type: 'json' },
          { name: 'response_body', type: 'text' },
          { name: 'error_message', type: 'text' },
          { name: 'is_test', type: 'bool' },
          { name: 'is_resend', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_crm_logs_event ON crm_logs (event_type)',
          'CREATE INDEX idx_crm_logs_status ON crm_logs (status)',
          'CREATE INDEX idx_crm_logs_created ON crm_logs (created DESC)',
        ],
      })
      app.save(logsCol)
    } catch (err) {
      console.warn('[0239] Erro ao criar crm_logs:', err)
    }

    // 3. Atualizar regras da coleção groups para permitir que admin_master crie, edite e exclua qualquer grupo
    try {
      const groupsCol = app.findCollectionByNameOrId('groups')
      if (groupsCol) {
        // Regras: dono OU admin_master OU admin
        groupsCol.createRule =
          '@request.auth.id != "" && (owner = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")'
        groupsCol.updateRule =
          '@request.auth.id != "" && (owner = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")'
        groupsCol.deleteRule =
          '@request.auth.id != "" && (owner = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")'
        app.save(groupsCol)
      }
    } catch (err) {
      console.warn('[0239] Erro ao atualizar regras de groups:', err)
    }
  },
  (app) => {
    try {
      const logsCol = app.findCollectionByNameOrId('crm_logs')
      if (logsCol) app.delete(logsCol)
    } catch (_) {}
  },
)
