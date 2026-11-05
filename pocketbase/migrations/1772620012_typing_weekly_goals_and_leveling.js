// pocketbase/migrations/1772620012_typing_weekly_goals_and_leveling.js
migrate(
  (app) => {
    // 1. Coleção user_typing_weekly_goals (Metas de treino semanais por aluno)
    try {
      const existing = app.findCollectionByNameOrId('user_typing_weekly_goals')
      if (!existing) throw new Error('not found')
    } catch (_) {
      const weeklyGoalsCol = new Collection({
        name: 'user_typing_weekly_goals',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'year_week', // formato '2026-W45'
            type: 'text',
            required: true,
          },
          {
            name: 'target_sessions',
            type: 'number',
          },
          {
            name: 'target_minutes',
            type: 'number',
          },
          {
            name: 'target_wpm',
            type: 'number',
          },
          {
            name: 'target_accuracy',
            type: 'number',
          },
          {
            name: 'completed_sessions',
            type: 'number',
          },
          {
            name: 'completed_minutes',
            type: 'number',
          },
          {
            name: 'best_wpm',
            type: 'number',
          },
          {
            name: 'avg_accuracy',
            type: 'number',
          },
          {
            name: 'achieved',
            type: 'bool',
          },
          {
            name: 'achieved_at',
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
          'CREATE INDEX idx_weekly_goals_user ON user_typing_weekly_goals (user)',
          'CREATE INDEX idx_weekly_goals_user_week ON user_typing_weekly_goals (user, year_week)',
        ],
      })
      app.save(weeklyGoalsCol)
    }

    // 2. Coleção user_typing_leveling_progress (Progresso em módulos de nivelamento)
    try {
      const existing = app.findCollectionByNameOrId('user_typing_leveling_progress')
      if (!existing) throw new Error('not found')
    } catch (_) {
      const levelingCol = new Collection({
        name: 'user_typing_leveling_progress',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'track_id', // 'fundamentos' | 'velocidade' | 'precisao'
            type: 'text',
            required: true,
          },
          {
            name: 'step_id', // 'step-1', 'step-2', etc.
            type: 'text',
            required: true,
          },
          {
            name: 'step_order',
            type: 'number',
          },
          {
            name: 'status', // 'locked' | 'current' | 'completed'
            type: 'text',
          },
          {
            name: 'best_wpm',
            type: 'number',
          },
          {
            name: 'best_accuracy',
            type: 'number',
          },
          {
            name: 'attempts_count',
            type: 'number',
          },
          {
            name: 'completed_at',
            type: 'text',
          },
          {
            name: 'last_attempt_at',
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
          'CREATE INDEX idx_leveling_user ON user_typing_leveling_progress (user)',
          'CREATE INDEX idx_leveling_user_track ON user_typing_leveling_progress (user, track_id)',
          'CREATE INDEX idx_leveling_user_track_step ON user_typing_leveling_progress (user, track_id, step_id)',
        ],
      })
      app.save(levelingCol)
    }
  },
  (app) => {
    try {
      const c1 = app.findCollectionByNameOrId('user_typing_weekly_goals')
      if (c1) app.delete(c1)
    } catch (_) {}
    try {
      const c2 = app.findCollectionByNameOrId('user_typing_leveling_progress')
      if (c2) app.delete(c2)
    } catch (_) {}
  },
)
