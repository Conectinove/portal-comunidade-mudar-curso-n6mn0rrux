// Migração 1775000600 — Lab de Digitação: metas diárias de treino e planos
// de treino pessoal (ambos dono-only, criados pelo próprio aluno).
//
// typing_daily_goals: UMA linha por usuário. type = 'sessions' | 'minutes';
// target = nº alvo (treinos ou minutos/dia); ofensiva (streak) é derivada
// client-side das sessões — a coleção guarda a configuração, não o histórico.
// typing_training_plans: vários planos possíveis, mas o lab usa apenas o
// plano ativo (active = true). target_wpm/target_accuracy podem ser 0
// (= "sem alvo" para aquele eixo).
migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')

    const goals = new Collection({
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
    app.save(goals)

    const plans = new Collection({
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
        { name: 'duration_days', type: 'number', required: true, onlyInt: true, min: 1, max: 365 },
        { name: 'started_at', type: 'date' },
        { name: 'active', type: 'bool' },
        { name: 'completed', type: 'bool' },
      ],
      indexes: ['CREATE INDEX idx_plans_user_active ON typing_training_plans (user, active)'],
    })
    app.save(plans)
  },
  (app) => {
    // Rollback honesto: remove as coleções criadas.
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
