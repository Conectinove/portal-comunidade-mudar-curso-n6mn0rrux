migrate(
  (app) => {
    // 1. Criar coleção checkout_leads
    try {
      app.findCollectionByNameOrId('checkout_leads')
    } catch (_) {
      const checkoutLeadsCol = new Collection({
        name: 'checkout_leads',
        type: 'base',
        listRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        viewRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        createRule: '', // Público para rastrear visitantes no checkout
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          { name: 'email', type: 'email', required: true },
          { name: 'nome', type: 'text' },
          { name: 'checkout_token', type: 'text' },
          { name: 'visited_at', type: 'date', required: true },
          { name: 'last_reminder_at', type: 'date' },
          { name: 'sent_count', type: 'number', min: 0 },
          { name: 'matriculado', type: 'bool' },
          { name: 'course_slug', type: 'text' },
          { name: 'notes', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_checkout_leads_email ON checkout_leads (email)',
          'CREATE INDEX idx_checkout_leads_visited_at ON checkout_leads (visited_at)',
          'CREATE INDEX idx_checkout_leads_matriculado ON checkout_leads (matriculado)',
        ],
      })
      app.save(checkoutLeadsCol)
    }

    // 2. Criar coleção video_testimonials
    try {
      app.findCollectionByNameOrId('video_testimonials')
    } catch (_) {
      const videoCol = new Collection({
        name: 'video_testimonials',
        type: 'base',
        listRule: '', // Público para listar depoimentos publicados na página de vendas
        viewRule: '',
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          { name: 'nome_aluno', type: 'text', required: true },
          { name: 'curso_trilha', type: 'text', required: true },
          { name: 'video_url', type: 'url' },
          {
            name: 'video_file',
            type: 'file',
            maxSelect: 1,
            maxSize: 52428800, // 50MB
            mimeTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
          },
          { name: 'depoimento_texto', type: 'text' },
          { name: 'nota_estrelas', type: 'number', min: 1, max: 5 },
          { name: 'destaque', type: 'bool' },
          { name: 'publicado', type: 'bool' },
          { name: 'ordem', type: 'number' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_video_testimonials_pub_ordem ON video_testimonials (publicado, ordem)',
          'CREATE INDEX idx_video_testimonials_destaque ON video_testimonials (destaque)',
        ],
      })
      app.save(videoCol)
    }
  },
  (app) => {
    try {
      const col1 = app.findCollectionByNameOrId('checkout_leads')
      app.delete(col1)
    } catch (_) {}
    try {
      const col2 = app.findCollectionByNameOrId('video_testimonials')
      app.delete(col2)
    } catch (_) {}
  },
)
