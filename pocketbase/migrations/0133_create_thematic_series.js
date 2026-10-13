migrate(
  (app) => {
    // Criação da coleção thematic_series
    let seriesCol
    try {
      seriesCol = app.findCollectionByNameOrId('thematic_series')
    } catch (_) {
      seriesCol = new Collection({
        name: 'thematic_series',
        type: 'base',
        // list e view públicos para qualquer visitante ou aluno logado ver
        listRule: '',
        viewRule: '',
        // create, update e delete para usuários autenticados (Admin Master / Administradores)
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'title', type: 'text', required: true },
          { name: 'subtitle', type: 'text' },
          { name: 'badge', type: 'text' },
          { name: 'icon', type: 'text' }, // Nome do ícone lucide (ex.: Sparkles, Cpu, Megaphone, PenTool, Rocket, Zap, Heart)
          { name: 'category', type: 'text' }, // ex.: 'tendencias', 'marketing', 'design', 'negocios', 'ia', 'softskills'
          { name: 'level', type: 'text' }, // ex.: 'iniciante', 'intermediario', 'avancado', 'todos'
          { name: 'gradient', type: 'number', min: 0, max: 10, onlyInt: true }, // índice do swatch de gradiente (0 a 4)
          { name: 'featured', type: 'bool' }, // card hero grande de destaque
          { name: 'articles', type: 'json' }, // lista de artigos [{ id, title, summary, slug, duration, order }]
          { name: 'cta', type: 'json' }, // { text: string, link: string }
          {
            name: 'image',
            type: 'file',
            maxSelect: 1,
            maxSize: 5242880,
            mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
          },
          { name: 'course_id', type: 'text' }, // ID ou slug opcional do curso vinculado no catálogo
          { name: 'order', type: 'number', onlyInt: true },
          { name: 'published', type: 'bool' },

          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_thematic_series_featured ON thematic_series (featured)',
          'CREATE INDEX idx_thematic_series_published ON thematic_series (published)',
          'CREATE INDEX idx_thematic_series_category ON thematic_series (category)',
          'CREATE INDEX idx_thematic_series_order ON thematic_series (order)',
        ],
      })
      app.save(seriesCol)

      // 6 Séries Temáticas iniciais semeadas exatamente conforme os screenshots e requisitos:
      // 1. Transição para Tech (Hero Destaque)
      // 2. Marketing na Prática (Verde / Teal)
      // 3. Design sem Fronteiras (Roxo / Violeta)
      // 4. Empreendedor Digital (Roxo / Índigo)
      // 5. IA no Dia a Dia (Âmbar / Laranja)
      // 6. Habilidades Humanas (Vermelho / Rosa Coral)

      const seriesSeedData = [
        {
          title: 'Transição para Tech',
          subtitle: 'Guia completo para migrar de carreira para tecnologia em 2026',
          badge: '🔥 SÉRIE POPULAR',
          icon: 'Cpu',
          category: 'tendencias',
          level: 'todos',
          gradient: 2, // roxo-violeta vibrante
          featured: true,
          order: 1,
          published: true,
          cta: {
            text: 'Ver Trilha Tech 2026',
            link: '/catalogo',
          },
          articles: [
            {
              id: 'art-tech-1',
              title: '1. O Cenário Tech 2026: onde estão as oportunidades reais',
              summary:
                'Mapeamento de vagas, salários médios e habilidades mais buscadas no mercado brasileiro e remoto.',
              slug: 'cenario-tech-2026',
              duration: '7 min',
              order: 1,
            },
            {
              id: 'art-tech-2',
              title: '2. Escolhendo sua trilha: Desenvolvimento, Dados ou Produto?',
              summary:
                'Critérios práticos para decidir onde seu perfil prévio agrega mais valor e acelera contratação.',
              slug: 'escolhendo-trilha-tech',
              duration: '9 min',
              order: 2,
            },
            {
              id: 'art-tech-3',
              title: '3. Do zero ao portfólio que chama a atenção de recrutadores',
              summary:
                'Como construir projetos práticos que comprovem competência técnica real sem experiência formal.',
              slug: 'portfolio-tech-transicao',
              duration: '11 min',
              order: 3,
            },
            {
              id: 'art-tech-4',
              title: '4. Networking estratégico no LinkedIn e comunidades abertas',
              summary:
                'Táticas de conexão, postagens com aprendizados e abordagem de gestores e recrutadores tech.',
              slug: 'networking-estrategico-tech',
              duration: '6 min',
              order: 4,
            },
            {
              id: 'art-tech-5',
              title: '5. Preparação para entrevistas técnicas e comportamentais',
              summary:
                'Roteiros de respostas, cases e como valorizar sua bagagem profissional de outras áreas.',
              slug: 'preparacao-entrevistas-tech',
              duration: '8 min',
              order: 5,
            },
          ],
        },
        {
          title: 'Marketing na Prática',
          subtitle: 'Estratégias testadas para vender mais usando conteúdo e tráfego',
          badge: '🔥 ALTA CONVERSÃO',
          icon: 'Megaphone',
          category: 'marketing',
          level: 'todos',
          gradient: 3, // verde / teal
          featured: false,
          order: 2,
          published: true,
          cta: {
            text: 'Explorar Estratégias',
            link: '/comunidade/feed',
          },
          articles: [
            {
              id: 'art-mkt-1',
              title: '1. Funil de Vendas de 3 Etapas para Pequenos Negócios',
              summary: 'Atração, consideração e fechamento sem complexidade técnica desnecessária.',
              slug: 'funil-de-vendas-3-etapas',
              duration: '6 min',
              order: 1,
            },
            {
              id: 'art-mkt-2',
              title: '2. Copywriting que Converte: gatilhos e estruturas de oferta',
              summary:
                'Como escrever textos persuasivos para landing pages, anúncios e mensagens diretas.',
              slug: 'copywriting-que-converte',
              duration: '8 min',
              order: 2,
            },
            {
              id: 'art-mkt-3',
              title: '3. Tráfego Pago com Orçamento Inicial de R$ 10 ao dia',
              summary:
                'Passo a passo no Meta Ads para testar públicos e validar produtos com baixo risco.',
              slug: 'trafego-pago-orcamento-baixo',
              duration: '10 min',
              order: 3,
            },
          ],
        },
        {
          title: 'Design sem Fronteiras',
          subtitle: 'Ferramentas, tendências e técnicas para designers de todos os níveis',
          badge: '🆕 NOVA SÉRIE',
          icon: 'PenTool',
          category: 'design',
          level: 'todos',
          gradient: 1, // lilás
          featured: false,
          order: 3,
          published: true,
          cta: {
            text: 'Acessar Recursos',
            link: '/comunidade/materiais',
          },
          articles: [
            {
              id: 'art-des-1',
              title: '1. Fundamentos Visuais: Tipografia, Espaçamento e Cores',
              summary:
                'Princípios atemporais que separam designs amadores de interfaces elegantes e funcionais.',
              slug: 'fundamentos-visuais-design',
              duration: '7 min',
              order: 1,
            },
            {
              id: 'art-des-2',
              title: '2. Do Figma ao Protótipo Interativo em Alta Fidelidade',
              summary:
                'Componentes, auto-layout e boas práticas para entregar layouts prontos para desenvolvimento.',
              slug: 'figma-ao-prototipo-interativo',
              duration: '12 min',
              order: 2,
            },
            {
              id: 'art-des-3',
              title: '3. Tendências Visuais e Design Systems Modernos para 2026',
              summary:
                'Minimalismo funcional, microinterações e tokens escaláveis para produtos digitais.',
              slug: 'tendencias-design-systems-2026',
              duration: '8 min',
              order: 3,
            },
          ],
        },
        {
          title: 'Empreendedor Digital',
          subtitle: 'Do primeiro real online à escala: negócios digitais que funcionam',
          badge: '🧭 ESSENCIAL',
          icon: 'Rocket',
          category: 'negocios',
          level: 'todos',
          gradient: 2, // roxo / violeta
          featured: false,
          order: 4,
          published: true,
          cta: {
            text: 'Iniciar Negócio Digital',
            link: '/catalogo',
          },
          articles: [
            {
              id: 'art-emp-1',
              title: '1. Validação de Oferta antes de Criar Qualquer Produto',
              summary:
                'Como falar com clientes potenciais e validar demanda real sem gastar com desenvolvimento.',
              slug: 'validacao-de-oferta-negocio',
              duration: '9 min',
              order: 1,
            },
            {
              id: 'art-emp-2',
              title: '2. Precificação Inteligente e Modelos de Receita Recorrente',
              summary: 'Margens saudáveis, assinaturas e esteiras de produtos para aumentar o LTV.',
              slug: 'precificacao-e-recorrencia',
              duration: '10 min',
              order: 2,
            },
            {
              id: 'art-emp-3',
              title: '3. Operação Enxuta: ferramentas sem código e automações',
              summary:
                'Construindo processos automatizados para operar seu negócio digital com equipe mínima.',
              slug: 'operacao-enxuta-automacoes',
              duration: '7 min',
              order: 3,
            },
          ],
        },
        {
          title: 'IA no Dia a Dia',
          subtitle: 'Automatize tarefas e multiplique seus resultados com inteligência artificial',
          badge: '⚡ TENDÊNCIA 2026',
          icon: 'Zap',
          category: 'ia',
          level: 'todos',
          gradient: 4, // âmbar / laranja dourado
          featured: false,
          order: 5,
          published: true,
          cta: {
            text: 'Descobrir Prompts & IA',
            link: '/comunidade/assistente',
          },
          articles: [
            {
              id: 'art-ia-1',
              title: '1. Engenharia de Prompts Prática para Profissionais',
              summary:
                'Modelos e estruturas testadas para obter respostas precisas em textos, análises e código.',
              slug: 'engenharia-prompts-pratica',
              duration: '8 min',
              order: 1,
            },
            {
              id: 'art-ia-2',
              title: '2. Automação de Rotinas com Modelos de Linguagem e APIs',
              summary:
                'Conectando planilhas, emails e fluxos diários com assistentes inteligentes locais e em nuvem.',
              slug: 'automacao-rotinas-com-ia',
              duration: '11 min',
              order: 2,
            },
            {
              id: 'art-ia-3',
              title: '3. Ética, Limitações e Ferramentas Gratuitas Essenciais',
              summary:
                'Como manter o discernimento crítico, segurança de dados e uso produtivo no trabalho.',
              slug: 'etica-e-ferramentas-ia',
              duration: '6 min',
              order: 3,
            },
          ],
        },
        {
          title: 'Habilidades Humanas',
          subtitle: 'Comunicação, liderança e inteligência emocional para o mercado moderno',
          badge: '❤️ DESENVOLVIMENTO',
          icon: 'Heart',
          category: 'softskills',
          level: 'todos',
          gradient: 0, // vermelho-coral
          featured: false,
          order: 6,
          published: true,
          cta: {
            text: 'Desenvolver Soft Skills',
            link: '/comunidade/membros',
          },
          articles: [
            {
              id: 'art-hum-1',
              title: '1. Comunicação Assertiva sem Ruídos no Trabalho Remoto',
              summary:
                'Como alinhar expectativas, expressar ideias com clareza e dar feedbacks construtivos.',
              slug: 'comunicacao-assertiva-remota',
              duration: '7 min',
              order: 1,
            },
            {
              id: 'art-hum-2',
              title: '2. Inteligência Emocional sob Pressão e Gestão de Estresse',
              summary:
                'Técnicas de regulação emocional, resiliência e foco no que realmente está sob seu controle.',
              slug: 'inteligencia-emocional-pressao',
              duration: '9 min',
              order: 2,
            },
            {
              id: 'art-hum-3',
              title: '3. Liderança Situacional e Resolução Ágil de Conflitos',
              summary:
                'Liderar por influência, construir confiança mútua e engajar times multidisciplinares.',
              slug: 'lideranca-situacional-conflitos',
              duration: '8 min',
              order: 3,
            },
          ],
        },
      ]

      for (const item of seriesSeedData) {
        const rec = new Record(seriesCol, item)
        app.save(rec)
      }
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('thematic_series')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
