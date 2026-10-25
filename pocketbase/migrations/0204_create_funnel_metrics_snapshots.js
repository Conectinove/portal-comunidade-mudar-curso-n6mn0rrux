migrate(
  (app) => {
    // Verificar se já existe a coleção funnel_metrics_snapshots
    try {
      const existing = app.findCollectionByNameOrId('funnel_metrics_snapshots')
      if (existing) {
        return
      }
    } catch (_) {}

    const collection = new Collection({
      name: 'funnel_metrics_snapshots',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'snapshot_date',
          type: 'text',
          required: true,
        },
        {
          name: 'total_leads',
          type: 'number',
        },
        {
          name: 'taxa_conversao',
          type: 'number',
        },
        {
          name: 'valor_em_negociacao',
          type: 'number',
        },
        {
          name: 'ticket_medio',
          type: 'number',
        },
        {
          name: 'tempo_medio_dias',
          type: 'number',
        },
        {
          name: 'matriculados',
          type: 'number',
        },
        {
          name: 'leads_por_origem',
          type: 'json',
        },
        {
          name: 'created_by',
          type: 'text',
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
        'CREATE UNIQUE INDEX idx_funnel_snapshot_date ON funnel_metrics_snapshots (snapshot_date)',
        'CREATE INDEX idx_funnel_snapshot_created ON funnel_metrics_snapshots (created)',
      ],
    })

    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('funnel_metrics_snapshots')
      if (collection) {
        app.delete(collection)
      }
    } catch (_) {}
  },
)
