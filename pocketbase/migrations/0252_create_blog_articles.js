/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // Fundação do Blog: coleção blog_articles (artigos derivados das Séries Temáticas).
    // Idempotente: se a coleção já existir, no-op.
    try {
      const existing = app.findCollectionByNameOrId('blog_articles')
      if (existing) return
    } catch (_) {}

    const usersCol = app.findCollectionByNameOrId('users')

    const col = new Collection({
      name: 'blog_articles',
      type: 'base',
      // Listagem pública de artigos publicados; edição apenas para autenticados (Admin/Professor)
      listRule: "status = 'publicado' || @request.auth.id != ''",
      viewRule: "status = 'publicado' || @request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'slug', type: 'text' },
        { name: 'theme', type: 'text' }, // tema/category da série de origem (ex.: marketing, ia)
        { name: 'level', type: 'text' }, // iniciante | intermediario | avancado | todos
        { name: 'summary', type: 'text' }, // resumo (resumo/listagem)
        { name: 'content', type: 'text' }, // conteúdo completo (markdown/blocos)
        { name: 'status', type: 'select', values: ['rascunho', 'publicado'], maxSelect: 1 },
        { name: 'author', type: 'relation', collectionId: usersCol.id, maxSelect: 1 }, // users
        { name: 'featured', type: 'bool' }, // destaque
        { name: 'published_at', type: 'date' }, // data de publicação
        {
          name: 'cover_image',
          type: 'file',
          maxSelect: 1,
          maxSize: 5242880,
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        },
        { name: 'cover_url', type: 'text' }, // capa externa/procedural (URL)
        { name: 'series_id', type: 'text' }, // vínculo com a série temática de origem
        { name: 'series_article_id', type: 'text' }, // item interno da série (articles[].id)
        { name: 'order', type: 'number', onlyInt: true },
        { name: 'reading_minutes', type: 'number', onlyInt: true },
        { name: 'tags', type: 'json' },
        { name: 'seo_title', type: 'text' },
        { name: 'seo_description', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_blog_articles_slug ON blog_articles (slug)',
        'CREATE INDEX idx_blog_articles_theme ON blog_articles (theme)',
        'CREATE INDEX idx_blog_articles_level ON blog_articles (level)',
        'CREATE INDEX idx_blog_articles_status ON blog_articles (status)',
        'CREATE INDEX idx_blog_articles_featured ON blog_articles (featured)',
      ],
    })

    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('blog_articles')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
