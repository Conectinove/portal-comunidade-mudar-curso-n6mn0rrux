// pocketbase/migrations/0167_create_careers_collection.js
migrate(
  (app) => {
    if (!app.hasTable('careers')) {
      const careersCol = new Collection({
        name: 'careers',
        type: 'base',
        listRule: '', // Leitura pública e para alunos logados
        viewRule: '', // Leitura pública
        createRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        fields: [
          {
            name: 'name',
            type: 'text',
            required: true,
          },
          {
            name: 'slug',
            type: 'text',
            required: true,
          },
          {
            name: 'area',
            type: 'select',
            required: true,
            values: [
              'Arquitetura',
              'Audiovisual',
              'Design',
              'Escrita Criativa',
              'Games',
              'Marketing Digital',
              'Moda',
              'Música',
              'Produção',
              'Tecnologia',
            ],
            maxSelect: 1,
          },
          {
            name: 'emoji',
            type: 'text',
            required: false,
          },
          {
            name: 'description',
            type: 'text',
            required: true,
          },
          {
            name: 'salary_min',
            type: 'number',
            required: false,
          },
          {
            name: 'salary_max',
            type: 'number',
            required: false,
          },
          {
            name: 'salary_display',
            type: 'text',
            required: false,
          },
          {
            name: 'level',
            type: 'select',
            required: true,
            values: ['Iniciante', 'Intermediário', 'Sênior'],
            maxSelect: 1,
          },
          {
            name: 'skills',
            type: 'json',
            required: false,
          },
          {
            name: 'featured',
            type: 'bool',
            required: false,
          },
          {
            name: 'related_count',
            type: 'number',
            required: false,
          },
          {
            name: 'details',
            type: 'json',
            required: false,
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
          {
            name: 'updated',
            type: 'autodate',
            onCreate: true,
            onUpdate: true,
          },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_careers_slug ON careers (slug)',
          'CREATE INDEX idx_careers_area ON careers (area)',
          'CREATE INDEX idx_careers_level ON careers (level)',
          'CREATE INDEX idx_careers_featured ON careers (featured)',
        ],
      })

      app.save(careersCol)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('careers')
      app.delete(col)
    } catch (_) {}
  },
)
