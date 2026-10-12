migrate(
  (app) => {
    // 1. Coleção portfolios
    const usersCollection = app.findCollectionByNameOrId('_pb_users_auth_')

    const portfoliosCol = new Collection({
      name: 'portfolios',
      type: 'base',
      listRule: '', // Público para visualização da vitrine e feed
      viewRule: '', // Público para /portfolio/:username
      createRule: "@request.auth.id != ''",
      updateRule:
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
      deleteRule:
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: usersCollection.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'username',
          type: 'text',
          required: true,
          min: 2,
          max: 60,
        },
        {
          name: 'display_name',
          type: 'text',
          required: true,
          min: 2,
          max: 120,
        },
        {
          name: 'bio',
          type: 'text',
          max: 160,
        },
        {
          name: 'profession',
          type: 'text',
          max: 100,
        },
        {
          name: 'company',
          type: 'text',
          max: 100,
        },
        {
          name: 'instagram',
          type: 'text',
          max: 100,
        },
        {
          name: 'website',
          type: 'text',
          max: 200,
        },
        {
          name: 'photo',
          type: 'file',
          maxSelect: 1,
          maxSize: 5242880,
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
        },
        {
          name: 'share_to_community',
          type: 'bool',
        },
        {
          name: 'theme_color',
          type: 'text',
          max: 30,
        },
        {
          name: 'menu_layout',
          type: 'text',
          max: 30,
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
        'CREATE UNIQUE INDEX idx_portfolios_user ON portfolios (user)',
        'CREATE UNIQUE INDEX idx_portfolios_username ON portfolios (username)',
      ],
    })
    app.save(portfoliosCol)

    // 2. Coleção portfolio_items
    const coursesCollection = app.findCollectionByNameOrId('courses')

    const itemsCol = new Collection({
      name: 'portfolio_items',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'portfolio',
          type: 'relation',
          required: true,
          collectionId: portfoliosCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'course',
          type: 'relation',
          required: false,
          collectionId: coursesCollection.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'course_title',
          type: 'text',
          max: 200,
        },
        {
          name: 'title',
          type: 'text',
          required: true,
          max: 150,
        },
        {
          name: 'description',
          type: 'text',
          max: 1000,
        },
        {
          name: 'image',
          type: 'file',
          maxSelect: 1,
          maxSize: 10485760,
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
        },
        {
          name: 'link',
          type: 'text',
          max: 500,
        },
        {
          name: 'position',
          type: 'number',
          onlyInt: true,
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
        'CREATE INDEX idx_portfolio_items_portfolio ON portfolio_items (portfolio)',
        'CREATE INDEX idx_portfolio_items_course ON portfolio_items (course)',
      ],
    })
    app.save(itemsCol)

    // 3. Seed: Portfólio do Ronaldo Barreto (admin) com username "ronaldo"
    try {
      const ronaldo = app.findFirstRecordByData('users', 'email', 'ronaldoconectinove@gmail.com')
      if (ronaldo) {
        const existing = app.findRecordsByFilter(
          'portfolios',
          `user = '${ronaldo.id}' || username = 'ronaldo'`,
          '',
          1,
          0,
        )
        if (!existing || existing.length === 0) {
          const portRecord = new Record(portfoliosCol, {
            user: ronaldo.id,
            username: 'ronaldo',
            display_name: 'Ronaldo Barreto',
            bio: 'Diretor Educacional MudarCurso & Especialista em Formações Profissionais com IA.',
            profession: 'Educador & Diretor Geral',
            company: 'MudarCurso & Conectinove',
            instagram: 'ronaldobarretov',
            website: 'https://www.mudarcurso.com.br',
            share_to_community: true,
            theme_color: 'padrao',
            menu_layout: 'lateral',
          })
          app.save(portRecord)

          // Itens de exemplo de cursos para o portfólio do Ronaldo
          let wordCourse = null
          try {
            wordCourse = app.findFirstRecordByData('courses', 'slug', 'microsoft-word')
          } catch (_) {}

          const item1 = new Record(itemsCol, {
            portfolio: portRecord.id,
            course: wordCourse ? wordCourse.id : null,
            course_title: wordCourse ? wordCourse.get('title') : 'Microsoft Word Completo',
            title: 'Manual de Padronização Corporativa de Documentos',
            description:
              'Desenvolvimento do manual oficial com estilos hierárquicos, mala direta automatizada e formulários dinâmicos com macros.',
            link: 'https://www.mudarcurso.com.br',
            position: 1,
          })
          app.save(item1)

          const item2 = new Record(itemsCol, {
            portfolio: portRecord.id,
            course: null,
            course_title: 'Metodologia Planner 360',
            title: 'Plano de Estudos e Gestão de Rotina Acadêmica',
            description:
              'Cronograma completo de estudos estruturado em 4 ciclos trimestrais para aprovação em cargos de gestão e tecnologia.',
            link: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
            position: 2,
          })
          app.save(item2)
        }
      }
    } catch (err) {
      console.log('Aviso no seed de portfolio do Ronaldo:', err)
    }
  },
  (app) => {
    try {
      const items = app.findCollectionByNameOrId('portfolio_items')
      app.delete(items)
    } catch (_) {}
    try {
      const portfolios = app.findCollectionByNameOrId('portfolios')
      app.delete(portfolios)
    } catch (_) {}
  },
)
