migrate(
  (app) => {
    const courses = app.findCollectionByNameOrId('courses')
    const users = app.findCollectionByNameOrId('users')

    // 1. learning_paths
    let learningPaths
    try {
      learningPaths = app.findCollectionByNameOrId('learning_paths')
    } catch (_) {
      learningPaths = new Collection({
        name: 'learning_paths',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.role = 'admin_master' || @request.auth.role = 'professor'",
        updateRule: "@request.auth.role = 'admin_master' || @request.auth.role = 'professor'",
        deleteRule: "@request.auth.role = 'admin_master'",
        fields: [
          {
            name: 'course',
            type: 'relation',
            required: true,
            collectionId: courses.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'method', type: 'text', required: true },
          { name: 'version', type: 'text' },
          { name: 'config', type: 'json' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_learning_paths_course ON learning_paths (course)'],
      })
      app.save(learningPaths)
    }

    // 2. learning_stages
    let learningStages
    try {
      learningStages = app.findCollectionByNameOrId('learning_stages')
    } catch (_) {
      learningStages = new Collection({
        name: 'learning_stages',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.role = 'admin_master' || @request.auth.role = 'professor'",
        updateRule: "@request.auth.role = 'admin_master' || @request.auth.role = 'professor'",
        deleteRule: "@request.auth.role = 'admin_master'",
        fields: [
          {
            name: 'learning_path',
            type: 'relation',
            required: true,
            collectionId: learningPaths.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'code', type: 'text', required: true },
          { name: 'title', type: 'text', required: true },
          { name: 'objective', type: 'text' },
          { name: 'order', type: 'number', onlyInt: true },
          { name: 'status', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_learning_stages_path ON learning_stages (learning_path)',
          'CREATE INDEX idx_learning_stages_code ON learning_stages (code)',
        ],
      })
      app.save(learningStages)
    }

    // 3. activities
    let activities
    try {
      activities = app.findCollectionByNameOrId('activities')
    } catch (_) {
      activities = new Collection({
        name: 'activities',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (status = 'published' || @request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
        viewRule:
          "@request.auth.id != '' && (status = 'published' || @request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
        createRule: "@request.auth.role = 'admin_master' || @request.auth.role = 'professor'",
        updateRule: "@request.auth.role = 'admin_master' || @request.auth.role = 'professor'",
        deleteRule: "@request.auth.role = 'admin_master'",
        fields: [
          {
            name: 'course',
            type: 'relation',
            required: true,
            collectionId: courses.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'stage',
            type: 'relation',
            required: false,
            collectionId: learningStages.id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'stage_code', type: 'text' },
          { name: 'external_activity_key', type: 'text' },
          {
            name: 'type',
            type: 'select',
            values: ['teorica', 'pratica', 'portfolio'],
            required: true,
          },
          { name: 'title', type: 'text', required: true },
          { name: 'instructions', type: 'text' },
          { name: 'evidencia_esperada', type: 'text' },
          { name: 'rubrica', type: 'text' },
          { name: 'quiz_questions', type: 'json' },
          { name: 'attempts', type: 'number', onlyInt: true },
          { name: 'weight_percent', type: 'number' },
          { name: 'min_score_percent', type: 'number' },
          { name: 'mandatory', type: 'bool' },
          { name: 'assessment_method', type: 'text' },
          { name: 'allow_resubmit', type: 'bool' },
          {
            name: 'status',
            type: 'select',
            values: ['draft', 'review', 'published', 'archived'],
            required: true,
          },
          { name: 'lesson_link', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_activities_course ON activities (course)',
          'CREATE INDEX idx_activities_stage ON activities (stage)',
          'CREATE INDEX idx_activities_type ON activities (type)',
          'CREATE INDEX idx_activities_status ON activities (status)',
          'CREATE UNIQUE INDEX idx_activities_course_ext ON activities (course, external_activity_key)',
        ],
      })
      app.save(activities)
    }

    // 4. activity_submissions
    let submissions
    try {
      submissions = app.findCollectionByNameOrId('activity_submissions')
    } catch (_) {
      submissions = new Collection({
        name: 'activity_submissions',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
        viewRule:
          "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
        createRule: "@request.auth.id != '' && student = @request.auth.id",
        updateRule:
          "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
        deleteRule: "@request.auth.role = 'admin_master'",
        fields: [
          {
            name: 'activity',
            type: 'relation',
            required: true,
            collectionId: activities.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'course',
            type: 'relation',
            required: true,
            collectionId: courses.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'student',
            type: 'relation',
            required: true,
            collectionId: users.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'enrollment_id', type: 'text' },
          { name: 'attempt', type: 'number', onlyInt: true },
          { name: 'content', type: 'text' },
          { name: 'external_url', type: 'text' },
          {
            name: 'attachment',
            type: 'file',
            maxSelect: 5,
            maxSize: 52428800,
          },
          { name: 'answers_payload', type: 'json' },
          { name: 'score', type: 'number' },
          { name: 'feedback', type: 'text' },
          {
            name: 'reviewer',
            type: 'relation',
            required: false,
            collectionId: users.id,
            maxSelect: 1,
          },
          {
            name: 'status',
            type: 'select',
            values: ['draft', 'submitted', 'returned', 'approved'],
            required: true,
          },
          { name: 'submitted_at', type: 'date' },
          { name: 'reviewed_at', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_act_sub_activity ON activity_submissions (activity)',
          'CREATE INDEX idx_act_sub_student ON activity_submissions (student)',
          'CREATE INDEX idx_act_sub_course ON activity_submissions (course)',
          'CREATE INDEX idx_act_sub_status ON activity_submissions (status)',
        ],
      })
      app.save(submissions)
    }

    // 5. activity_events (auditoria)
    let events
    try {
      events = app.findCollectionByNameOrId('activity_events')
    } catch (_) {
      events = new Collection({
        name: 'activity_events',
        type: 'base',
        listRule: "@request.auth.role = 'admin_master' || @request.auth.role = 'professor'",
        viewRule: "@request.auth.role = 'admin_master' || @request.auth.role = 'professor'",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.role = 'admin_master'",
        deleteRule: "@request.auth.role = 'admin_master'",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: false,
            collectionId: users.id,
            maxSelect: 1,
          },
          { name: 'action', type: 'text', required: true },
          { name: 'entity_type', type: 'text', required: true },
          { name: 'entity_id', type: 'text', required: true },
          { name: 'metadata', type: 'json' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        ],
        indexes: [
          'CREATE INDEX idx_act_events_entity ON activity_events (entity_type, entity_id)',
          'CREATE INDEX idx_act_events_user ON activity_events (user)',
          'CREATE INDEX idx_act_events_action ON activity_events (action)',
        ],
      })
      app.save(events)
    }
  },
  (app) => {
    // down migration
    try {
      const c = app.findCollectionByNameOrId('activity_events')
      if (c) app.delete(c)
    } catch (_) {}
    try {
      const c = app.findCollectionByNameOrId('activity_submissions')
      if (c) app.delete(c)
    } catch (_) {}
    try {
      const c = app.findCollectionByNameOrId('activities')
      if (c) app.delete(c)
    } catch (_) {}
    try {
      const c = app.findCollectionByNameOrId('learning_stages')
      if (c) app.delete(c)
    } catch (_) {}
    try {
      const c = app.findCollectionByNameOrId('learning_paths')
      if (c) app.delete(c)
    } catch (_) {}
  },
)
