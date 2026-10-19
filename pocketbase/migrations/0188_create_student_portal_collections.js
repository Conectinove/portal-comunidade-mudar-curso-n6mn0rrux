migrate(
  (app) => {
    const usersCollection = app.findCollectionByNameOrId('_pb_users_auth_')
    const usersId = usersCollection.id

    // 1. student_onboarding_progress
    try {
      const colOnboarding = new Collection({
        name: 'student_onboarding_progress',
        type: 'base',
        listRule: "@request.auth.id != '' && user = @request.auth.id",
        viewRule: "@request.auth.id != '' && user = @request.auth.id",
        createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'guided_tour_done', type: 'bool' },
          { name: 'watched_tutorials', type: 'json' }, // array of tutorial ids watched
          { name: 'completed_missions', type: 'json' }, // array of mission ids completed
          { name: 'claimed_xp_missions', type: 'json' }, // array of mission ids whose XP has been credited
          { name: 'total_xp_earned', type: 'number' },
          { name: 'skipped', type: 'bool' },
          { name: 'completed', type: 'bool' },
          { name: 'completed_at', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_student_onboarding_user ON student_onboarding_progress (user)',
        ],
      })
      app.save(colOnboarding)
    } catch (err) {
      console.log('student_onboarding_progress create note:', err)
    }

    // 2. student_shortcuts
    try {
      const colShortcuts = new Collection({
        name: 'student_shortcuts',
        type: 'base',
        listRule: "@request.auth.id != '' && user = @request.auth.id",
        viewRule: "@request.auth.id != '' && user = @request.auth.id",
        createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'shortcuts', type: 'json' }, // array of { id, title, path, icon, enabled, order }
          { name: 'widget_visibility', type: 'json' }, // { trilhas: bool, proximas_aulas: bool, certificados: bool, assinatura: bool, lembretes: bool }
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_student_shortcuts_user ON student_shortcuts (user)'],
      })
      app.save(colShortcuts)
    } catch (err) {
      console.log('student_shortcuts create note:', err)
    }

    // 3. student_lesson_reminders
    try {
      const colReminders = new Collection({
        name: 'student_lesson_reminders',
        type: 'base',
        listRule: "@request.auth.id != '' && user = @request.auth.id",
        viewRule: "@request.auth.id != '' && user = @request.auth.id",
        createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'title', type: 'text', required: true },
          { name: 'scheduled_datetime', type: 'text', required: true },
          {
            name: 'channel',
            type: 'select',
            values: ['push', 'email', 'push_email'],
            maxSelect: 1,
          },
          { name: 'confirmed', type: 'bool' },
          { name: 'notes', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_student_reminders_user ON student_lesson_reminders (user)'],
      })
      app.save(colReminders)
    } catch (err) {
      console.log('student_lesson_reminders create note:', err)
    }

    // 4. tutorial_projects
    try {
      const colTutorialProjects = new Collection({
        name: 'tutorial_projects',
        type: 'base',
        listRule: "@request.auth.id != '' && user = @request.auth.id",
        viewRule: "@request.auth.id != '' && user = @request.auth.id",
        createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'title', type: 'text', required: true },
          { name: 'scenes_count', type: 'number' },
          { name: 'duration_seconds', type: 'number' },
          {
            name: 'status',
            type: 'select',
            values: ['pronto', 'em_edicao', 'planejado'],
            maxSelect: 1,
          },
          { name: 'scenes_data', type: 'json' },
          { name: 'video_url', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_tutorial_projects_user ON tutorial_projects (user)'],
      })
      app.save(colTutorialProjects)
    } catch (err) {
      console.log('tutorial_projects create note:', err)
    }

    // 5. student_playbooks
    try {
      const colPlaybook = new Collection({
        name: 'student_playbooks',
        type: 'base',
        listRule: "@request.auth.id != '' && (user = @request.auth.id || is_public = true)",
        viewRule: "@request.auth.id != '' && (user = @request.auth.id || is_public = true)",
        createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersId,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'title', type: 'text' },
          { name: 'current_step', type: 'select', values: ['1', '2', '3', '4', '5'], maxSelect: 1 },
          { name: 'dados_iniciais', type: 'json' },
          { name: 'anotacoes_modulos', type: 'json' }, // array of module notes
          { name: 'habilidades_ferramentas', type: 'json' }, // array or object
          { name: 'plano_acao_60_dias', type: 'json' }, // array of actions
          { name: 'micro_habitos', type: 'json' }, // array of habits
          { name: 'reflexao_final', type: 'text' },
          { name: 'nota_importa', type: 'text' },
          { name: 'custom_sections', type: 'json' }, // advanced editing: extra custom sections or reordering
          { name: 'is_public', type: 'bool' },
          { name: 'share_token', type: 'text' },
          { name: 'last_autosaved_at', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_student_playbook_user ON student_playbooks (user)'],
      })
      app.save(colPlaybook)
    } catch (err) {
      console.log('student_playbooks create note:', err)
    }
  },
  (app) => {
    const drops = [
      'student_playbooks',
      'tutorial_projects',
      'student_lesson_reminders',
      'student_shortcuts',
      'student_onboarding_progress',
    ]
    for (const name of drops) {
      try {
        const col = app.findCollectionByNameOrId(name)
        if (col) app.delete(col)
      } catch (_) {}
    }
  },
)
