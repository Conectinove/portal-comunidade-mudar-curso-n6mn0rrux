migrate(
  (app) => {
    // 1. Coleção subscribers (assinantes da newsletter / Central)
    try {
      const existing = app.findCollectionByNameOrId('subscribers')
      if (existing) {
        return
      }
    } catch (_) {}

    const subscribersCol = new Collection({
      name: 'subscribers',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: '',
      updateRule: "@request.auth.role = 'admin_master'",
      deleteRule: "@request.auth.role = 'admin_master'",
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
        },
        {
          name: 'email',
          type: 'email',
          required: true,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['ativo', 'inativo', 'pendente'],
          maxSelect: 1,
        },
        {
          name: 'source',
          type: 'text',
          required: false,
        },
        {
          name: 'subscribed_at',
          type: 'date',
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
        'CREATE UNIQUE INDEX idx_subscribers_email ON subscribers (email)',
        'CREATE INDEX idx_subscribers_status ON subscribers (status)',
        'CREATE INDEX idx_subscribers_created ON subscribers (created DESC)',
      ],
    })

    app.save(subscribersCol)

    // 2. Semear com os 28 assinantes do plano gratuito atual
    try {
      const col = app.findCollectionByNameOrId('subscribers')
      const count = app.countRecords('subscribers')
      if (count === 0) {
        const seedData = [
          {
            name: 'Ronaldo Silva',
            email: 'ronaldo@mudarcurso.com.br',
            status: 'ativo',
            source: 'Portal Central',
            daysAgo: 1,
          },
          {
            name: 'Janete Souza',
            email: 'janete.souza@eadconectinove.com.br',
            status: 'ativo',
            source: 'Boletim Semanal',
            daysAgo: 3,
          },
          {
            name: 'Carlos Eduardo',
            email: 'carlos.edu@gmail.com',
            status: 'ativo',
            source: 'Faixa de Newsletter',
            daysAgo: 4,
          },
          {
            name: 'Mariana Costa',
            email: 'mariana.costa@outlook.com',
            status: 'ativo',
            source: 'Popup de Saída',
            daysAgo: 6,
          },
          {
            name: 'Lucas Ferreira',
            email: 'lucas.ferreira@hotmail.com',
            status: 'ativo',
            source: 'Mural de Carreiras',
            daysAgo: 8,
          },
          {
            name: 'Beatriz Almeida',
            email: 'beatriz.almeida@gmail.com',
            status: 'ativo',
            source: 'Rede Central',
            daysAgo: 10,
          },
          {
            name: 'Thiago Mendes',
            email: 'thiago.mendes@uol.com.br',
            status: 'ativo',
            source: 'Indicação',
            daysAgo: 12,
          },
          {
            name: 'Camila Rocha',
            email: 'camila.rocha@yahoo.com.br',
            status: 'ativo',
            source: 'Portal Central',
            daysAgo: 14,
          },
          {
            name: 'Gabriel Santos',
            email: 'gabriel.santos@gmail.com',
            status: 'ativo',
            source: 'Landing Page SERPRO',
            daysAgo: 16,
          },
          {
            name: 'Juliana Lima',
            email: 'juliana.lima@hotmail.com',
            status: 'ativo',
            source: 'Faixa de Newsletter',
            daysAgo: 18,
          },
          {
            name: 'Felipe Barbosa',
            email: 'felipe.barbosa@gmail.com',
            status: 'ativo',
            source: 'Boletim Semanal',
            daysAgo: 20,
          },
          {
            name: 'Larissa Martins',
            email: 'larissa.martins@outlook.com',
            status: 'ativo',
            source: 'Portal Central',
            daysAgo: 22,
          },
          {
            name: 'Rafael Ribeiro',
            email: 'rafael.ribeiro@gmail.com',
            status: 'ativo',
            source: 'Rede Central',
            daysAgo: 24,
          },
          {
            name: 'Amanda Carvalho',
            email: 'amanda.carvalho@gmail.com',
            status: 'ativo',
            source: 'Indicação',
            daysAgo: 25,
          },
          {
            name: 'Bruno Gomes',
            email: 'bruno.gomes@terra.com.br',
            status: 'ativo',
            source: 'Faixa de Newsletter',
            daysAgo: 27,
          },
          {
            name: 'Fernanda Dias',
            email: 'fernanda.dias@gmail.com',
            status: 'ativo',
            source: 'Popup de Saída',
            daysAgo: 28,
          },
          {
            name: 'Rodrigo Teixeira',
            email: 'rodrigo.teixeira@hotmail.com',
            status: 'ativo',
            source: 'Portal Central',
            daysAgo: 29,
          },
          {
            name: 'Patrícia Cardoso',
            email: 'patricia.cardoso@gmail.com',
            status: 'ativo',
            source: 'Boletim Semanal',
            daysAgo: 32,
          },
          {
            name: 'Diego Moreira',
            email: 'diego.moreira@outlook.com',
            status: 'ativo',
            source: 'Mural de Carreiras',
            daysAgo: 35,
          },
          {
            name: 'Vanessa Pires',
            email: 'vanessa.pires@gmail.com',
            status: 'ativo',
            source: 'Rede Central',
            daysAgo: 38,
          },
          {
            name: 'Leandro Castro',
            email: 'leandro.castro@gmail.com',
            status: 'ativo',
            source: 'Portal Central',
            daysAgo: 42,
          },
          {
            name: 'Renata Correia',
            email: 'renata.correia@uol.com.br',
            status: 'ativo',
            source: 'Faixa de Newsletter',
            daysAgo: 45,
          },
          {
            name: 'Gustavo Nogueira',
            email: 'gustavo.nogueira@gmail.com',
            status: 'ativo',
            source: 'Indicação',
            daysAgo: 50,
          },
          {
            name: 'Aline Ramos',
            email: 'aline.ramos@gmail.com',
            status: 'ativo',
            source: 'Portal Central',
            daysAgo: 55,
          },
          {
            name: 'Marcelo Farias',
            email: 'marcelo.farias@yahoo.com',
            status: 'inativo',
            source: 'Boletim Semanal',
            daysAgo: 60,
          },
          {
            name: 'Tatiane Freitas',
            email: 'tatiane.freitas@gmail.com',
            status: 'inativo',
            source: 'Faixa de Newsletter',
            daysAgo: 65,
          },
          {
            name: 'Vinícius Silveira',
            email: 'vinicius.silveira@hotmail.com',
            status: 'inativo',
            source: 'Portal Central',
            daysAgo: 70,
          },
          {
            name: 'Letícia Barros',
            email: 'leticia.barros@gmail.com',
            status: 'pendente',
            source: 'Popup de Saída',
            daysAgo: 2,
          },
        ]

        const now = Date.now()
        for (const item of seedData) {
          const subDate = new Date(now - item.daysAgo * 86400000).toISOString()
          const rec = new Record(col, {
            name: item.name,
            email: item.email,
            status: item.status,
            source: item.source,
            subscribed_at: subDate,
          })
          app.save(rec)
        }
      }
    } catch (err) {
      console.log('Seed subscribers error:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('subscribers')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
