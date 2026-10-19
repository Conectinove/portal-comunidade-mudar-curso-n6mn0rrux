migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
    const usersId = usersCol.id

    // 1. student_journey_events
    const journeyEvents = new Collection({
      name: 'student_journey_events',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (person_id = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor' || @request.auth.role = 'vendedor')",
      viewRule:
        "@request.auth.id != '' && (person_id = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor' || @request.auth.role = 'vendedor')",
      createRule: "@request.auth.id != ''",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
      fields: [
        { name: 'event_id', type: 'text', required: true },
        {
          name: 'person_id',
          type: 'relation',
          required: true,
          collectionId: usersId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'enrollment_id', type: 'text' },
        { name: 'course_id', type: 'text' },
        { name: 'class_id', type: 'text' },
        { name: 'event_type', type: 'text', required: true },
        { name: 'occurred_at', type: 'date', required: true },
        { name: 'source', type: 'text', required: true },
        { name: 'actor_type', type: 'text' },
        { name: 'actor_id', type: 'text' },
        { name: 'channel', type: 'text' },
        { name: 'status', type: 'text' },
        { name: 'metadata', type: 'json' },
        { name: 'correlation_id', type: 'text' },
        { name: 'consent_context', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_sje_person ON student_journey_events (person_id)',
        'CREATE INDEX idx_sje_type ON student_journey_events (event_type)',
        'CREATE INDEX idx_sje_occurred ON student_journey_events (occurred_at)',
        'CREATE UNIQUE INDEX idx_sje_event_id ON student_journey_events (event_id)',
      ],
    })
    app.save(journeyEvents)

    // 2. student_goals
    const studentGoals = new Collection({
      name: 'student_goals',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')",
      viewRule:
        "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')",
      createRule: "@request.auth.id != ''",
      updateRule:
        "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')",
      deleteRule:
        "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
      fields: [
        {
          name: 'student',
          type: 'relation',
          required: true,
          collectionId: usersId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'goal_id', type: 'text' },
        { name: 'course_id', type: 'text' },
        { name: 'course_title', type: 'text' },
        { name: 'description', type: 'text', required: true },
        {
          name: 'type',
          type: 'select',
          required: true,
          values: ['aprendizagem', 'aplicacao', 'portfolio', 'carreira', 'frequencia'],
          maxSelect: 1,
        },
        { name: 'criteria', type: 'text' },
        { name: 'due_date', type: 'date' },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['planejada', 'em_andamento', 'concluida', 'atrasada', 'cancelada'],
          maxSelect: 1,
        },
        { name: 'evidence_text', type: 'text' },
        { name: 'evidence_url', type: 'text' },
        { name: 'completed_at', type: 'date' },
        { name: 'origin', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_student_goals_student ON student_goals (student)',
        'CREATE INDEX idx_student_goals_status ON student_goals (status)',
        'CREATE INDEX idx_student_goals_due ON student_goals (due_date)',
      ],
    })
    app.save(studentGoals)

    // 3. student_notification_rules
    const notifRules = new Collection({
      name: 'student_notification_rules',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
      fields: [
        { name: 'rule_key', type: 'text', required: true },
        { name: 'trigger_name', type: 'text', required: true },
        { name: 'when_label', type: 'text', required: true },
        { name: 'delay_hours', type: 'number' },
        { name: 'target_audience', type: 'text', required: true },
        { name: 'channel', type: 'text', required: true },
        { name: 'priority', type: 'select', values: ['P1', 'P2', 'P3', 'P4'], maxSelect: 1 },
        { name: 'template_text', type: 'text', required: true },
        { name: 'suggested_action', type: 'text' },
        { name: 'deep_link', type: 'text' },
        { name: 'repeat_limit', type: 'number' },
        { name: 'is_active', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_rule_key ON student_notification_rules (rule_key)',
        'CREATE INDEX idx_rule_trigger ON student_notification_rules (trigger_name)',
      ],
    })
    app.save(notifRules)

    // 4. student_notifications_outbox
    const notifOutbox = new Collection({
      name: 'student_notifications_outbox',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')",
      viewRule:
        "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')",
      createRule: "@request.auth.id != ''",
      updateRule:
        "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
      fields: [
        {
          name: 'student',
          type: 'relation',
          required: true,
          collectionId: usersId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'rule_key', type: 'text' },
        { name: 'title', type: 'text' },
        { name: 'message', type: 'text', required: true },
        { name: 'channel', type: 'text', required: true },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['queued', 'sent', 'delivered', 'failed', 'cancelled'],
          maxSelect: 1,
        },
        { name: 'priority', type: 'text' },
        { name: 'deep_link', type: 'text' },
        { name: 'attempts', type: 'number' },
        { name: 'scheduled_at', type: 'date' },
        { name: 'sent_at', type: 'date' },
        { name: 'cancelled_reason', type: 'text' },
        { name: 'correlation_id', type: 'text' },
        { name: 'metadata', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_sno_student ON student_notifications_outbox (student)',
        'CREATE INDEX idx_sno_status ON student_notifications_outbox (status)',
        'CREATE INDEX idx_sno_created ON student_notifications_outbox (created)',
      ],
    })
    app.save(notifOutbox)

    // 5. staff_tasks
    const staffTasks = new Collection({
      name: 'staff_tasks',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor' || @request.auth.role = 'vendedor')",
      viewRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor' || @request.auth.role = 'vendedor')",
      createRule: "@request.auth.id != ''",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor' || @request.auth.role = 'vendedor')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
      fields: [
        {
          name: 'student',
          type: 'relation',
          collectionId: usersId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'assigned_to', type: 'relation', collectionId: usersId, maxSelect: 1 },
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'text' },
        {
          name: 'priority',
          type: 'select',
          required: true,
          values: ['P1', 'P2', 'P3', 'P4'],
          maxSelect: 1,
        },
        { name: 'queue_name', type: 'text' },
        { name: 'trigger_reason', type: 'text' },
        { name: 'sla_hours', type: 'number' },
        { name: 'due_date', type: 'date' },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['aberta', 'em_andamento', 'resolvida', 'cancelada'],
          maxSelect: 1,
        },
        { name: 'channel_contacted', type: 'text' },
        { name: 'attempts_count', type: 'number' },
        { name: 'outcome_notes', type: 'text' },
        { name: 'resolved_at', type: 'date' },
        { name: 'resolved_by', type: 'relation', collectionId: usersId, maxSelect: 1 },
        { name: 'metadata', type: 'json' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_staff_tasks_student ON staff_tasks (student)',
        'CREATE INDEX idx_staff_tasks_status ON staff_tasks (status)',
        'CREATE INDEX idx_staff_tasks_priority ON staff_tasks (priority)',
      ],
    })
    app.save(staffTasks)
  },
  (app) => {
    const names = [
      'staff_tasks',
      'student_notifications_outbox',
      'student_notification_rules',
      'student_goals',
      'student_journey_events',
    ]
    for (const n of names) {
      try {
        const col = app.findCollectionByNameOrId(n)
        if (col) app.delete(col)
      } catch (_) {}
    }
  },
)
