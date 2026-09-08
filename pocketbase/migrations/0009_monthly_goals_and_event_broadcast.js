migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    const userCollectionId = users.id

    // 1. Adicionar toggle específico notify_event_broadcast em user_settings
    const userSettings = app.findCollectionByNameOrId('user_settings')
    if (!userSettings.fields.getByName('notify_event_broadcast')) {
      userSettings.fields.add(
        new BoolField({
          name: 'notify_event_broadcast',
          required: false,
        }),
      )
      app.save(userSettings)
    }

    // 2. Criar coleção monthly_goals para mapa de metas mensais integrado ao Planner 360
    let monthlyGoals
    try {
      monthlyGoals = app.findCollectionByNameOrId('monthly_goals')
    } catch (_) {
      monthlyGoals = new Collection({
        name: 'monthly_goals',
        type: 'base',
        listRule: "@request.auth.id != '' && user = @request.auth.id",
        viewRule: "@request.auth.id != '' && user = @request.auth.id",
        createRule: "@request.auth.id != '' && user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: userCollectionId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'title', type: 'text', required: true, max: 200 },
          { name: 'description', type: 'text', max: 500 },
          {
            name: 'category',
            type: 'select',
            required: true,
            values: ['aulas', 'horas', 'ofensiva', 'simulado', 'geral'],
            maxSelect: 1,
          },
          { name: 'month', type: 'text', required: true, max: 7 }, // Formato 'YYYY-MM', ex: '2025-03'
          { name: 'week', type: 'number', onlyInt: true, min: 1, max: 4 }, // Semana 1 a 4 do mapa
          { name: 'target', type: 'number', required: true, onlyInt: true, min: 1 },
          { name: 'current', type: 'number', onlyInt: true, min: 0 },
          { name: 'unit', type: 'text', max: 50 }, // ex: 'aulas', 'horas', 'dias'
          { name: 'completed', type: 'bool' },
          { name: 'completed_at', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_monthly_goals_user_month ON monthly_goals (user, month)',
          'CREATE INDEX idx_monthly_goals_user_week ON monthly_goals (user, week)',
          'CREATE INDEX idx_monthly_goals_completed ON monthly_goals (user, completed)',
        ],
      })
      app.save(monthlyGoals)
    }

    // 3. Seed metas iniciais de demonstração para a conta demo ronaldoconectinove@gmail.com
    try {
      const demoUser = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
      const currentMonth = new Date().toISOString().slice(0, 7) // 'YYYY-MM'

      const existingGoals = app.findRecordsByFilter(
        'monthly_goals',
        'user = "' + demoUser.id + '" && month = "' + currentMonth + '"',
        'created',
        1,
        0,
      )

      if (existingGoals.length === 0) {
        const seedData = [
          {
            title: 'Concluir 5 aulas na Sala de Aula',
            description: 'Avançar nas trilhas de Português e Redação',
            category: 'aulas',
            week: 1,
            target: 5,
            current: 3,
            unit: 'aulas',
            completed: false,
          },
          {
            title: 'Alcançar ofensiva de 7 dias',
            description: 'Manter a constância diária no Portal Planner 360',
            category: 'ofensiva',
            week: 2,
            target: 7,
            current: 5,
            unit: 'dias',
            completed: false,
          },
          {
            title: 'Estudar 10 horas com o Planner 360',
            description: 'Cronometrar sessões com foco total',
            category: 'horas',
            week: 3,
            target: 10,
            current: 6,
            unit: 'horas',
            completed: false,
          },
          {
            title: 'Concluir a Trilha de Redação Nota 1000',
            description: 'Finalizar todas as aulas da trilha e emitir certificado',
            category: 'aulas',
            week: 4,
            target: 1,
            current: 0,
            unit: 'trilha',
            completed: false,
          },
        ]

        for (const item of seedData) {
          const rec = new Record(monthlyGoals)
          rec.set('user', demoUser.id)
          rec.set('title', item.title)
          rec.set('description', item.description)
          rec.set('category', item.category)
          rec.set('month', currentMonth)
          rec.set('week', item.week)
          rec.set('target', item.target)
          rec.set('current', item.current)
          rec.set('unit', item.unit)
          rec.set('completed', item.completed)
          app.save(rec)
        }
      }
    } catch (_) {}
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('monthly_goals'))
    } catch (_) {}

    try {
      const userSettings = app.findCollectionByNameOrId('user_settings')
      if (userSettings.fields.getByName('notify_event_broadcast')) {
        userSettings.fields.removeByName('notify_event_broadcast')
      }
      app.save(userSettings)
    } catch (_) {}
  },
)
