// pocketbase/migrations/0088_expand_posts_editor_and_publishing.js
migrate(
  (app) => {
    const posts = app.findCollectionByNameOrId('posts')

    const fieldsToAdd = [
      { name: 'title', type: 'text' },
      { name: 'subtitle', type: 'text' },
      { name: 'slug', type: 'text' },
      { name: 'layout', type: 'text' }, // 'editorial' | 'magazine' | 'minimal' | 'hero'
      { name: 'summary', type: 'text' },
      { name: 'cover_image', type: 'text' },
      { name: 'blocks', type: 'json' },
      { name: 'embeds', type: 'json' },
      { name: 'seo_title', type: 'text' },
      { name: 'seo_description', type: 'text' },
      { name: 'og_title', type: 'text' },
      { name: 'og_description', type: 'text' },
      { name: 'og_image', type: 'text' },
      { name: 'twitter_title', type: 'text' },
      { name: 'twitter_description', type: 'text' },
      { name: 'twitter_image', type: 'text' },
      { name: 'lead_capture_enabled', type: 'bool' },
      { name: 'lead_capture_title', type: 'text' },
      { name: 'lead_capture_cta', type: 'text' },
      { name: 'lead_capture_tag', type: 'text' },
      { name: 'lead_capture_config', type: 'json' },
      { name: 'visibility', type: 'text' }, // 'public' | 'members' | 'premium'
      { name: 'pin_to_top', type: 'bool' },
      { name: 'allow_comments', type: 'bool' },
      { name: 'auto_broadcast_on_publish', type: 'bool' },
      { name: 'broadcast_status', type: 'json' }, // { email_sent, email_at, push_sent, push_at, whatsapp_ready }
      { name: 'advanced_settings', type: 'json' },
      { name: 'published_at', type: 'date' },
    ]

    for (const f of fieldsToAdd) {
      if (!posts.fields.getByName(f.name)) {
        if (f.type === 'text') posts.fields.add(new TextField({ name: f.name }))
        else if (f.type === 'bool') posts.fields.add(new BoolField({ name: f.name }))
        else if (f.type === 'json') posts.fields.add(new JSONField({ name: f.name }))
        else if (f.type === 'date') posts.fields.add(new DateField({ name: f.name }))
      }
    }

    // Preencher slug para posts existentes que não tenham slug
    app.save(posts)

    try {
      const existing = app.findRecordsByFilter('posts', 'id != ""', 'created', 100, 0)
      for (const p of existing) {
        let changed = false
        if (!p.getString('slug')) {
          const snippet = (p.getString('content') || 'post')
            .slice(0, 40)
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '')
          p.set('slug', (snippet || 'post') + '-' + p.id.slice(0, 6))
          changed = true
        }
        if (!p.getString('layout')) {
          p.set('layout', 'editorial')
          changed = true
        }
        if (!p.getString('visibility')) {
          p.set('visibility', 'public')
          changed = true
        }
        if (changed) {
          app.save(p)
        }
      }
    } catch (err) {
      console.log('Aviso ao inicializar slugs de posts legados:', err)
    }

    try {
      posts.addIndex('idx_posts_slug', false, 'slug', '')
      app.save(posts)
    } catch (_) {}
  },
  (app) => {
    const posts = app.findCollectionByNameOrId('posts')
    const fieldNames = [
      'title',
      'subtitle',
      'slug',
      'layout',
      'summary',
      'cover_image',
      'blocks',
      'embeds',
      'seo_title',
      'seo_description',
      'og_title',
      'og_description',
      'og_image',
      'twitter_title',
      'twitter_description',
      'twitter_image',
      'lead_capture_enabled',
      'lead_capture_title',
      'lead_capture_cta',
      'lead_capture_tag',
      'lead_capture_config',
      'visibility',
      'pin_to_top',
      'allow_comments',
      'auto_broadcast_on_publish',
      'broadcast_status',
      'advanced_settings',
      'published_at',
    ]
    for (const n of fieldNames) {
      if (posts.fields.getByName(n)) {
        posts.fields.removeByName(n)
      }
    }
    app.save(posts)
  },
)
