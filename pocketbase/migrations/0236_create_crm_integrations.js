/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Coleção crm_integrations
    try {
      const existing = app.findCollectionByNameOrId('crm_integrations')
      if (existing) return
    } catch (_) {}

    const crmCol = new Collection({
      name: 'crm_integrations',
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
        { name: 'name', type: 'text', required: true },
        { name: 'provider', type: 'text' }, // hubspot, pipedrive, rdstation, webhook, outro
        { name: 'endpoint_url', type: 'url', required: true },
        { name: 'api_key_hint', type: 'text' }, // hint mascarado, ex.: ****abcd
        { name: 'auth_header_name', type: 'text' }, // Authorization, X-Api-Key, etc.
        { name: 'auth_header_prefix', type: 'text' }, // Bearer, Token, etc.
        { name: 'active', type: 'bool' },
        { name: 'events_enabled', type: 'json' }, // ["lead_novo", "lead_qualificado", "venda", "matricula"]
        { name: 'mask_phone', type: 'bool' },
        { name: 'last_sync_at', type: 'date' },
        { name: 'last_sync_status', type: 'text' }, // success | error
        { name: 'last_sync_message', type: 'text' },
        { name: 'success_count', type: 'number' },
        { name: 'error_count', type: 'number' },
        { name: 'last_payload_sample', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [],
    })
    app.save(crmCol)

    // Seed com configuração inicial desativada para fácil preenchimento pelo usuário
    try {
      const rec = new Record(crmCol)
      rec.set('name', 'Webhook CRM Principal (RD Station / HubSpot / Pipedrive)')
      rec.set('provider', 'webhook')
      rec.set('endpoint_url', 'https://api.exemplo-crm.com/v1/webhook')
      rec.set('api_key_hint', '****demo')
      rec.set('auth_header_name', 'Authorization')
      rec.set('auth_header_prefix', 'Bearer')
      rec.set('active', false)
      rec.set(
        'events_enabled',
        JSON.stringify(['lead_novo', 'lead_qualificado', 'venda', 'matricula']),
      )
      rec.set('mask_phone', false)
      rec.set('success_count', 0)
      rec.set('error_count', 0)
      app.save(rec)
    } catch (_) {}
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('crm_integrations')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
