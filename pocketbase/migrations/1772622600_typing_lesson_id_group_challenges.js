// Migração idempotente (FRENTES 1 e 4 da /typing-lab):
// 1) campo lesson_id (texto) em typing_sessions — vínculo da sessão com a aula da Sala de Aula;
// 2) coleção typing_group_challenges — desafios de grupo entre membros de uma turma;
// 3) coleção typing_group_challenge_participants — participação e placar do grupo.
migrate(
  (app) => {
    // 1) lesson_id em typing_sessions (texto leve, sem depender de coleção de aulas)
    try {
      const sessions = app.findCollectionByNameOrId('typing_sessions')
      let hasField = false
      try {
        sessions.fields.getByName('lesson_id')
        hasField = true
      } catch (e) {
        hasField = false
      }
      if (!hasField) {
        sessions.fields.add(new Field({ type: 'text', name: 'lesson_id' }))
        app.save(sessions)
      }
    } catch (err) {
      console.warn('[mig] typing_sessions indisponível para lesson_id:', err)
    }

    // 2) typing_group_challenges
    let challengesColId = ''
    try {
      challengesColId = app.findCollectionByNameOrId('typing_group_challenges').id
    } catch (err) {
      const classCol = app.findCollectionByNameOrId('course_classes')
      const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
      const col = new Collection({
        name: 'typing_group_challenges',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.body.created_by = @request.auth.id",
        updateRule: "@request.auth.id != '' && created_by = @request.auth.id",
        deleteRule: "@request.auth.id != '' && created_by = @request.auth.id",
        fields: [
          { name: 'title', type: 'text', required: true },
          {
            name: 'class',
            type: 'relation',
            required: true,
            collectionId: classCol.id,
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'metric',
            type: 'select',
            values: ['wpm', 'accuracy'],
            required: true,
            maxSelect: 1,
          },
          { name: 'target_value', type: 'number', required: true },
          {
            name: 'created_by',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            maxSelect: 1,
            cascadeDelete: true,
          },
          { name: 'ends_at', type: 'date', required: true },
          {
            name: 'status',
            type: 'select',
            values: ['ativo', 'encerrado'],
            required: false,
            maxSelect: 1,
          },
        ],
        indexes: [
          'CREATE INDEX idx_typing_group_challenges_class ON typing_group_challenges (class)',
        ],
      })
      app.save(col)
      challengesColId = col.id
    }

    // 3) typing_group_challenge_participants
    try {
      app.findCollectionByNameOrId('typing_group_challenge_participants')
    } catch (err) {
      const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
      const col = new Collection({
        name: 'typing_group_challenge_participants',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'challenge',
            type: 'relation',
            required: true,
            collectionId: challengesColId,
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            maxSelect: 1,
            cascadeDelete: true,
          },
          { name: 'joined_at', type: 'autodate', onCreate: true, onUpdate: false },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_typing_gcp_challenge_user ON typing_group_challenge_participants (challenge, user)',
        ],
      })
      app.save(col)
    }
  },
  (app) => {
    // down idempotente
    try {
      app.delete(app.findCollectionByNameOrId('typing_group_challenge_participants'))
    } catch (e) {
      /* ignora */
    }
    try {
      app.delete(app.findCollectionByNameOrId('typing_group_challenges'))
    } catch (e) {
      /* ignora */
    }
    try {
      const sessions = app.findCollectionByNameOrId('typing_sessions')
      try {
        sessions.fields.removeByName('lesson_id')
        app.save(sessions)
      } catch (e) {
        /* ignora */
      }
    } catch (e) {
      /* ignora */
    }
  },
)
