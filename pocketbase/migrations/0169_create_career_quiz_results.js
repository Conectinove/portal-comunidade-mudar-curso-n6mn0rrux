// pocketbase/migrations/0169_create_career_quiz_results.js
migrate(
  (app) => {
    // 1. Atualizar achievements para permitir que usuários autenticados criem suas próprias conquistas
    try {
      const achievements = app.findCollectionByNameOrId('achievements')
      achievements.createRule = "@request.auth.id != '' && user = @request.auth.id"
      app.save(achievements)
    } catch (err) {
      console.warn('Erro ao atualizar createRule de achievements:', err)
    }

    // 2. Criar coleção career_quiz_results
    if (!app.hasTable('career_quiz_results')) {
      const usersCol = app.findCollectionByNameOrId('users')

      const collection = new Collection({
        name: 'career_quiz_results',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
        viewRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
        createRule: "@request.auth.id != '' && user = @request.auth.id",
        updateRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
        deleteRule:
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'dominant_area',
            type: 'text',
            required: true,
            max: 100,
          },
          {
            name: 'dominant_area_emoji',
            type: 'text',
            required: false,
            max: 20,
          },
          {
            name: 'area_scores',
            type: 'json',
            required: true,
          },
          {
            name: 'answers',
            type: 'json',
            required: true,
          },
          {
            name: 'top_areas',
            type: 'json',
            required: false,
          },
          {
            name: 'suggested_career_slugs',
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
          'CREATE INDEX idx_career_quiz_user ON career_quiz_results (user)',
          'CREATE INDEX idx_career_quiz_dominant ON career_quiz_results (dominant_area)',
          'CREATE INDEX idx_career_quiz_created ON career_quiz_results (created DESC)',
        ],
      })

      app.save(collection)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('career_quiz_results')
      app.delete(col)
    } catch (_) {}
  },
)
