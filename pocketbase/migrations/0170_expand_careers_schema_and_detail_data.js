// pocketbase/migrations/0170_expand_careers_schema_and_detail_data.js
migrate(
  (app) => {
    if (!app.hasTable('careers')) return

    const col = app.findCollectionByNameOrId('careers')

    // 1. Adicionar campos novos ao schema se não existirem
    if (!col.fields.getByName('about_text')) {
      col.fields.add(new TextField({ name: 'about_text', required: false }))
    }
    if (!col.fields.getByName('day_in_the_life')) {
      col.fields.add(new TextField({ name: 'day_in_the_life', required: false }))
    }
    if (!col.fields.getByName('pros')) {
      col.fields.add(new JSONField({ name: 'pros', required: false }))
    }
    if (!col.fields.getByName('cons')) {
      col.fields.add(new JSONField({ name: 'cons', required: false }))
    }
    if (!col.fields.getByName('entry_tips')) {
      col.fields.add(new JSONField({ name: 'entry_tips', required: false }))
    }
    if (!col.fields.getByName('tools')) {
      col.fields.add(new JSONField({ name: 'tools', required: false }))
    }
    if (!col.fields.getByName('career_timeline')) {
      col.fields.add(new JSONField({ name: 'career_timeline', required: false }))
    }
    if (!col.fields.getByName('growth_potential')) {
      col.fields.add(new TextField({ name: 'growth_potential', required: false }))
    }

    app.save(col)

    // 2. Mapas temáticos por área e helpers geradores
    const AREA_CONTEXTS = {
      Tecnologia: {
        tools: ['VS Code', 'Git/GitHub', 'Docker', 'Postman', 'Notion', 'Figma'],
        pros: [
          'Trabalho criativo, flexível e variado',
          'Alta possibilidade de atuação remota (nacional e internacional)',
          'Demanda crescente no mercado e escassez de profissionais qualificados',
          'Evolução acelerada com portfólio prático e projetos reais',
        ],
        cons: [
          'Necessidade de constante atualização técnica com novas linguagens e frameworks',
          'Prazos e entregas em sprints com demandas simultâneas',
          'Curva de aprendizado intensa na transição de júnior para pleno',
        ],
        entryTips: [
          'Construa 2 a 3 projetos práticos completos de ponta a ponta com código aberto no GitHub.',
          'Participe de comunidades técnicas, hackathons ou open-source para networking genuíno.',
          'Aprenda a explicar o impacto de negócio das suas soluções, não apenas a sintaxe do código.',
        ],
        trilhas: [
          '1. Cursos livres e fundamentos de Tecnologia',
          '2. Formação técnica, imersões ou graduação na área',
          '3. Bootcamps intensivos e labs práticos',
          '4. Construção de portfólio e projetos reais em produção',
        ],
      },
      Design: {
        tools: ['Figma', 'Adobe Creative Cloud', 'Miro / FigJam', 'Notion', 'Tokens Studio'],
        pros: [
          'Trabalho altamente criativo, expressivo e visual',
          'Possibilidade de atuação remota e como freelancer global',
          'Valorização crescente do design centrado no usuário em empresas de tecnologia',
          'Impacto visível e mensurável na experiência de milhões de pessoas',
        ],
        cons: [
          'Lidar com múltiplos ciclos de aprovação, revisões e feedbacks subjetivos',
          'Equilibrar rigor estético autoral com metas rígidas de conversão e prazos',
          'Mercado competitivo que exige estudos de caso profundos além de telas bonitas',
        ],
        entryTips: [
          'Monte um portfólio no Behance ou site próprio documentando o processo (discovery, hipóteses e testes).',
          'Redesenhe fluxos de aplicativos conhecidos mostrando a solução para um problema real de usabilidade.',
          'Domine prototipagem interativa no Figma e comunicação empática com desenvolvedores.',
        ],
        trilhas: [
          '1. Fundamentos de Design Visual, Tipografia e Cores',
          '2. Formação em UI/UX e Ferramentas Digitais',
          '3. Labs Práticos de Pesquisa e Design Systems',
          '4. Portfólio com estudos de caso reais e deploy de protótipos',
        ],
      },
      Games: {
        tools: ['Unity', 'Unreal Engine', 'Blender', 'Notion / Miro', 'Twine', 'Jira'],
        pros: [
          'União perfeita de paixão por jogos, criatividade artística e tecnologia',
          'Mercado global bilionário com oportunidades em estúdios indies e gigantes AAA',
          'Comunidade aberta e colaborativa focada em compartilhamento de conhecimento',
          'Satisfação de ver jogadores interagindo com suas criações em tempo real',
        ],
        cons: [
          'Ciclos de produção longos com playtests constantes e iterações exigentes',
          'Mercado local ainda em amadurecimento, demandando inglês para posições globais',
          'Necessidade de forte disciplina para balancear escopo e prazos de lançamento',
        ],
        entryTips: [
          'Participe ativamente de Game Jams (Global Game Jam, Ludum Dare) para criar jogos em 48 horas.',
          'Publique pequenos jogos ou protótipos jogáveis no itch.io com página bem cuidada.',
          'Mostre domínio do ciclo completo de produção e capacidade de iterar após feedbacks de jogadores.',
        ],
        trilhas: [
          '1. Cursos livres de Game Design e Lógica Lúdica',
          '2. Formação técnica em Engines (Unity / Unreal)',
          '3. Participação em Game Jams e imersões práticas',
          '4. Catálogo autoral no itch.io / Steam e projetos reais',
        ],
      },
      'Marketing Digital': {
        tools: ['Meta Ads Manager', 'Google Ads', 'GA4', 'Notion', 'Canva', 'SEMrush'],
        pros: [
          'Resultados tangíveis e retorno financeiro diretamente mensurável',
          'Flexibilidade total de modelo: CLT, agência, freelancer ou projetos de afiliados',
          'Demanda contínua em empresas de todos os portes por geração de leads e vendas',
          'Combinação dinâmica de psicologia humana, criatividade e análise de dados',
        ],
        cons: [
          'Pressão constante por metas de custo por aquisição (CPA) e retorno sobre investimento (ROAS)',
          'Mudanças frequentes nos algoritmos das redes sociais e políticas de privacidade',
          'Exigência de testes diários e monitoramento em tempo real das campanhas',
        ],
        entryTips: [
          'Obtenha certificações gratuitas oficiais do Google Skillshop e Meta Blueprint.',
          'Gerencie o marketing de um negócio local ou projeto pessoal para provar resultados reais em números.',
          'Desenvolva repertório analítico sólido em planilhas e storytelling com dashboards.',
        ],
        trilhas: [
          '1. Cursos de Fundamentos de Marketing e Comportamento do Consumidor',
          '2. Especialização em Canais (Mídia Paga, SEO, Redes ou CRM)',
          '3. Imersões em Testes A/B, Funis e Métricas de Conversão',
          '4. Gestão de campanhas reais com orçamento e portfólio de cases',
        ],
      },
      Audiovisual: {
        tools: ['Adobe Premiere Pro', 'DaVinci Resolve', 'After Effects', 'CapCut Pro', 'Frame.io'],
        pros: [
          'Setor em expansão explosiva impulsionado pelo consumo massivo de vídeo online',
          'Trabalho dinâmico com liberdade artística e ritmo narrativo emocionante',
          'Possibilidade de atuar em publicidade, cinema, streaming, YouTube e eventos',
          'Evolução veloz para quem apresenta um showreel autoral de alta qualidade',
        ],
        cons: [
          'Prazos de entrega apertados e rotinas que podem exigir diárias prolongadas em set',
          'Investimento contínuo em hardware potente para renderização e armazenamento rápido',
          'Lidar com múltiplos cortes e revisões de diretores ou clientes exigentes',
        ],
        entryTips: [
          'Monte um showreel de até 60 segundos reunindo seus melhores trabalhos com trilha envolvente.',
          'Domine atalhos de teclado e fluxos organizados de decupagem para ganhar velocidade.',
          'Pratique edição em diferentes estilos: cortes dinâmicos para reels, institucionais e ficção.',
        ],
        trilhas: [
          '1. Cursos livres de Linguagem Cinematográfica e Edição',
          '2. Formação em softwares profissionais (Premiere, DaVinci, After)',
          '3. Prática intensiva com material bruto de curtas e publicidade',
          '4. Showreel profissional e captação ativa de clientes',
        ],
      },
      Arquitetura: {
        tools: ['AutoCAD', 'SketchUp', 'Revit / BIM', 'V-Ray / Lumion', 'Photoshop'],
        pros: [
          'Profissão que materializa sonhos e transforma diretamente a qualidade de vida das pessoas',
          'Alta valorização de projetos autorais e detalhamento executivo impecável',
          'Múltiplas frentes de atuação: reformas residenciais, comerciais, interiores e paisagismo',
          'Possibilidade de estruturar escritório próprio com remuneração por metro quadrado',
        ],
        cons: [
          'Responsabilidade técnica civil elevada sobre obras, prazos e custos executivos',
          'Gestão de múltiplos fornecedores, pedreiros e marcenarias simultaneamente',
          'Exigência de conciliar anseios estéticos dos clientes com seus orçamentos reais',
        ],
        entryTips: [
          'Monte um portfólio visual com renders fotorrealistas acompanhados das respectivas plantas executivas.',
          'Acompanhe reformas reais para entender as dores práticas de obra e detalhamento de marcenaria.',
          'Capriche na apresentação de projetos com pranchas limpas, moodboards e planilhas orçamentárias.',
        ],
        trilhas: [
          '1. Cursos de Desenho Técnico e Normas de Ergonomia',
          '2. Domínio de ferramentas 2D e modelagem 3D (AutoCAD, SketchUp, BIM)',
          '3. Especialização em Renderização Fotorrealista e Luminotécnica',
          '4. Portfólio de projetos autorais e assessoria prática de obras',
        ],
      },
      Moda: {
        tools: ['Adobe Illustrator', 'Photoshop', 'CLO 3D', 'Audaces', 'Notion'],
        pros: [
          'Indústria expressiva e vibrante conectada à cultura, identidade e arte contemporânea',
          'Mercado amplo desde confecções de atacado até alta-costura e marcas autorais sustentáveis',
          'Sensação gratificante de ver pessoas vestindo e expressando personalidade com suas peças',
          'Crescimento da modelagem digital e de marcas nativas digitais (DNVBs)',
        ],
        cons: [
          'Sazonalidade das estações exigindo planejamento antecipado de 6 a 12 meses',
          'Pressão por inovação constante aliada a custos rígidos de matéria-prima e corte',
          'Início de carreira frequentemente requer dedicação como assistente de produção ou estilo',
        ],
        entryTips: [
          'Desenvolva uma mini-coleção autoral completa com moodboard, cartela de cores, croquis e fichas técnicas.',
          'Conheça a fundo tipos de tecidos, caimentos, aviamentos e processos de costura básica.',
          'Acompanhe tendências globais no WGSN ou Pinterest e traduza para a realidade comercial brasileira.',
        ],
        trilhas: [
          '1. História da Moda, Teoria das Cores e Desenho de Croquis',
          '2. Modelagem Plana, Moulage e Fichas Técnicas de Confecção',
          '3. Ferramentas Digitais de Moda (Illustrator, CLO 3D) e Sustentabilidade',
          '4. Criação de cápsula autoral e portfólio comercial',
        ],
      },
      Música: {
        tools: [
          'Ableton Live',
          'FL Studio',
          'Pro Tools',
          'Logic Pro',
          'DistroKid / Spotify for Artists',
        ],
        pros: [
          'Conexão emocional profunda com o público e pura paixão artística',
          'Possibilidade de monetizar faixas com royalties perpétuos em plataformas de streaming global',
          'Demanda constante por trilhas para publicidade, cinema, podcasts e criadores de conteúdo',
          'Acesso democratizado a home studios de altíssima qualidade sem necessidade de grandes gravadoras',
        ],
        cons: [
          'Renda variável e dependente de lançamentos consistentes ou agenda de apresentações/gravações',
          'Mercado saturado que exige conhecimento de marketing musical além da excelência sonora',
          'Exigência de afinação acústica e treino auditivo contínuo para mixagens competitivas',
        ],
        entryTips: [
          'Lance músicas ou beats instrumentais autorais com frequência em plataformas digitais para criar catálogo.',
          'Domine um DAW de referência (Ableton, FL ou Logic) até conseguir produzir faixas completas em poucas horas.',
          'Faça collabs com outros produtores e cantores para expandir seu público e repertório.',
        ],
        trilhas: [
          '1. Teoria Musical Básica, Harmonia e Ritmo',
          '2. Produção Musical em DAWs, Gravação e Instrumentos Virtuais',
          '3. Técnicas Avançadas de Mixagem, Masterização e Sound Design',
          '4. Lançamento digital, distribuição independente e marketing artístico',
        ],
      },
      'Escrita Criativa': {
        tools: ['Google Docs', 'Notion', 'Scrivener', 'Hemingway App', 'WordPress'],
        pros: [
          'Trabalho com autonomia total de localização e flexibilidade de horários',
          'Construção de repertório intelectual rico e comunicação clara de ideias marcantes',
          'Oportunidades em editoras, estúdios de games, roteiro audiovisual e marketing de conteúdo',
          'Poder transformador de inspirar pessoas e moldar narrativas culturais',
        ],
        cons: [
          'Necessidade de lidar com bloqueios criativos e prazos editoriais rígidos',
          'Mercado editorial tradicional com margens de royalties modestas para iniciantes',
          'Exigência de autodisciplina diária para sentar e escrever sem supervisão externa',
        ],
        entryTips: [
          'Mantenha uma rotina diária de escrita (mesmo 500 palavras por dia) e publique em blogs ou newsletter.',
          'Participe de concursos literários, antologias ou escreva para plataformas online como Medium e Substack.',
          'Leia vorazmente em múltiplos gêneros analisando a estrutura de ritmo, diálogos e personagens.',
        ],
        trilhas: [
          '1. Fundamentos de Estrutura Narrativa, Arcos e Voz Autoral',
          '2. Oficina de Escrita e Técnicas de Diálogos e Descrições',
          '3. Revisão Textual, Mercado Editorial e Auto-publicação Digital',
          '4. Coletânea de contos, roteiros ou artigos e lançamento de projeto autoral',
        ],
      },
      Produção: {
        tools: [
          'Google Sheets / Excel',
          'Trello / Asana',
          'Notion',
          'Sympla / Eventbrite',
          'Slack',
        ],
        pros: [
          'Papel indispensável: o produtor é quem viabiliza e concretiza qualquer grande ideia artística',
          'Rede de relacionamentos riquíssima com artistas, diretores, técnicos e patrocinadores',
          'Remuneração expressiva em eventos de grande porte, festivais e produções executivas',
          'Rotina estimulante onde cada projeto é único, desafiador e repleto de novidades',
        ],
        cons: [
          'Carga de estresse e pressão de prazos alta, especialmente nos dias de gravação ou evento ao vivo',
          'Rotina de horários flexíveis que inclui finais de semana, viagens e noites em produção',
          'Necessidade de resolver crises e imprevistos com rapidez sem perder a compostura',
        ],
        entryTips: [
          'Comece como assistente de produção em pequenos eventos ou gravações para absorver a rotina de set.',
          'Desenvolva planilhas orçamentárias impecáveis com fórmulas claras e planos de contingência financeira.',
          'Treine comunicação assertiva por rádio e telefone e antecipe riscos antes que se tornem problemas.',
        ],
        trilhas: [
          '1. Planejamento Orçamentário e Cronogramas de Produção',
          '2. Legislação, Leis de Incentivo, Contratos e Alvarás',
          '3. Logística de Bastidores, Técnica de Som/Luz e Segurança',
          '4. Produção Executiva completa de eventos e obras audiovisuais',
        ],
      },
    }

    // 3. Processar cada carreira existente e fazer o backfill
    const allCareers = app.findRecordsByFilter('careers', '', 'name', 0, 0)

    for (let i = 0; i < allCareers.length; i++) {
      const rec = allCareers[i]
      const name = rec.getString('name')
      const area = rec.getString('area')
      const level = rec.getString('level')
      const description = rec.getString('description')
      const emoji = rec.getString('emoji') || '💼'

      let detailsObj = {}
      try {
        const rawDet = rec.get('details')
        if (typeof rawDet === 'object' && rawDet !== null) {
          detailsObj = rawDet
        } else if (typeof rawDet === 'string' && rawDet.trim().startsWith('{')) {
          detailsObj = JSON.parse(rawDet)
        }
      } catch (_) {
        detailsObj = {}
      }

      const areaCtx = AREA_CONTEXTS[area] || AREA_CONTEXTS.Tecnologia

      // A. "Sobre a carreira"
      const existingAbout = rec.getString('about_text')
      const aboutText =
        existingAbout && existingAbout.length > 30
          ? existingAbout
          : `${description} Na prática, o profissional de ${name} atua em projetos das indústrias criativas na área de ${area}, combinando repertório técnico e visão de negócio. É uma função com entrada em nível ${level.toLowerCase()} e evolução rápida para quem constrói portfólio consistente.`

      // B. "Um dia na vida de um(a) [profissão]"
      const existingDay = rec.getString('day_in_the_life')
      const dayInTheLife =
        existingDay && existingDay.length > 30
          ? existingDay
          : `O dia a dia de um(a) ${name} inclui alinhamento inicial de briefing e prioridades com a equipe, execução focada das entregas centrais de ${name.toLowerCase()}, revisões técnicas com o time ou cliente e acompanhamento dos resultados do projeto.`

      // C. Pontos positivos
      const existingPros = rec.get('pros')
      const prosList =
        Array.isArray(existingPros) && existingPros.length > 0
          ? existingPros
          : [
              'Trabalho criativo, desafiador e com forte impacto prático',
              'Possibilidade de atuação remota ou híbrida em múltiplos mercados',
              'Demanda crescente no mercado e valorização de profissionais qualificados',
              'Evolução de carreira acelerada com foco em portfólio e projetos reais',
            ]

      // D. Pontos de atenção / desafios
      const existingCons = rec.get('cons')
      const consList =
        Array.isArray(existingCons) && existingCons.length > 0
          ? existingCons
          : [
              'Prazos dinâmicos e gerenciamento de demandas simultâneas',
              'Necessidade de aprendizado e atualização contínua de competências',
              'Renda variável ou maior exigência de comprovação no início da jornada',
            ]

      // E. Dicas de entrada
      const existingTips = rec.get('entry_tips')
      let tipsList = []
      if (Array.isArray(existingTips) && existingTips.length > 0) {
        tipsList = existingTips
      } else if (detailsObj.entry_level_advice) {
        tipsList = [detailsObj.entry_level_advice, areaCtx.entryTips[0], areaCtx.entryTips[1]]
      } else {
        tipsList = areaCtx.entryTips
      }

      // F. Ferramentas do dia a dia
      const existingTools = rec.get('tools')
      let toolsList = []
      if (Array.isArray(existingTools) && existingTools.length > 0) {
        toolsList = existingTools
      } else if (
        Array.isArray(detailsObj.tools_and_technologies) &&
        detailsObj.tools_and_technologies.length > 0
      ) {
        toolsList = detailsObj.tools_and_technologies
      } else {
        toolsList = areaCtx.tools
      }

      // G. Timeline / progressão de cargos
      const existingTimeline = rec.get('career_timeline')
      let timelineList = []
      if (Array.isArray(existingTimeline) && existingTimeline.length > 0) {
        timelineList = existingTimeline
      } else if (Array.isArray(detailsObj.career_paths) && detailsObj.career_paths.length > 0) {
        timelineList = detailsObj.career_paths
      } else if (level === 'Iniciante') {
        timelineList = [
          `Estagiário / Assistente de ${name}`,
          `${name} Júnior`,
          `${name} Pleno`,
          `${name} Sênior / Especialista`,
        ]
      } else if (level === 'Intermediário') {
        timelineList = [
          `${name} Júnior`,
          `${name} Pleno`,
          `${name} Sênior`,
          `Líder Técnico / Coordenador de ${area}`,
        ]
      } else {
        timelineList = [
          `${name} Pleno`,
          `${name} Sênior`,
          `Especialista / Principal ${name}`,
          `Diretor Criativo / Head de ${area}`,
        ]
      }

      // H. Potencial de crescimento
      const existingGrowth = rec.getString('growth_potential')
      const growthPotential =
        existingGrowth && existingGrowth.length > 20
          ? existingGrowth
          : `Com experiência e consistência nas entregas, o profissional de ${name} pode evoluir para posições de liderança técnica, gestão de projetos multidisciplinares ou atuação autônoma de alto ticket na área de ${area}.`

      // I. Trilhas de formação em details.learning_tracks se vazio
      if (!Array.isArray(detailsObj.learning_tracks) || detailsObj.learning_tracks.length === 0) {
        detailsObj.learning_tracks = areaCtx.trilhas.map((t, idx) => ({
          title: t,
          description: `Etapa fundamental na formação de ${name} dentro da indústria de ${area}.`,
          level: idx === 0 ? 'Iniciante' : idx === 1 ? 'Intermediário' : 'Avançado',
          duration: `${30 + idx * 20} horas`,
        }))
      }

      // Atualizar no record
      rec.set('about_text', aboutText)
      rec.set('day_in_the_life', dayInTheLife)
      rec.set('pros', prosList)
      rec.set('cons', consList)
      rec.set('entry_tips', tipsList)
      rec.set('tools', toolsList)
      rec.set('career_timeline', timelineList)
      rec.set('growth_potential', growthPotential)
      rec.set('details', detailsObj)

      app.save(rec)
    }
  },
  (app) => {
    // Reverter não destrutivo
  },
)
