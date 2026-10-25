// pocketbase/migrations/0206_create_external_certifications_and_typing_goals.js
migrate(
  (app) => {
    // 1. Coleção external_certifications
    try {
      const existingCerts = app.findCollectionByNameOrId('external_certifications')
      if (!existingCerts) {
        throw new Error('not found')
      }
    } catch (_) {
      const certsCollection = new Collection({
        name: 'external_certifications',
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
            name: 'title',
            type: 'text',
            required: true,
          },
          {
            name: 'issuer',
            type: 'text',
            required: true,
          },
          {
            name: 'issue_date',
            type: 'text',
          },
          {
            name: 'workload_hours',
            type: 'number',
          },
          {
            name: 'score',
            type: 'text',
          },
          {
            name: 'credential_url',
            type: 'text',
          },
          {
            name: 'credential_code',
            type: 'text',
          },
          {
            name: 'source',
            type: 'text',
          },
          {
            name: 'skills',
            type: 'json',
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
          'CREATE INDEX idx_ext_certs_user ON external_certifications (user)',
          'CREATE INDEX idx_ext_certs_date ON external_certifications (issue_date)',
        ],
      })
      app.save(certsCollection)
    }

    // 2. Coleção user_typing_goals (Metas personalizadas de digitação)
    try {
      const existingGoals = app.findCollectionByNameOrId('user_typing_goals')
      if (!existingGoals) {
        throw new Error('not found')
      }
    } catch (_) {
      const goalsCollection = new Collection({
        name: 'user_typing_goals',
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
            name: 'target_wpm',
            type: 'number',
          },
          {
            name: 'target_accuracy',
            type: 'number',
          },
          {
            name: 'daily_minutes',
            type: 'number',
          },
          {
            name: 'weekly_sessions',
            type: 'number',
          },
          {
            name: 'active',
            type: 'bool',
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
        indexes: ['CREATE INDEX idx_user_typing_goals_user ON user_typing_goals (user)'],
      })
      app.save(goalsCollection)
    }
  },
  (app) => {
    try {
      const c1 = app.findCollectionByNameOrId('external_certifications')
      if (c1) app.delete(c1)
    } catch (_) {}
    try {
      const c2 = app.findCollectionByNameOrId('user_typing_goals')
      if (c2) app.delete(c2)
    } catch (_) {}
  },
)
