migrate(
  (app) => {
    // 1. Coleção poll_votes para registrar votos únicos dos alunos em enquetes
    if (!app.hasTable('poll_votes')) {
      const pollVotes = new Collection({
        name: 'poll_votes',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != "" && user = @request.auth.id',
        deleteRule: '@request.auth.id != "" && user = @request.auth.id',
        fields: [
          { name: 'poll_id', type: 'text', required: true },
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'option_id', type: 'text', required: true },
          { name: 'option_text', type: 'text' },
          { name: 'course_slug', type: 'text' },
          { name: 'module_id', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_poll_votes_unique ON poll_votes (poll_id, user)',
          'CREATE INDEX idx_poll_votes_poll_id ON poll_votes (poll_id)',
          'CREATE INDEX idx_poll_votes_user ON poll_votes (user)',
        ],
      })
      app.save(pollVotes)
    }

    // 2. Coleção lesson_submissions para entregas/tarefas dos alunos
    if (!app.hasTable('lesson_submissions')) {
      const submissions = new Collection({
        name: 'lesson_submissions',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != "" && user = @request.auth.id',
        deleteRule: '@request.auth.id != "" && user = @request.auth.id',
        fields: [
          { name: 'assignment_id', type: 'text', required: true },
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'course_slug', type: 'text' },
          { name: 'module_id', type: 'text' },
          { name: 'lesson_id', type: 'text' },
          { name: 'submission_text', type: 'text', required: true },
          { name: 'attachment_url', type: 'url' },
          {
            name: 'status',
            type: 'select',
            required: false,
            values: ['enviado', 'avaliado', 'pendente_ajuste'],
            maxSelect: 1,
          },
          { name: 'feedback', type: 'text' },
          { name: 'score', type: 'number' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_submissions_assignment_user ON lesson_submissions (assignment_id, user)',
          'CREATE INDEX idx_submissions_assignment ON lesson_submissions (assignment_id)',
          'CREATE INDEX idx_submissions_user ON lesson_submissions (user)',
        ],
      })
      app.save(submissions)
    }
  },
  (app) => {
    try {
      const pollVotes = app.findCollectionByNameOrId('poll_votes')
      if (pollVotes) app.delete(pollVotes)
    } catch (_) {}
    try {
      const submissions = app.findCollectionByNameOrId('lesson_submissions')
      if (submissions) app.delete(submissions)
    } catch (_) {}
  },
)
