// Migração corretiva 1775000601 — Lab de Digitação: cria typing_daily_goals e
// typing_training_plans caso a 1775000600 não tenha persistido (a plataforma a
// marcou como aplicada, mas as coleções não existem no live). Idempotente:
// se a coleção já existir, não toca nela. Regras dono-only, mesmas da 0600.
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')

    let goals = null
    try {
      goals = app.findCollectionByNameOrId('typing_daily_goals')
    } catch {
      goals = null
    }
    if (!goals) {
      const g = new Collection({
        name: 'typing_daily_goals',
        type: 'base',
        listRule: 'user.id = @request.auth.id',
        viewRule: 'user.id = @request.auth.id',
        createRule: 'user.id = @request.auth.id && @request.body.user.id = @request.auth.id',
        updateRule: 'user.id = @request.auth.id',
        deleteRule: 'user.id = @request.auth.id',
        fields: [
          { name: 'user', type: 'relation', required: true, collectionId: users.id, maxSelect: 1 },
          {
            name: 'type',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['sessions', 'minutes'],
          },
          { name: 'target', type: 'number', required: true, onlyInt: true, min: 1, max: 500 },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_daily_goals_user ON typing_daily_goals (user)'],
      })
      app.save(g)
    }

    let plans = null
    try {
      plans = app.findCollectionByNameOrId('typing_training_plans')
    } catch {
      plans = null
    }
    if (!plans) {
      const p = new Collection({
        name: 'typing_training_plans',
        type: 'base',
        listRule: 'user.id = @request.auth.id',
        viewRule: 'user.id = @request.auth.id',
        createRule: 'user.id = @request.auth.id && @request.body.user.id = @request.auth.id',
        updateRule: 'user.id = @request.auth.id',
        deleteRule: 'user.id = @request.auth.id',
        fields: [
          { name: 'user', type: 'relation', required: true, collectionId: users.id, maxSelect: 1 },
          { name: 'name', type: 'text', required: true, max: 80 },
          { name: 'target_wpm', type: 'number', onlyInt: true, min: 0, max: 500 },
          { name: 'target_accuracy', type: 'number', onlyInt: true, min: 0, max: 100 },
          {
            name: 'duration_days',
            type: 'number',
            required: true,
            onlyInt: true,
            min: 1,
            max: 365,
          },
          { name: 'started_at', type: 'date' },
          { name: 'active', type: 'bool' },
          { name: 'completed', type: 'bool' },
        ],
        indexes: ['CREATE INDEX idx_plans_user_active ON typing_training_plans (user, active)'],
      })
      app.save(p)
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('typing_training_plans'))
    } catch {
      /* não existia */
    }
    try {
      app.delete(app.findCollectionByNameOrId('typing_daily_goals'))
    } catch {
      /* não existia */
    }
  },
)
