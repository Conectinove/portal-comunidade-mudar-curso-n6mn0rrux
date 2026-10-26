// pocketbase/migrations/0258_sales_goals_and_performance_alerts.js
migrate(
  (app) => {
    // 1. Coleção sales_goals
    try {
      app.findCollectionByNameOrId('sales_goals')
    } catch {
      const salesGoals = new Collection({
        name: 'sales_goals',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        fields: [
          {
            name: 'period_type',
            type: 'select',
            required: true,
            values: ['month', 'week', 'quarter'],
          },
          {
            name: 'period_key',
            type: 'text',
            required: true,
          },
          {
            name: 'target_revenue',
            type: 'number',
          },
          {
            name: 'achieved_revenue',
            type: 'number',
          },
          {
            name: 'target_enrollments',
            type: 'number',
          },
          {
            name: 'achieved_enrollments',
            type: 'number',
          },
          {
            name: 'owner',
            type: 'relation',
            collectionId: '_pb_users_auth_',
            cascadeDelete: false,
            maxSelect: 1,
          },
          {
            name: 'status',
            type: 'select',
            values: ['active', 'achieved', 'exceeded', 'missed', 'closed'],
          },
          {
            name: 'notes',
            type: 'text',
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_sales_goals_period ON sales_goals (period_type, period_key)',
          'CREATE INDEX idx_sales_goals_status ON sales_goals (status)',
        ],
      })
      app.save(salesGoals)
    }

    // 2. Coleção performance_alerts
    try {
      app.findCollectionByNameOrId('performance_alerts')
    } catch {
      const perfAlerts = new Collection({
        name: 'performance_alerts',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        fields: [
          {
            name: 'alert_type',
            type: 'select',
            required: true,
            values: [
              'meta_risco',
              'evasao_alta',
              'lead_sem_contato_24h',
              'aluno_em_risco',
              'custom',
            ],
          },
          {
            name: 'title',
            type: 'text',
            required: true,
          },
          {
            name: 'message',
            type: 'text',
            required: true,
          },
          {
            name: 'severity',
            type: 'select',
            required: true,
            values: ['info', 'warning', 'critical'],
          },
          {
            name: 'status',
            type: 'select',
            values: ['disparado', 'pendente', 'resolvido', 'ignorado'],
          },
          {
            name: 'channel',
            type: 'text',
          },
          {
            name: 'deduplication_key',
            type: 'text',
          },
          {
            name: 'metadata',
            type: 'json',
          },
          {
            name: 'triggered_at',
            type: 'date',
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_performance_alerts_dedup ON performance_alerts (deduplication_key)',
          'CREATE INDEX idx_performance_alerts_type ON performance_alerts (alert_type)',
          'CREATE INDEX idx_performance_alerts_created ON performance_alerts (created DESC)',
        ],
      })
      app.save(perfAlerts)
    }

    // 3. Seed inicial da meta do mês atual se não existir
    try {
      const now = new Date()
      const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
      const existingGoals = app.findRecordsByFilter(
        'sales_goals',
        `period_key = "${currentMonthKey}"`,
        '',
        1,
        0,
      )
      if (existingGoals.length === 0) {
        const sgCol = app.findCollectionByNameOrId('sales_goals')
        const defaultGoal = new Record(sgCol)
        defaultGoal.set('period_type', 'month')
        defaultGoal.set('period_key', currentMonthKey)
        defaultGoal.set('target_revenue', 25000)
        defaultGoal.set('achieved_revenue', 0)
        defaultGoal.set('target_enrollments', 50)
        defaultGoal.set('achieved_enrollments', 0)
        defaultGoal.set('status', 'active')
        defaultGoal.set('notes', 'Meta inicial do mês corrente')
        app.save(defaultGoal)
      }
    } catch (e) {
      console.warn('Aviso seed sales_goals:', e)
    }
  },
  (app) => {
    try {
      const sg = app.findCollectionByNameOrId('sales_goals')
      if (sg) app.delete(sg)
      const pa = app.findCollectionByNameOrId('performance_alerts')
      if (pa) app.delete(pa)
    } catch (_) {}
  },
)
