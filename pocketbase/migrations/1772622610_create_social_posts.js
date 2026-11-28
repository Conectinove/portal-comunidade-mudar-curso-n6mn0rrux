// pocketbase/migrations/1772622610_create_social_posts.js
// Cria a coleção social_posts (feed unificado de redes sociais, populável via
// Zapier/Make) e garante regras da coleção comments (comentários dos posts da
// Central: leitura pública e escrita apenas em nome do próprio usuário).
migrate(
  (app) => {
    if (!app.hasTable('social_posts')) {
      const col = new Collection({
        name: 'social_posts',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        fields: [
          {
            name: 'platform',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: [
              'instagram',
              'facebook',
              'x',
              'tiktok',
              'linkedin',
              'youtube',
              'whatsapp',
              'outro',
            ],
          },
          { name: 'author', type: 'text', required: true, max: 160 },
          { name: 'content', type: 'text', max: 4000 },
          { name: 'media_url', type: 'url' },
          { name: 'permalink', type: 'url', required: true },
          { name: 'published_at', type: 'date' },
          { name: 'likes_count', type: 'number', onlyInt: true },
          { name: 'comments_count', type: 'number', onlyInt: true },
          { name: 'engagement', type: 'number' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_social_posts_platform ON social_posts (platform)',
          'CREATE INDEX idx_social_posts_published ON social_posts (published_at)',
        ],
      })

      app.save(col)
    }

    // Regras da coleção comments (comentários em posts da Central no Feed):
    // lista/detalhe públicos; create apenas autenticado e em nome próprio.
    try {
      const commentsCol = app.findCollectionByNameOrId('comments')
      const needsUpdate =
        (commentsCol.listRule !== '' && commentsCol.listRule !== null) || !commentsCol.createRule
      if (needsUpdate) {
        commentsCol.listRule = ''
        commentsCol.viewRule = ''
        commentsCol.createRule = "@request.auth.id != '' && user = @request.auth.id"
        commentsCol.updateRule = "@request.auth.id != '' && user = @request.auth.id"
        commentsCol.deleteRule = "@request.auth.id != '' && user = @request.auth.id"
        app.save(commentsCol)
      }
    } catch (_) {
      // Coleção comments ainda não existe nesta cópia do projeto: nada a fazer.
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('social_posts'))
    } catch (_) {
      // já removida
    }
  },
)
