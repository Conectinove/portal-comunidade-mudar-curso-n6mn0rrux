migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')

    const communityEvents = new Collection({
      name: 'community_events',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      updateRule: "@request.auth.id != ''",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor' || created_by = @request.auth.id)",
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'event_date', type: 'date' },
        { name: 'location', type: 'text' },
        { name: 'cover_url', type: 'url' },
        {
          name: 'created_by',
          type: 'relation',
          collectionId: usersCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'attendee_ids', type: 'json' },
        { name: 'max_attendees', type: 'number' },
        {
          name: 'status',
          type: 'select',
          values: ['upcoming', 'ongoing', 'done', 'cancelled'],
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_community_events_date ON community_events (event_date)',
        'CREATE INDEX idx_community_events_status ON community_events (status)',
        'CREATE INDEX idx_community_events_creator ON community_events (created_by)',
      ],
    })
    app.save(communityEvents)

    const studyGroups = new Collection({
      name: 'study_groups',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor' || created_by = @request.auth.id)",
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'topic', type: 'text' },
        { name: 'cover_url', type: 'url' },
        {
          name: 'created_by',
          type: 'relation',
          collectionId: usersCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'member_ids', type: 'json' },
        { name: 'is_public', type: 'bool' },
        { name: 'max_members', type: 'number' },
        {
          name: 'status',
          type: 'select',
          values: ['active', 'archived'],
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_study_groups_topic ON study_groups (topic)',
        'CREATE INDEX idx_study_groups_status ON study_groups (status)',
        'CREATE INDEX idx_study_groups_creator ON study_groups (created_by)',
      ],
    })
    app.save(studyGroups)
  },
  (app) => {
    try {
      const ce = app.findCollectionByNameOrId('community_events')
      if (ce) app.delete(ce)
    } catch (_) {}
    try {
      const sg = app.findCollectionByNameOrId('study_groups')
      if (sg) app.delete(sg)
    } catch (_) {}
  },
)
