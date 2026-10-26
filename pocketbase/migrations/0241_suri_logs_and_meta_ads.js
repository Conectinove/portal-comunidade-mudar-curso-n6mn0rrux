/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    // 1. Criar collection suri_logs para histórico de auditoria WhatsApp / Suri
    try {
      const existing = app.findCollectionByNameOrId('suri_logs')
      if (existing) return
    } catch (_) {}

    const collection = new Collection({
      name: 'suri_logs',
      type: 'base',
      listRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      viewRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      createRule: '',
      updateRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      deleteRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      fields: [
        {
          name: 'direction',
          type: 'select',
          required: true,
          values: ['inbound', 'outbound'],
        },
        {
          name: 'event',
          type: 'select',
          required: true,
          values: ['message_received', 'send_attempt', 'webhook_test', 'delivery_status'],
        },
        {
          name: 'channel_id',
          type: 'text',
          required: false,
        },
        {
          name: 'phone',
          type: 'text',
          required: false,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['ok', 'erro'],
        },
        {
          name: 'status_code',
          type: 'number',
          required: false,
        },
        {
          name: 'response_time_ms',
          type: 'number',
          required: false,
        },
        {
          name: 'payload_summary',
          type: 'text',
          required: false,
        },
        {
          name: 'error_message',
          type: 'text',
          required: false,
        },
        {
          name: 'conversation_ref',
          type: 'text',
          required: false,
        },
        {
          name: 'raw_payload',
          type: 'json',
          required: false,
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE INDEX idx_suri_logs_direction ON suri_logs (direction)',
        'CREATE INDEX idx_suri_logs_event ON suri_logs (event)',
        'CREATE INDEX idx_suri_logs_status ON suri_logs (status)',
        'CREATE INDEX idx_suri_logs_created ON suri_logs (created DESC)',
      ],
    })

    app.save(collection)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('suri_logs')
      if (col) {
        app.delete(col)
      }
    } catch (_) {}
  },
)
