// 0073_create_learning_tracks.js
// Criação da coleção 'learning_tracks' e seed de templates oficiais de trilhas

migrate(
  (app) => {
    let collection
    try {
      collection = app.findCollectionByNameOrId('learning_tracks')
    } catch {
      collection = null
    }

    if (!collection) {
      const usersCol = app.findCollectionByNameOrId('users')

      collection = new Collection({
        name: 'learning_tracks',
        type: 'base',
        listRule: '@request.auth.id != "" || is_template = true',
        viewRule: '@request.auth.id != "" || is_template = true',
        createRule: '@request.auth.id != ""',
        updateRule:
          '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin")',
        deleteRule:
          '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin")',
        fields: [
          {
            name: 'title',
            type: 'text',
            required: true,
          },
          {
            name: 'description',
            type: 'text',
            required: false,
          },
          {
            name: 'target_audience',
            type: 'text',
            required: false,
          },
          {
            name: 'level',
            type: 'text',
            required: false,
          },
          {
            name: 'category',
            type: 'text',
            required: false,
          },
          {
            name: 'is_ai_generated',
            type: 'bool',
            required: false,
          },
          {
            name: 'is_template',
            type: 'bool',
            required: false,
          },
          {
            name: 'courses',
            type: 'json',
            required: false,
            maxSize: 2000000,
          },
          {
            name: 'user',
            type: 'relation',
            collectionId: usersCol.id,
            required: false,
            maxSelect: 1,
            cascadeDelete: false,
          },
        ],
      })

      app.save(collection)
    }

    // Seed dos templates oficiais se ainda não existirem
    const officialTemplates = [
      {
        title: 'Formação em Design Gráfico',
        description:
          'Formar profissionais completos em design gráfico, desde os fundamentos visuais até portfólio profissional para o mercado.',
        target_audience: 'Jovem Primeiro Emprego',
        level: 'Completo',
        category: 'Economia Criativa & Arte',
        is_template: true,
        is_ai_generated: false,
        courses: [
          { id: '94t7qi2f06z3fz2', title: 'Designer Gráfico' },
          { id: 'tni9b8p3g2bha96', title: 'Designer de Marcas' },
          { id: '1ianwy2susdic1d', title: 'Motion Designer' },
          { id: '8ullebvkx5iwwwp', title: 'UX/UI Designer' },
        ],
      },
      {
        title: 'Desenvolvimento Web Full Stack',
        description:
          'Capacitar desenvolvedores full stack com HTML, CSS, JavaScript, ecossistema moderno e integração de bancos de dados.',
        target_audience: 'Estudante Universitário',
        level: 'Intermediário',
        category: 'Tecnologia & Dados',
        is_template: true,
        is_ai_generated: false,
        courses: [
          { id: 'jpttsvifeyq11ps', title: 'Desenvolvedor(a) Web (WordPress/Woo)' },
          { id: 'co62n0nysvayo7s', title: 'Administrador(a) de Sistemas' },
          { id: '97gnu8mabtcfsfl', title: 'Analista de Dados (BI)' },
          { id: 'fqehy9ihc5l4ixr', title: 'Arquiteto(a) de Funil Tech' },
        ],
      },
      {
        title: 'Marketing Digital Completo',
        description:
          'Dominar estratégias de marketing digital, redes sociais, SEO, tráfego pago e conversão prática de leads em clientes.',
        target_audience: 'Empreendedor Iniciante',
        level: 'Iniciante',
        category: 'Marketing & Vendas',
        is_template: true,
        is_ai_generated: false,
        courses: [
          { id: 'anexgc7fu6jez7i', title: 'Closer de Vendas' },
          { id: 'c8qrt221do05d3z', title: 'Community Manager (Growth)' },
          { id: '94t7qi2f06z3fz2', title: 'Designer Gráfico' },
        ],
      },
      {
        title: 'Pacote Office & Produtividade',
        description:
          'Aprenda Word, Excel e PowerPoint do zero ao avançado para atuar com alto rendimento em rotinas administrativas e corporativas.',
        target_audience: 'Jovem Primeiro Emprego',
        level: 'Iniciante',
        category: 'Administração & Finanças',
        is_template: true,
        is_ai_generated: false,
        courses: [
          { id: 'h2skuc2wpfbdsoh', title: 'Excel Essencial para o Trabalho' },
          { id: 'pqgw01gimxuxnx8', title: 'Assistente Administrativo Remoto' },
          { id: 'zb7hw4gnb7fa8or', title: 'BPO Financeiro (MEI/PME)' },
        ],
      },
      {
        title: 'Idiomas para Negócios & Atendimento',
        description:
          'Fluência comunicativa e vocabulário profissional para atendimento global, reuniões corporativas e oportunidades no exterior.',
        target_audience: 'Profissional em Transição',
        level: 'Intermediário',
        category: 'Educação & Treinamentos',
        is_template: true,
        is_ai_generated: false,
        courses: [
          { id: '8wu8ze3rpvghbek', title: 'Professor(a) de Inglês' },
          { id: 's04iv5yrbslwm6x', title: 'Concierge Pessoal' },
        ],
      },
      {
        title: 'Gastronomia & Empreendedorismo Culinário',
        description:
          'Habilidades culinárias essenciais, confeitaria, barismo e gestão de pequenos negócios de alimentação lucrativos.',
        target_audience: 'Empreendedor Iniciante',
        level: 'Iniciante',
        category: 'Agro & Alimentação',
        is_template: true,
        is_ai_generated: false,
        courses: [
          { id: 'ssdprj7k8j77b51', title: 'Confeiteiro(a) Caseiro(a)' },
          { id: 'jl3upv4szwnlgsh', title: 'Barista Eventos' },
          { id: '0jz8y6amitng72x', title: 'Bartender' },
          { id: 'f4btysfmnga7sot', title: 'Churrasqueiro(a)' },
        ],
      },
    ]

    for (const tpl of officialTemplates) {
      try {
        const existing = app.findFirstRecordByFilter(
          'learning_tracks',
          'title = {:title} && is_template = true',
          { title: tpl.title },
        )
        if (!existing) {
          const rec = new Record(collection)
          rec.set('title', tpl.title)
          rec.set('description', tpl.description)
          rec.set('target_audience', tpl.target_audience)
          rec.set('level', tpl.level)
          rec.set('category', tpl.category)
          rec.set('is_template', true)
          rec.set('is_ai_generated', false)
          rec.set('courses', tpl.courses)
          app.save(rec)
        }
      } catch (err) {
        console.warn('Erro ao inserir template de trilha:', tpl.title, err)
      }
    }
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('learning_tracks')
      if (collection) {
        app.delete(collection)
      }
    } catch {
      /* ok */
    }
  },
)
