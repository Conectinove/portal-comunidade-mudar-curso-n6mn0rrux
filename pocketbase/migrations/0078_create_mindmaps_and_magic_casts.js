migrate(
  (app) => {
    // 1. Coleção course_mindmaps para armazenar mapas mentais estruturados gerados/salvos
    if (!app.hasTable('course_mindmaps')) {
      const mindmaps = new Collection({
        name: 'course_mindmaps',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != ""',
        deleteRule: '@request.auth.id != ""',
        fields: [
          { name: 'course_slug', type: 'text', required: true },
          { name: 'course_title', type: 'text' },
          { name: 'module_id', type: 'text' },
          { name: 'title', type: 'text', required: true },
          { name: 'central_node', type: 'json' },
          { name: 'nodes', type: 'json' },
          { name: 'metadata', type: 'json' },
          {
            name: 'created_by',
            type: 'relation',
            required: false,
            collectionId: '_pb_users_auth_',
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_course_mindmaps_course ON course_mindmaps (course_slug)',
          'CREATE INDEX idx_course_mindmaps_module ON course_mindmaps (module_id)',
        ],
      })
      app.save(mindmaps)
    }

    // 2. Coleção magic_casts para armazenar scripts e metadados de áudio do podcast educativo
    if (!app.hasTable('magic_casts')) {
      const magicCasts = new Collection({
        name: 'magic_casts',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != ""',
        deleteRule: '@request.auth.id != ""',
        fields: [
          { name: 'course_slug', type: 'text', required: true },
          { name: 'course_title', type: 'text' },
          { name: 'module_id', type: 'text' },
          { name: 'title', type: 'text', required: true },
          { name: 'hosts', type: 'json' },
          { name: 'dialogue', type: 'json' },
          { name: 'audio_url', type: 'url' },
          { name: 'duration_seconds', type: 'number' },
          { name: 'audio_status', type: 'text' },
          {
            name: 'created_by',
            type: 'relation',
            required: false,
            collectionId: '_pb_users_auth_',
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_magic_casts_course ON magic_casts (course_slug)',
          'CREATE INDEX idx_magic_casts_module ON magic_casts (module_id)',
        ],
      })
      app.save(magicCasts)
    }
  },
  (app) => {
    try {
      const mindmaps = app.findCollectionByNameOrId('course_mindmaps')
      if (mindmaps) app.delete(mindmaps)
    } catch (_) {}
    try {
      const magicCasts = app.findCollectionByNameOrId('magic_casts')
      if (magicCasts) app.delete(magicCasts)
    } catch (_) {}
  },
)
