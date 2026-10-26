/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    try {
      const existing = app.findCollectionByNameOrId('engagement_events')
      if (existing) return
    } catch (_) {}

    const usersCol = app.findCollectionByNameOrId('users')

    const col = new Collection({
      name: 'engagement_events',
      type: 'base',
      listRule:
        '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master" || @request.auth.role = "professor")',
      viewRule:
        '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master" || @request.auth.role = "professor")',
      createRule: '@request.auth.id != ""',
      updateRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      deleteRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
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
          name: 'event_type',
          type: 'select',
          required: true,
          values: [
            'login',
            'lesson_completed',
            'lesson_started',
            'post_created',
            'comment_created',
            'like_created',
            'share_created',
            'quiz_completed',
            'certificate_issued',
            'group_joined',
            'event_participated',
            'streak_day',
          ],
        },
        { name: 'entity_id', type: 'text', required: false },
        { name: 'entity_name', type: 'text', required: false },
        { name: 'metadata', type: 'json', required: false },
        { name: 'session_ip', type: 'text', required: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_engagement_events_user ON engagement_events (user)',
        'CREATE INDEX idx_engagement_events_type ON engagement_events (event_type)',
        'CREATE INDEX idx_engagement_events_created ON engagement_events (created)',
      ],
    })

    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('engagement_events')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
