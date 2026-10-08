migrate(
  (app) => {
    // 1. Coleção magic_videos para armazenar roteiros, metadados de avatar e slides narrados do MagicVideo
    if (!app.hasTable('magic_videos')) {
      const magicVideos = new Collection({
        name: 'magic_videos',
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
          { name: 'mode', type: 'text' }, // 'module' | 'manual'
          { name: 'script', type: 'text' }, // Roteiro completo
          { name: 'avatar', type: 'json' }, // { id, name, gender, voice, title, avatar_url }
          { name: 'style', type: 'text' }, // 'professional' | 'energetic' | 'conversational' | 'academic'
          { name: 'duration_seconds', type: 'number' },
          { name: 'slides', type: 'json' }, // Array<{ title, content, speakerNotes, bgUrl }>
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
          'CREATE INDEX idx_magic_videos_course ON magic_videos (course_slug)',
          'CREATE INDEX idx_magic_videos_module ON magic_videos (module_id)',
        ],
      })
      app.save(magicVideos)
    }

    // 2. Coleção course_carousels para permitir armazenamento dedicado de carrosséis ricos (além do JSON do bloco)
    if (!app.hasTable('course_carousels')) {
      const courseCarousels = new Collection({
        name: 'course_carousels',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != ""',
        deleteRule: '@request.auth.id != ""',
        fields: [
          { name: 'course_slug', type: 'text', required: true },
          { name: 'module_id', type: 'text' },
          { name: 'title', type: 'text' },
          { name: 'carousel_style', type: 'text' }, // 'full_overlay' | 'centered_bottom'
          { name: 'slides', type: 'json' }, // Array<{ id, imageUrl, caption, text, imageMode }>
          {
            name: 'slide_images',
            type: 'file',
            maxSelect: 20,
            maxSize: 10485760,
            mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
          },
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
          'CREATE INDEX idx_course_carousels_course ON course_carousels (course_slug)',
          'CREATE INDEX idx_course_carousels_module ON course_carousels (module_id)',
        ],
      })
      app.save(courseCarousels)
    }
  },
  (app) => {
    try {
      const magicVideos = app.findCollectionByNameOrId('magic_videos')
      if (magicVideos) app.delete(magicVideos)
    } catch (_) {}
    try {
      const courseCarousels = app.findCollectionByNameOrId('course_carousels')
      if (courseCarousels) app.delete(courseCarousels)
    } catch (_) {}
  },
)
