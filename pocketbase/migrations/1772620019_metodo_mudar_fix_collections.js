migrate(
  (app) => {
    // Diagnosticar
    let coursesCol
    try {
      coursesCol = app.findCollectionByNameOrId('courses')
    } catch (e) {
      console.warn('Erro ao buscar courses:', e)
      return
    }

    // 1. learning_paths
    let learningPaths
    try {
      learningPaths = app.findCollectionByNameOrId('learning_paths')
    } catch (_) {
      learningPaths = null
    }

    if (!learningPaths) {
      try {
        const col = new Collection({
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
              collectionId: coursesCol.id,
              cascadeDelete: true,
              maxSelect: 1,
            },
            { name: 'method', type: 'text', required: true },
            { name: 'version', type: 'text', required: false },
            { name: 'config', type: 'json', required: false },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
          indexes: ['CREATE INDEX idx_learning_paths_course ON learning_paths (course)'],
        })
        app.save(col)
        learningPaths = app.findCollectionByNameOrId('learning_paths')
      } catch (err) {
        console.warn('Falha ao criar learning_paths:', err)
      }
    }

    // 2. learning_stages
    let learningStages
    try {
      learningStages = app.findCollectionByNameOrId('learning_stages')
    } catch (_) {
      learningStages = null
    }

    if (!learningStages && learningPaths) {
      try {
        const col = new Collection({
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
            { name: 'objective', type: 'text', required: false },
            { name: 'order', type: 'number', required: false },
            { name: 'status', type: 'text', required: false },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
          indexes: [
            'CREATE INDEX idx_learning_stages_path ON learning_stages (learning_path)',
            'CREATE INDEX idx_learning_stages_code ON learning_stages (code)',
          ],
        })
        app.save(col)
        learningStages = app.findCollectionByNameOrId('learning_stages')
      } catch (err) {
        console.warn('Falha ao criar learning_stages:', err)
      }
    }

    // 3. activities
    let activities
    try {
      activities = app.findCollectionByNameOrId('activities')
    } catch (_) {
      activities = null
    }

    if (!activities) {
      try {
        const stageRelation = learningStages
          ? [
              {
                name: 'stage',
                type: 'relation',
                required: false,
                collectionId: learningStages.id,
                cascadeDelete: false,
                maxSelect: 1,
              },
            ]
          : []

        const col = new Collection({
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
              collectionId: coursesCol.id,
              cascadeDelete: true,
              maxSelect: 1,
            },
            ...stageRelation,
            { name: 'stage_code', type: 'text', required: false },
            { name: 'external_activity_key', type: 'text', required: false },
            {
              name: 'type',
              type: 'select',
              values: ['teorica', 'pratica', 'portfolio'],
              required: true,
            },
            { name: 'title', type: 'text', required: true },
            { name: 'instructions', type: 'text', required: false },
            { name: 'evidencia_esperada', type: 'text', required: false },
            { name: 'rubrica', type: 'text', required: false },
            { name: 'quiz_questions', type: 'json', required: false },
            { name: 'attempts', type: 'number', required: false },
            { name: 'weight_percent', type: 'number', required: false },
            { name: 'min_score_percent', type: 'number', required: false },
            { name: 'mandatory', type: 'bool', required: false },
            { name: 'assessment_method', type: 'text', required: false },
            { name: 'allow_resubmit', type: 'bool', required: false },
            {
              name: 'status',
              type: 'select',
              values: ['draft', 'review', 'published', 'archived'],
              required: true,
            },
            { name: 'lesson_link', type: 'text', required: false },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
          indexes: [
            'CREATE INDEX idx_activities_course ON activities (course)',
            'CREATE INDEX idx_activities_type ON activities (type)',
            'CREATE INDEX idx_activities_status ON activities (status)',
            'CREATE UNIQUE INDEX idx_activities_course_ext ON activities (course, external_activity_key)',
          ],
        })
        app.save(col)
        activities = app.findCollectionByNameOrId('activities')
      } catch (err) {
        console.warn('Falha ao criar activities:', err)
      }
    }

    // 4. activity_submissions
    let submissions
    try {
      submissions = app.findCollectionByNameOrId('activity_submissions')
    } catch (_) {
      submissions = null
    }

    if (!submissions && activities) {
      try {
        const col = new Collection({
          name: 'activity_submissions',
          type: 'base',
          listRule:
            "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
          viewRule:
            "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
          createRule: "@request.auth.id != ''",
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
              collectionId: coursesCol.id,
              cascadeDelete: true,
              maxSelect: 1,
            },
            {
              name: 'student',
              type: 'relation',
              required: true,
              collectionId: '_pb_users_auth_',
              cascadeDelete: true,
              maxSelect: 1,
            },
            { name: 'enrollment_id', type: 'text', required: false },
            { name: 'attempt', type: 'number', required: false },
            { name: 'content', type: 'text', required: false },
            { name: 'external_url', type: 'text', required: false },
            {
              name: 'attachment',
              type: 'file',
              maxSelect: 5,
              maxSize: 52428800,
            },
            { name: 'answers_payload', type: 'json', required: false },
            { name: 'score', type: 'number', required: false },
            { name: 'feedback', type: 'text', required: false },
            {
              name: 'reviewer',
              type: 'relation',
              required: false,
              collectionId: '_pb_users_auth_',
              maxSelect: 1,
            },
            {
              name: 'status',
              type: 'select',
              values: ['draft', 'submitted', 'returned', 'approved'],
              required: true,
            },
            { name: 'submitted_at', type: 'date', required: false },
            { name: 'reviewed_at', type: 'date', required: false },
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
        app.save(col)
      } catch (err) {
        console.warn('Falha ao criar activity_submissions:', err)
      }
    }

    // 5. activity_events (auditoria)
    let events
    try {
      events = app.findCollectionByNameOrId('activity_events')
    } catch (_) {
      events = null
    }

    if (!events) {
      try {
        const col = new Collection({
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
              collectionId: '_pb_users_auth_',
              maxSelect: 1,
            },
            { name: 'action', type: 'text', required: true },
            { name: 'entity_type', type: 'text', required: true },
            { name: 'entity_id', type: 'text', required: true },
            { name: 'metadata', type: 'json', required: false },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          ],
          indexes: [
            'CREATE INDEX idx_act_events_entity ON activity_events (entity_type, entity_id)',
            'CREATE INDEX idx_act_events_user ON activity_events (user)',
            'CREATE INDEX idx_act_events_action ON activity_events (action)',
          ],
        })
        app.save(col)
      } catch (err) {
        console.warn('Falha ao criar activity_events:', err)
      }
    }
  },
  (app) => {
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
