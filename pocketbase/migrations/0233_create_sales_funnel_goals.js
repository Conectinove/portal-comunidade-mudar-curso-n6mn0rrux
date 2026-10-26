migrate(
  (app) => {
    // 1. Coleção sales_funnel_goals (Frente 1: Metas no Funil de Vendas)
    try {
      app.findCollectionByNameOrId('sales_funnel_goals')
    } catch {
      const funnelGoals = new Collection({
        name: 'sales_funnel_goals',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.role = 'admin_master')",
        fields: [
          { name: 'period_month', type: 'text', required: true }, // formato YYYY-MM (ex: 2026-05)
          { name: 'target_views', type: 'number' },
          { name: 'target_read_complete', type: 'number' },
          { name: 'target_product_clicks', type: 'number' },
          { name: 'target_checkout_opens', type: 'number' },
          { name: 'target_purchases', type: 'number' },
          { name: 'target_revenue_brl', type: 'number' },
          { name: 'notes', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_sales_funnel_goals_month ON sales_funnel_goals (period_month)',
        ],
      })
      app.save(funnelGoals)
    }

    // Seed meta inicial para o mês corrente se ainda não existir
    try {
      const now = new Date()
      const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
      const existing = app.findRecordsByFilter(
        'sales_funnel_goals',
        `period_month = "${currentMonth}"`,
        '',
        1,
        0,
      )
      if (existing.length === 0) {
        const col = app.findCollectionByNameOrId('sales_funnel_goals')
        const rec = new Record(col)
        rec.set('period_month', currentMonth)
        rec.set('target_views', 1500)
        rec.set('target_read_complete', 600)
        rec.set('target_product_clicks', 250)
        rec.set('target_checkout_opens', 100)
        rec.set('target_purchases', 30)
        rec.set('target_revenue_brl', 8500)
        rec.set('notes', 'Meta do mês corrente criada automaticamente pelo portal.')
        app.save(rec)
      }
    } catch (seedErr) {
      console.warn('Erro ao criar seed de sales_funnel_goals:', seedErr)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('sales_funnel_goals')
      app.delete(col)
    } catch {}
  },
)
