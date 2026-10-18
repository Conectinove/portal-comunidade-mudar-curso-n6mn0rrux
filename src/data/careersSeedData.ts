import type { CareerRecord } from '@/services/careers'

export interface InitialCareerSeed {
  name: string
  slug: string
  area:
    | 'Arquitetura'
    | 'Audiovisual'
    | 'Design'
    | 'Escrita Criativa'
    | 'Games'
    | 'Marketing Digital'
    | 'Moda'
    | 'Música'
    | 'Produção'
    | 'Tecnologia'
  emoji: string
  description: string
  salary_min: number
  salary_max: number
  salary_display: string
  level: 'Iniciante' | 'Intermediário' | 'Sênior'
  skills: string[]
  featured: boolean
  related_count: number
  details: {
    summary: string
    what_they_do: string
    why_it_matters: string
    salary_context: string
    key_responsibilities: string[]
    essential_skills: string[]
    soft_skills: string[]
    tools_and_technologies: string[]
    learning_tracks: {
      title: string
      description: string
      level: string
      duration: string
    }[]
    suggested_courses: {
      title: string
      slug: string
      tag?: string
    }[]
    market_trends: string
    career_paths: string[]
    entry_level_advice: string
  }
  about_text?: string
  day_in_the_life?: string
  pros?: string[]
  cons?: string[]
  entry_tips?: string[]
  tools?: string[]
  career_timeline?: string[]
  growth_potential?: string
}

export const INITIAL_CAREERS_DATA: InitialCareerSeed[] = [
  // 1. Tecnologia
  {
    name: 'Engenheiro de IA Aplicada',
    slug: 'engenheiro-de-ia-aplicada',
    area: 'Tecnologia',
    emoji: '💻',
    description: 'Implementa assistentes, agentes e automações com modelos de linguagem.',
    salary_min: 6000,
    salary_max: 25000,
    salary_display: 'R$ 6.000 - R$ 25.000',
    level: 'Sênior',
    skills: ['Prompt engineering', 'RAG', 'Avaliação de modelos', 'Python', 'LangChain'],
    featured: true,
    related_count: 22,
    details: {
      summary:
        'Profissional responsável por desenhar, integrar e implantar soluções inteligentes baseadas em IA generativa e modelos de linguagem no ambiente produtivo.',
      what_they_do:
        'Na prática, o profissional de Engenheiro de IA Aplicada atua em projetos das indústrias criativas na área de Tecnologia, combinando repertório técnico e visão de negócio para arquitetar agentes autônomos, pipelines RAG e automações que transformam a rotina de empresas.',
      why_it_matters:
        'A inteligência artificial aplicada é a maior alavanca de produtividade do século, reduzindo custos operacionais e viabilizando novas experiências para produtos digitais.',
      salary_context:
        'A remuneração varia de R$ 6.000 para perfis em transição consolidada até R$ 25.000+ em posições sênior ou de liderança técnica em produtos com escala internacional.',
      key_responsibilities: [
        'Projetar arquiteturas RAG (Retrieval-Augmented Generation) integradas a bancos de vetores',
        'Construir e orquestrar múltiplos agentes de IA para tarefas cognitivas complexas',
        'Desenvolver métricas de avaliação contínua de respostas e mitigação de alucinações',
        'Integrar APIs de LLMs comerciais e modelos open-source em infraestruturas escaláveis',
      ],
      essential_skills: [
        'Prompt Engineering Avançado',
        'RAG & Vector Databases',
        'Python & APIs REST',
        'Model Fine-tuning',
        'Observabilidade & Custo de Tokens',
      ],
      soft_skills: [
        'Resolução de problemas complexos',
        'Curiosidade investigativa',
        'Comunicação multidisciplinar',
        'Pensamento ético e segurança',
      ],
      tools_and_technologies: [
        'Python',
        'LangChain',
        'LlamaIndex',
        'OpenAI/Anthropic APIs',
        'ChromaDB/Pinecone',
        'Docker',
      ],
      learning_tracks: [
        {
          title: 'Trilha de Fundamentos em IA & Python',
          description:
            'Base sólida de manipulação de dados, scripts de automação e consumo de APIs inteligentes.',
          level: 'Iniciante',
          duration: '60 horas',
        },
        {
          title: 'Trilha de Agentes & Engenharia de RAG',
          description:
            'Arquiteturas avançadas de recuperação com embeddings, rerankers e memória persistente.',
          level: 'Avançado',
          duration: '90 horas',
        },
      ],
      suggested_courses: [
        { title: 'Python para Data Science', slug: 'python-para-data-science', tag: 'Recomendado' },
        { title: 'MagicAuthor — Introdução à IA', slug: 'magicauthor-introducao', tag: 'Destaque' },
      ],
      market_trends:
        'Alta demanda impulsionada por empresas que querem sair de protótipos de IA e colocar ferramentas confiáveis e seguras na mão de seus clientes.',
      career_paths: [
        'Engenheiro de Software',
        'Engenheiro de IA Aplicada',
        'Staff AI Engineer',
        'Head de Inteligência Artificial',
      ],
      entry_level_advice:
        'Comece criando agentes funcionais com APIs públicas, documentando no GitHub com demonstrações reais de RAG e avaliações empíricas.',
    },
  },
  {
    name: 'Desenvolvedor Front-end',
    slug: 'desenvolvedor-front-end',
    area: 'Tecnologia',
    emoji: '💻',
    description: 'Desenvolve interfaces web interativas e responsivas para sites e aplicações.',
    salary_min: 3000,
    salary_max: 15000,
    salary_display: 'R$ 3.000 - R$ 15.000',
    level: 'Iniciante',
    skills: ['HTML/CSS', 'JavaScript', 'React', 'TypeScript', 'Tailwind CSS'],
    featured: true,
    related_count: 22,
    details: {
      summary:
        'Especialista na criação de interfaces visuais limpas, dinâmicas e acessíveis que encantam os usuários finais.',
      what_they_do:
        'Traduz layouts e requisitos visuais em código limpo, componentizado e performático, conectando interfaces aos backends via APIs.',
      why_it_matters:
        'O front-end é o ponto direto de contato entre as pessoas e os produtos digitais: velocidade, acessibilidade e beleza definem o sucesso de qualquer aplicação.',
      salary_context:
        'Iniciantes começam entre R$ 3.000 e R$ 4.500, atingindo R$ 15.000+ com maestria em ecossistemas modernos como React, Next.js e TypeScript.',
      key_responsibilities: [
        'Construir componentes reutilizáveis e sistemas de design (Design Systems)',
        'Otimizar performance de carregamento, SEO técnico e Core Web Vitals',
        'Garantir conformidade com diretrizes de acessibilidade web (WCAG)',
        'Consumir dados de APIs RESTful e WebSockets em tempo real',
      ],
      essential_skills: [
        'JavaScript Moderno (ES6+)',
        'React & Hooks',
        'TypeScript',
        'CSS Flexbox/Grid & Tailwind',
        'Git & CI/CD',
      ],
      soft_skills: [
        'Atenção aos detalhes estéticos',
        'Empatia com o usuário',
        'Colaboração com designers',
        'Organização de código',
      ],
      tools_and_technologies: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Figma', 'Next.js'],
      learning_tracks: [
        {
          title: 'Trilha Web Fundamentals',
          description: 'HTML semântico, CSS moderno, lógica em JS e responsividade fluida.',
          level: 'Iniciante',
          duration: '50 horas',
        },
        {
          title: 'Trilha React Master',
          description: 'Componentização avançada, gerenciamento de estado e deploy na nuvem.',
          level: 'Intermediário',
          duration: '80 horas',
        },
      ],
      suggested_courses: [
        {
          title: 'Informática Essencial & Lógica Web',
          slug: 'informatica-essencial',
          tag: 'Básico',
        },
        {
          title: 'Desenvolvimento Front-end Moderno',
          slug: 'desenvolvimento-front-end',
          tag: 'Completo',
        },
      ],
      market_trends:
        'Crescimento de micro-frontends, Server Components e interfaces ricas com animações sutis e interações assistidas por IA.',
      career_paths: [
        'Desenvolvedor Front-end Júnior',
        'Pleno',
        'Sênior',
        'Especialista em Design System / Tech Lead',
      ],
      entry_level_advice:
        'Construa 3 projetos práticos completos de ponta a ponta (com design responsivo e deploy no ar) para montar seu portfólio inicial.',
    },
  },
  {
    name: 'Game Designer',
    slug: 'game-designer',
    area: 'Games',
    emoji: '🎮',
    description: 'Cria mecânicas, sistemas e experiências de jogos digitais.',
    salary_min: 3000,
    salary_max: 12000,
    salary_display: 'R$ 3.000 - R$ 12.000',
    level: 'Intermediário',
    skills: ['Design de mecânicas', 'Balanceamento', 'Narrativa interativa', 'Documentação GDD'],
    featured: true,
    related_count: 20,
    details: {
      summary:
        'Profissional que concebe a alma do jogo: regras, dinâmicas, progressão e o sentimento de diversão proporcionado ao jogador.',
      what_they_do:
        'Escreve os documentos de design de jogo (GDD), projeta curvas de dificuldade, balanceia economias in-game e testa mecânicas repetidamente para garantir o flow.',
      why_it_matters:
        'Sem um bom Game Designer, mesmo jogos visualmente deslumbrantes se tornam monótonos ou frustrantes.',
      salary_context:
        'De R$ 3.000 em estúdios indies até R$ 12.000+ em grandes produtoras de jogos móveis ou consoles.',
      key_responsibilities: [
        'Criar protótipos de mecânicas essenciais (core loop)',
        'Estruturar o Game Design Document (GDD) detalhado',
        'Balancear tabelas numéricas de atributos, moedas e itens',
        'Conduzir testes de usabilidade e sessões de playtest',
      ],
      essential_skills: [
        'Matemática de Balanceamento',
        'Storytelling Interativo',
        'Psicologia do Jogador',
        'Prototipagem Rápida',
      ],
      soft_skills: [
        'Paciência em iteração',
        'Capacidade de ouvir feedback',
        'Visão holística de produto',
      ],
      tools_and_technologies: [
        'Unity',
        'Unreal Engine',
        'Google Sheets / Excel',
        'Notion / Miro',
        'Twine',
      ],
      learning_tracks: [
        {
          title: 'Fundamentos de Game Design',
          description: 'Core loop, dinâmicas lúdicas e criação do primeiro GDD.',
          level: 'Iniciante',
          duration: '40 horas',
        },
        {
          title: 'Economia e Balanceamento In-Game',
          description: 'Matemática de progressão, monetização ética e retenção.',
          level: 'Intermediário',
          duration: '60 horas',
        },
      ],
      suggested_courses: [
        { title: 'Game Design na Prática', slug: 'game-design-pratica', tag: 'Essencial' },
      ],
      market_trends:
        'Foco massivo em jogos móveis casuais/híbridos, live-ops contínuos e experiências imersivas multiplataforma.',
      career_paths: [
        'Game Designer Júnior',
        'Systems Designer',
        'Lead Game Designer',
        'Diretor Criativo',
      ],
      entry_level_advice:
        'Participe de Game Jams (como a Ludum Dare ou Global Game Jam) para publicar pequenos jogos rápidos e testar ideias no calor do momento.',
    },
  },
  {
    name: 'UX Designer',
    slug: 'ux-designer',
    area: 'Design',
    emoji: '🎨',
    description:
      'Projeta experiências digitais centradas no usuário, desde pesquisa até prototipagem.',
    salary_min: 4000,
    salary_max: 15000,
    salary_display: 'R$ 4.000 - R$ 15.000',
    level: 'Intermediário',
    skills: [
      'Pesquisa com usuários',
      'Arquitetura de informação',
      'Wireframing',
      'Testes de usabilidade',
    ],
    featured: true,
    related_count: 20,
    details: {
      summary:
        'Responsável por investigar dores dos clientes, mapear jornadas de uso e criar soluções funcionais e intuitivas.',
      what_they_do:
        'Conduz entrevistas qualitativas, desenha fluxos de navegação, cria wireframes de baixa e alta fidelidade e valida hipóteses através de testes com usuários reais.',
      why_it_matters:
        'Produtos fáceis de usar retêm clientes, aumentam conversão e diminuem custos de suporte e retrabalho.',
      salary_context:
        'Iniciando em R$ 4.000 e podendo superar R$ 15.000 em empresas maduras que colocam a experiência do cliente no centro de seu modelo de negócio.',
      key_responsibilities: [
        'Conduzir pesquisas quantitativas e qualitativas com clientes',
        'Mapear mapas de empatia, personas e jornadas do usuário',
        'Construir wireframes e protótipos navegáveis',
        'Analisar mapas de calor e métricas comportamentais (hotjar, GA4)',
      ],
      essential_skills: [
        'Pesquisa UX (Discovery)',
        'Arquitetura de Informação',
        'Design Thinking',
        'Métricas de Usabilidade (SUS, NPS)',
      ],
      soft_skills: [
        'Empatia profunda',
        'Capacidade de escuta ativa',
        'Comunicação persuasiva',
        'Negociação com produto',
      ],
      tools_and_technologies: ['Figma', 'Miro / FigJam', 'Maze', 'Notion', 'Hotjar'],
      learning_tracks: [
        {
          title: 'Trilha UX Research & Discovery',
          description: 'Entrevistas, personas, benchmarks e hipóteses de solução.',
          level: 'Iniciante',
          duration: '45 horas',
        },
        {
          title: 'Trilha Prototipagem & Validação',
          description: 'Construção de fluxos complexos e condução de testes de usabilidade.',
          level: 'Intermediário',
          duration: '60 horas',
        },
      ],
      suggested_courses: [{ title: 'UX/UI Design Moderno', slug: 'ux-ui-design', tag: 'Destaque' }],
      market_trends:
        'Integração de testes auxiliados por inteligência artificial e design focado em acessibilidade para múltiplos dispositivos.',
      career_paths: ['UX Researcher', 'Product Designer', 'Lead UX', 'Head of Design'],
      entry_level_advice:
        'Documente seus estudos de caso mostrando não apenas a tela final bonita, mas o processo de pesquisa e as decisões tomadas.',
    },
  },
  {
    name: 'Desenvolvedor Full-stack',
    slug: 'desenvolvedor-full-stack',
    area: 'Tecnologia',
    emoji: '💻',
    description: 'Atua nas pontas do produto, do banco de dados à interface.',
    salary_min: 4500,
    salary_max: 20000,
    salary_display: 'R$ 4.500 - R$ 20.000',
    level: 'Intermediário',
    skills: ['Front-end', 'Back-end', 'Arquitetura', 'Bancos de dados', 'APIs REST'],
    featured: true,
    related_count: 22,
    details: {
      summary:
        'Desenvolvedor versátil capaz de entregar funcionalidades completas de um produto digital.',
      what_they_do:
        'Modela bancos de dados, cria endpoints em back-ends seguros e integra com interfaces no front-end, garantindo coerência em todas as camadas.',
      why_it_matters:
        'Agiliza a entrega de MVPs e a resolução rápida de problemas de ponta a ponta sem silos organizacionais.',
      salary_context:
        'Varia entre R$ 4.500 (pleno inicial) e R$ 20.000+ em projetos com alta complexidade arquitetural.',
      key_responsibilities: [
        'Construir APIs robustas e escaláveis',
        'Modelar esquemas relacionais (Postgres/SQLite) e não relacionais',
        'Desenvolver telas responsivas e componentes de front-end',
        'Configurar deploy contínuo (CI/CD) e monitoramento básico',
      ],
      essential_skills: [
        'JavaScript/TypeScript',
        'Node.js ou Python',
        'React ou Vue',
        'SQL & Migrações',
        'Docker & Deploy',
      ],
      soft_skills: ['Pragmatismo', 'Autonomia', 'Visão 360 do negócio', 'Resiliência'],
      tools_and_technologies: [
        'TypeScript',
        'Node.js',
        'React',
        'PocketBase / PostgreSQL',
        'Docker',
        'Tailwind',
      ],
      learning_tracks: [
        {
          title: 'Trilha Full-Stack JavaScript',
          description: 'Domine a stack completa com JS/TS da modelagem ao cliente.',
          level: 'Intermediário',
          duration: '110 horas',
        },
      ],
      suggested_courses: [
        { title: 'Desenvolvimento Web Completo', slug: 'desenvolvimento-web-completo' },
      ],
      market_trends:
        'Adoção de arquiteturas Serverless, microsserviços bem delimitados e orquestração ágil com IA em assistentes de código.',
      career_paths: ['Full-stack Júnior', 'Pleno', 'Sênior', 'Arquiteto de Software'],
      entry_level_advice:
        'Construa um SaaS mínimo viável com login, pagamento e banco de dados real para provar domínio em todas as camadas.',
    },
  },
  {
    name: 'Product Manager',
    slug: 'product-manager',
    area: 'Tecnologia',
    emoji: '💻',
    description: 'Define o que construir, para quem e por quê, com base em dados e usuários.',
    salary_min: 6000,
    salary_max: 25000,
    salary_display: 'R$ 6.000 - R$ 25.000',
    level: 'Sênior',
    skills: ['Discovery', 'Priorização', 'Métricas', 'Roadmaps', 'Stakeholder Management'],
    featured: true,
    related_count: 22,
    details: {
      summary:
        'Líder estratégico que alinha tecnologia, negócios e experiência do usuário para maximizar o impacto do produto.',
      what_they_do:
        'Define a visão do produto, prioriza o backlog com base em valor de negócio, define métricas de sucesso (KPIs e OKRs) e lidera times multidisciplinares sem autoridade hierárquica.',
      why_it_matters:
        'Garante que os times não gastem meses construindo algo que ninguém quer ou vai pagar para usar.',
      salary_context:
        'De R$ 6.000 em produtos iniciais a R$ 25.000+ em posições estratégicas de Group Product Manager ou Head de Produto.',
      key_responsibilities: [
        'Construir e comunicar o roadmap de evolução do produto',
        'Priorizar demandas utilizando frameworks como RICE ou MoSCoW',
        'Analisar métricas de funil, retenção e monetização',
        'Facilitar rituais de alinhamento com engenharia e design',
      ],
      essential_skills: [
        'Product Discovery',
        'Análise de Dados & SQL',
        'Frameworks de Priorização',
        'Gestão Ágil (Scrum/Kanban)',
      ],
      soft_skills: [
        'Liderança por influência',
        'Comunicação cristalina',
        'Tomada de decisão sob incerteza',
        'Pensamento estratégico',
      ],
      tools_and_technologies: ['Jira / Linear', 'Amplitude / Mixpanel', 'Miro', 'Notion', 'SQL'],
      learning_tracks: [
        {
          title: 'Fundamentos de Gestão de Produtos',
          description: 'Visão holística, discovery, métricas de adoção e lançamento de produtos.',
          level: 'Intermediário',
          duration: '60 horas',
        },
      ],
      suggested_courses: [{ title: 'Gestão Empresarial & Produto', slug: 'gestao-empresarial' }],
      market_trends:
        'Foco em produtos orientados a dados (Data-Driven), inteligência de produto automatizada e Product-Led Growth (PLG).',
      career_paths: ['Associate PM', 'Product Manager', 'Senior PM', 'Group PM / VP of Product'],
      entry_level_advice:
        'Aprenda a analisar dados reais de conversão e faça estudos de caso analisando melhorias possíveis em apps que você já usa no dia a dia.',
    },
  },
  {
    name: 'Redator de Conteúdo',
    slug: 'redator-de-conteudo',
    area: 'Escrita Criativa',
    emoji: '✍️',
    description: 'Escreve artigos, materiais ricos e conteúdos para marcas.',
    salary_min: 1800,
    salary_max: 9000,
    salary_display: 'R$ 1.800 - R$ 9.000',
    level: 'Iniciante',
    skills: ['Redação', 'Pesquisa', 'SEO', 'Revisão', 'Storytelling'],
    featured: true,
    related_count: 21,
    details: {
      summary:
        'Profissional das palavras focado em educar, entreter e conectar audiências às marcas através de textos envolventes.',
      what_they_do:
        'Pesquisa temas complexos e os traduz em artigos didáticos, e-books, newsletters e posts educativos otimizados para motores de busca.',
      why_it_matters:
        'Conteúdo de alta qualidade constrói autoridade para empresas, atrai tráfego orgânico recorrente e qualifica potenciais clientes.',
      salary_context:
        'Inicia em R$ 1.800 no formato júnior/freelance e chega a R$ 9.000 para redatores especializados em nichos técnicos ou líderes editoriais.',
      key_responsibilities: [
        'Escrever artigos aprofundados com foco em SEO on-page',
        'Pesquisar palavras-chave e intenção de busca dos usuários',
        'Produzir roteiros, materiais ricos e newsletters',
        'Revisar conteúdos garantindo voz e tom da marca',
      ],
      essential_skills: [
        'Gramática Impecável',
        'Técnicas de SEO On-page',
        'Pesquisa Aprofundada',
        'Copywriting Básico',
      ],
      soft_skills: ['Curiosidade insaciável', 'Disciplina para prazos', 'Capacidade de síntese'],
      tools_and_technologies: [
        'Google Docs',
        'Surfer SEO / Semrush',
        'WordPress',
        'Grammarly / LanguageTool',
      ],
      learning_tracks: [
        {
          title: 'Trilha de Escrita Profissional & SEO',
          description:
            'Técnicas de estruturação de texto, pesquisa de palavras-chave e escaneabilidade.',
          level: 'Iniciante',
          duration: '40 horas',
        },
      ],
      suggested_courses: [{ title: 'Redação 1000 — Escrita Estruturada', slug: 'redacao-1000' }],
      market_trends:
        'Combinação de IA como copiloto de pesquisa e rascunho com o toque humano indispensável de experiência real e storytelling.',
      career_paths: [
        'Redator Júnior',
        'Content Specialist',
        'Editor de Conteúdo',
        'Content Strategist',
      ],
      entry_level_advice:
        'Mantenha um blog no Medium ou Substack com textos bem estruturados para demonstrar sua capacidade de prender a atenção do leitor.',
    },
  },
  {
    name: 'Produtor Musical',
    slug: 'produtor-musical',
    area: 'Música',
    emoji: '🎵',
    description: 'Produz, arranja e finaliza músicas com artistas e projetos musicais.',
    salary_min: 1500,
    salary_max: 20000,
    salary_display: 'R$ 1.500 - R$ 20.000',
    level: 'Iniciante',
    skills: ['Teoria musical', 'Arranjo', 'Mixagem', 'Gravação', 'DAWs'],
    featured: true,
    related_count: 7,
    details: {
      summary:
        'Mente criativa e técnica que orienta a concepção de uma faixa musical desde os acordes iniciais até o produto final pronto para as plataformas de streaming.',
      what_they_do:
        'Guia os artistas em estúdio, escolhe timbres, desenha arranjos instrumentais, orienta a afinação e comanda a gravação e mixagem da obra.',
      why_it_matters:
        'A produção musical transforma uma ideia crua de melodia em um fonograma impactante capaz de emocionar e se destacar nos algoritmos.',
      salary_context:
        'De R$ 1.500 em estúdios locais ou produções caseiras até R$ 20.000+ em projetos com artistas consagrados ou trilhas comerciais.',
      key_responsibilities: [
        'Compor e programar arranjos harmônicos e rítmicos',
        'Operar estações de áudio digital (DAWs) e plugins',
        'Direcionar artistas e cantores durante sessões de gravação',
        'Equilibrar timbres, equalização e dinâmica na mixagem',
      ],
      essential_skills: [
        'Teoria Musical & Percepção',
        'Operação de DAWs',
        'Gravação de Áudio & Microfonação',
        'Mixagem & Arranjo',
      ],
      soft_skills: ['Sensibilidade artística', 'Paciência no estúdio', 'Visão de mercado'],
      tools_and_technologies: [
        'Ableton Live',
        'Logic Pro',
        'FL Studio',
        'Pro Tools',
        'Plugins Waves / FabFilter',
      ],
      learning_tracks: [
        {
          title: 'Produção Musical do Zero ao Master',
          description: 'DAWs, síntese sonora, arranjos e gravação em home studio.',
          level: 'Iniciante',
          duration: '70 horas',
        },
      ],
      suggested_courses: [{ title: 'Produção Musical & Home Studio', slug: 'producao-musical' }],
      market_trends:
        'Popularização do Home Studio, produção independente para streaming e monetização via bibliotecas de trilhas sonoras.',
      career_paths: [
        'Beatmaker / Produtor Independente',
        'Produtor Musical',
        'Diretor Musical de Shows',
        'Head de Produção Fonográfica',
      ],
      entry_level_advice:
        'Produza faixas instrumentais autorais e publique no Spotify e YouTube para construir catálogo e ser descoberto por intérpretes.',
    },
  },
  {
    name: 'Estilista',
    slug: 'estilista',
    area: 'Moda',
    emoji: '👗',
    description: 'Cria coleções e peças, do conceito à modelagem final.',
    salary_min: 2500,
    salary_max: 15000,
    salary_display: 'R$ 2.500 - R$ 15.000',
    level: 'Intermediário',
    skills: ['Desenho de moda', 'Modelagem', 'Tendências', 'Ficha técnica', 'Textil'],
    featured: true,
    related_count: 17,
    details: {
      summary:
        'Profissional criativo que desenha roupas e acessórios traduzindo comportamentos, tendências e estética em coleções viáveis comercialmente.',
      what_they_do:
        'Pesquisa tendências de comportamento e moda, elabora croquis, define tecidos e cartelas de cores e acompanha a confecção das peças-piloto.',
      why_it_matters:
        'O estilista confere personalidade e desejo às marcas de vestuário, gerando valor agregado indispensável na indústria têxtil.',
      salary_context:
        'Começa em R$ 2.500 como assistente de estilo e atinge R$ 15.000+ na liderança de estilo de grandes confecções ou marcas autorais consolidadas.',
      key_responsibilities: [
        'Desenvolver painéis conceituais de tendência (moodboards)',
        'Desenhar croquis e desenhos técnicos detalhados',
        'Especificar aviamentos, tecidos e tabelas de medidas em fichas técnicas',
        'Aprovar peças-piloto e orientar corte e modelagem',
      ],
      essential_skills: [
        'Desenho Técnico de Moda',
        'História da Moda & Tendências',
        'Conhecimento Têxtil',
        'Fichas Técnicas',
      ],
      soft_skills: [
        'Criatividade expressiva',
        'Visão comercial e de custos',
        'Atenção ao acabamento',
      ],
      tools_and_technologies: ['Adobe Illustrator', 'Photoshop', 'CLO 3D', 'Audaces'],
      learning_tracks: [
        {
          title: 'Trilha Criação de Coleções & Estilo',
          description: 'Do conceito e croqui à montagem de fichas técnicas e produção.',
          level: 'Intermediário',
          duration: '60 horas',
        },
      ],
      suggested_courses: [{ title: 'Design & Criação de Moda', slug: 'design-moda' }],
      market_trends:
        'Modelagem 3D digital com simulação de tecidos, moda sustentável e produção sob demanda (slow fashion).',
      career_paths: [
        'Assistente de Estilo',
        'Estilista Pleno',
        'Estilista Sênior',
        'Diretor Criativo de Moda',
      ],
      entry_level_advice:
        'Crie uma mini-coleção autoral completa em portfólio digital incluindo moodboard, cartela de tecidos e fichas técnicas reais.',
    },
  },
  {
    name: 'Product Designer',
    slug: 'product-designer',
    area: 'Design',
    emoji: '🎨',
    description:
      'Conduz o design de produtos digitais do problema à solução, com foco em métricas.',
    salary_min: 6000,
    salary_max: 20000,
    salary_display: 'R$ 6.000 - R$ 20.000',
    level: 'Sênior',
    skills: ['Discovery', 'Design thinking', 'Métricas de produto', 'UI/UX', 'Design Systems'],
    featured: true,
    related_count: 20,
    details: {
      summary:
        'Designer com olhar estratégico de negócio que conecta estética impecável a resultados quantificáveis de engajamento e retenção.',
      what_they_do:
        'Atua junto ao Product Manager para mapear oportunidades, criar fluxos, desenhar interfaces refinadas e analisar o impacto pós-lançamento.',
      why_it_matters:
        'O design não é mero verniz estético: é como o produto se comporta, soluciona o problema e gera valor sustentável para a empresa.',
      salary_context:
        'De R$ 6.000 até R$ 20.000 em scale-ups e multinacionais que valorizam forte maturidade em design de produto.',
      key_responsibilities: [
        'Conduzir o processo de Design Thinking do discovery ao delivery',
        'Desenhar interfaces intuitivas e consistentes com o Design System',
        'Realizar testes rápidos de protótipos interativos com usuários',
        'Monitorar métricas de conversão e engajamento das telas criadas',
      ],
      essential_skills: [
        'UI & Visual Design Avançado',
        'UX Research & Métricas',
        'Arquitetura de Design Systems',
        'Compreensão de Código Básico',
      ],
      soft_skills: [
        'Pensamento holístico',
        'Colaboração estreita com engenharia',
        'Argumentação orientada a dados',
      ],
      tools_and_technologies: ['Figma', 'FigJam', 'Tokens Studio', 'Protopie', 'Jira'],
      learning_tracks: [
        {
          title: 'Product Design Estratégico',
          description:
            'De problemas complexos a soluções visuais escaláveis orientadas a negócios.',
          level: 'Avançado',
          duration: '85 horas',
        },
      ],
      suggested_courses: [{ title: 'UX/UI Design Moderno', slug: 'ux-ui-design' }],
      market_trends:
        'Design systems automatizados com IA, interfaces preditivas e forte integração de design tokens diretamente no repositório.',
      career_paths: [
        'Product Designer Pleno',
        'Senior Product Designer',
        'Staff Designer',
        'Head of Product Design',
      ],
      entry_level_advice:
        'Em seu portfólio, destaque os números: quanto sua solução aumentou a conversão ou quanto tempo poupou do usuário.',
    },
  },
  {
    name: 'Social Media Manager',
    slug: 'social-media-manager',
    area: 'Marketing Digital',
    emoji: '📱',
    description:
      'Gerencia a presença digital de marcas nas redes sociais, criando conteúdo e estratégia.',
    salary_min: 2000,
    salary_max: 7000,
    salary_display: 'R$ 2.000 - R$ 7.000',
    level: 'Iniciante',
    skills: [
      'Copywriting',
      'Estratégia de conteúdo',
      'Análise de métricas',
      'Gestão de comunidade',
    ],
    featured: true,
    related_count: 22,
    details: {
      summary:
        'Profissional que constrói relacionamentos duradouros e conversão através de canais sociais como Instagram, TikTok, LinkedIn e YouTube.',
      what_they_do:
        'Planeja calendários editoriais, escreve legendas persuasivas, orienta a criação de vídeos rápidos e analisa métricas de alcance e retenção.',
      why_it_matters:
        'As redes sociais são a vitrine mais visível e dinâmica de qualquer marca na atualidade.',
      salary_context:
        'De R$ 2.000 (júnior ou freelance local) até R$ 7.000 em marcas maiores ou agências com atuação nacional.',
      key_responsibilities: [
        'Desenvolver calendários editoriais alinhados aos objetivos da empresa',
        'Criar copys e roteiros para vídeos curtos (Reels/TikTok)',
        'Interagir com a comunidade e responder mensagens com tom humanizado',
        'Apresentar relatórios mensais de crescimento e ROI',
      ],
      essential_skills: [
        'Estratégia de Conteúdo',
        'Copywriting para Redes',
        'Edição Básica de Imagens e Vídeos',
        'Interpretação de Analytics',
      ],
      soft_skills: ['Agilidade e dinamismo', 'Senso estético apurado', 'Paciência no atendimento'],
      tools_and_technologies: ['Meta Business Suite', 'Canva', 'CapCut', 'Notion', 'Metricool'],
      learning_tracks: [
        {
          title: 'Gestão Profissional de Mídias Sociais',
          description: 'Estratégia de canais, planejamento de conteúdo e relatórios de métricas.',
          level: 'Iniciante',
          duration: '40 horas',
        },
      ],
      suggested_courses: [{ title: 'Marketing Digital & Mídias', slug: 'marketing-digital' }],
      market_trends:
        'Domínio de formatos de vídeo curto, marketing de comunidade e criadores como porta-vozes autênticos da marca.',
      career_paths: [
        'Social Media Júnior',
        'Pleno',
        'Coordenador de Mídias Sociais',
        'Head de Canais Digitais',
      ],
      entry_level_advice:
        'Mostre seu trabalho gerando resultados reais para uma marca voluntária ou para seu próprio perfil com cases documentados de engajamento.',
    },
  },
  {
    name: 'Gestor de Tráfego Pago',
    slug: 'gestor-de-trafego-pago',
    area: 'Marketing Digital',
    emoji: '📱',
    description: 'Planeja e otimiza campanhas de anúncios para gerar vendas e leads.',
    salary_min: 2500,
    salary_max: 15000,
    salary_display: 'R$ 2.500 - R$ 15.000',
    level: 'Intermediário',
    skills: ['Meta Ads', 'Google Ads', 'Análise de dados', 'Pixel & CAPI', 'Funil'],
    featured: true,
    related_count: 22,
    details: {
      summary:
        'Especialista em compra de mídia e performance que direciona orçamentos de publicidade para atrair clientes qualificados com menor custo por aquisição.',
      what_they_do:
        'Cria campanhas segmentadas em plataformas de anúncios, testa criativos continuamente, configura rastreamento e otimiza para maximizar o ROAS.',
      why_it_matters:
        'Sem tráfego qualificado, mesmo a melhor página de vendas não recebe visitantes para gerar receita.',
      salary_context:
        'De R$ 2.500 para iniciantes a R$ 15.000+ para profissionais autônomos com clientes recorrentes ou heads de mídia em e-commerces.',
      key_responsibilities: [
        'Planejar estrutura de contas de anúncios (Topo, Meio e Fundo de Funil)',
        'Configurar Pixel, API de Conversões (CAPI) e Google Tag Manager',
        'Realizar testes A/B de públicos, criativos e headlines',
        'Otimizar campanhas diariamente focando em CPA e ROAS',
      ],
      essential_skills: [
        'Meta Ads & Google Ads Avançado',
        'Google Tag Manager & GA4',
        'Matemática Financeira de Tráfego',
        'Copywriting para Anúncios',
      ],
      soft_skills: [
        'Pensamento analítico',
        'Capacidade de lidar com pressão de metas',
        'Disciplina de testes',
      ],
      tools_and_technologies: [
        'Meta Ads Manager',
        'Google Ads',
        'Google Analytics 4',
        'Looker Studio',
        'GTM',
      ],
      learning_tracks: [
        {
          title: 'Formação em Tráfego de Performance',
          description:
            'Estruturação de campanhas lucrativas no Meta e Google Ads do básico ao avançado.',
          level: 'Intermediário',
          duration: '60 horas',
        },
      ],
      suggested_courses: [{ title: 'Gestão de Tráfego & Performance', slug: 'gestao-de-trafego' }],
      market_trends:
        'Uso de inteligência artificial das próprias plataformas (Advantage+ e Performance Max) e necessidade crítica de dados primários.',
      career_paths: [
        'Analista de Tráfego Júnior',
        'Gestor de Tráfego Sênior',
        'Especialista de Performance',
        'Head de Aquisição',
      ],
      entry_level_advice:
        'Conquiste certificações gratuitas do Google e Meta e faça um primeiro teste com orçamento modesto para demonstrar domínio prático do painel.',
    },
  },
  {
    name: 'Copywriter',
    slug: 'copywriter',
    area: 'Marketing Digital',
    emoji: '📱',
    description: 'Escreve textos persuasivos para páginas, anúncios e e-mails.',
    salary_min: 2000,
    salary_max: 12000,
    salary_display: 'R$ 2.000 - R$ 12.000',
    level: 'Iniciante',
    skills: ['Persuasão', 'Pesquisa de público', 'Storytelling', 'Gatilhos mentais', 'Oferta'],
    featured: true,
    related_count: 22,
    details: {
      summary:
        'Profissional que combina psicologia humana, empatia e escrita para conduzir leitores a tomar uma ação específica (comprar, cadastrar-se ou clicar).',
      what_they_do:
        'Pesquisa profundamente as dores e desejos dos clientes, redige cartas de vendas, e-mails de conversão, anúncios de alta taxa de clique e páginas de captura.',
      why_it_matters:
        'O copywriting é a voz vendedora do negócio que opera 24 horas por dia na internet.',
      salary_context:
        'De R$ 2.000 para iniciantes até R$ 12.000+ com modelos de remuneração fixa mais comissão sobre vendas geradas.',
      key_responsibilities: [
        'Mapear dores, desejos e objeções do público-alvo',
        'Escrever páginas de vendas persuasivas com estruturas consagradas',
        'Criar sequências de e-mails para nutrição e lançamentos',
        'Desenvolver dezenas de variações de criativos e copys para anúncios',
      ],
      essential_skills: [
        'Gatilhos Mentais Éticos',
        'Arquitetura de Ofertas Irresistíveis',
        'Storytelling Persuasivo',
        'Testes A/B de Headlines',
      ],
      soft_skills: ['Curiosidade investigativa', 'Capacidade de síntese', 'Escuta atenta'],
      tools_and_technologies: ['Google Docs', 'Notion', 'Chatbots de IA para pesquisa de personas'],
      learning_tracks: [
        {
          title: 'Formação em Copywriting Persuasivo',
          description:
            'Estruturação de ofertas, criação de scripts e funis de e-mails de alta conversão.',
          level: 'Iniciante',
          duration: '45 horas',
        },
      ],
      suggested_courses: [{ title: 'Copywriting na Prática', slug: 'copywriting-pratica' }],
      market_trends:
        'Combinação de IA para aceleração de brainstorming com redação focada em autenticidade e conexões emocionais genuínas.',
      career_paths: [
        'Copywriter Júnior',
        'Copywriter Pleno',
        'Diretor de Resposta Direta',
        'Chief Marketing Officer (CMO)',
      ],
      entry_level_advice:
        'Crie amostras de cartas de vendas para produtos que você gosta e analise detalhadamente anúncios que já converteram você.',
    },
  },
  {
    name: 'Diretor de Arte',
    slug: 'diretor-de-arte',
    area: 'Design',
    emoji: '🎨',
    description:
      'Lidera a direção visual de projetos criativos em publicidade, editorial ou digital.',
    salary_min: 5000,
    salary_max: 18000,
    salary_display: 'R$ 5.000 - R$ 18.000',
    level: 'Sênior',
    skills: ['Direção visual', 'Liderança criativa', 'Conceituação', 'Tipografia', 'Composição'],
    featured: true,
    related_count: 20,
    details: {
      summary:
        'Líder visual responsável por transformar conceitos abstratos de comunicação em campanhas visuais memoráveis e consistentes.',
      what_they_do:
        'Concebe a identidade estética de campanhas publicitárias, guia designers e fotógrafos, aprova layouts e garante a qualidade visual de todas as peças.',
      why_it_matters:
        'Uma direção de arte forte diferencia marcas comuns de ícones culturais memoráveis.',
      salary_context:
        'De R$ 5.000 em estúdios de médio porte a R$ 18.000+ em agências de publicidade e departamentos de marketing globais.',
      key_responsibilities: [
        'Conceber a atmosfera visual de grandes campanhas',
        'Guiar a equipe de designers, ilustradores e editores',
        'Aprovar tratamentos fotográficos, tipografias e paletas',
        'Defender propostas criativas perante clientes e liderança',
      ],
      essential_skills: [
        'Composição & Teoria das Cores',
        'Tipografia Avançada',
        'Conceituação Criativa',
        'Liderança de Equipes',
      ],
      soft_skills: ['Visão crítica refinada', 'Oratória persuasiva', 'Resiliência sob prazos'],
      tools_and_technologies: [
        'Photoshop',
        'Illustrator',
        'InDesign',
        'Figma',
        'Midjourney / Firefly',
      ],
      learning_tracks: [
        {
          title: 'Direção de Arte & Liderança Visual',
          description: 'Da ideia conceitual à execução impecável em campanhas de alto impacto.',
          level: 'Avançado',
          duration: '75 horas',
        },
      ],
      suggested_courses: [{ title: 'Direção Criativa & Design', slug: 'direcao-criativa-design' }],
      market_trends:
        'Uso de ferramentas generativas para concepting rápido e convergência entre mídias físicas, digitais e interativas.',
      career_paths: [
        'Designer Sênior',
        'Diretor de Arte',
        'Diretor Criativo Associado',
        'Diretor Executivo de Criação (ECD)',
      ],
      entry_level_advice:
        'Construa um portfólio focado na profundidade das ideias e na elegância visual em vez da quantidade de peças avulsas.',
    },
  },
  {
    name: 'Produtor de Eventos',
    slug: 'produtor-de-eventos',
    area: 'Produção',
    emoji: '🏭',
    description: 'Planeja e executa eventos culturais, corporativos e sociais.',
    salary_min: 2500,
    salary_max: 15000,
    salary_display: 'R$ 2.500 - R$ 15.000',
    level: 'Intermediário',
    skills: ['Planejamento', 'Fornecedores', 'Orçamento', 'Logística', 'Cronograma'],
    featured: true,
    related_count: 15,
    details: {
      summary:
        'Mestre da logística e dos bastidores que torna congressos, festivais, lançamentos e festas experiências inesquecíveis.',
      what_they_do:
        'Negocia com fornecedores, gerencia orçamentos detalhados, coordena equipes no dia do evento e prevê planos de contingência para qualquer imprevisto.',
      why_it_matters:
        'Eventos sem produção profissional sofrem com atrasos, falhas de infraestrutura e frustração dos convidados e patrocinadores.',
      salary_context:
        'De R$ 2.500 no suporte operacional até R$ 15.000+ para produtores executivos de grandes festivais e conferências corporativas.',
      key_responsibilities: [
        'Estruturar planilhas orçamentárias e cronogramas minuciosos',
        'Contratar som, iluminação, cenografia, buffet e segurança',
        'Obter alvarás e licenças necessárias junto aos órgãos públicos',
        'Coordenar o fluxo do evento em tempo real no local',
      ],
      essential_skills: [
        'Gestão de Orçamentos',
        'Negociação Comercial',
        'Gestão de Crises',
        'Logística Operacional',
      ],
      soft_skills: [
        'Autocontrole e calma sob pressão',
        'Habilidade interpessoal',
        'Atenção aos detalhes',
      ],
      tools_and_technologies: ['Google Sheets / Excel', 'Trello / Asana', 'Sympla / Eventbrite'],
      learning_tracks: [
        {
          title: 'Produção de Eventos & Gestão de Projetos',
          description: 'Planejamento financeiro, contratação de serviços e operação prática.',
          level: 'Intermediário',
          duration: '50 horas',
        },
      ],
      suggested_courses: [{ title: 'Gestão de Eventos & Produção', slug: 'gestao-eventos' }],
      market_trends:
        'Eventos híbridos com transmissão ao vivo simultânea e foco obrigatório em sustentabilidade e acessibilidade física.',
      career_paths: [
        'Assistente de Produção',
        'Produtor de Eventos',
        'Produtor Executivo',
        'Diretor de Operações de Eventos',
      ],
      entry_level_advice:
        'Comece apoiando eventos locais e mostre sua capacidade de pontualidade, organização e antecipação de problemas.',
    },
  },
  {
    name: 'Editor de Vídeo',
    slug: 'editor-de-video',
    area: 'Audiovisual',
    emoji: '🎬',
    description: 'Edita e finaliza produções audiovisuais para diferentes plataformas e formatos.',
    salary_min: 2000,
    salary_max: 10000,
    salary_display: 'R$ 2.000 - R$ 10.000',
    level: 'Iniciante',
    skills: [
      'Storytelling visual',
      'Ritmo e timing',
      'Correção de cor',
      'Edição de áudio',
      'Motion básico',
    ],
    featured: true,
    related_count: 20,
    details: {
      summary:
        'Contador de histórias audiovisuais que organiza clipes, áudio e efeitos em uma narrativa cativante e dinâmica.',
      what_they_do:
        'Monta cenas com ritmo impecável, faz corte seco e de transição, insere trilhas e efeitos sonoros e realiza correção de cores básica.',
      why_it_matters:
        'Um bom editor é capaz de transformar material bruto comum em um vídeo comovente e de alta retenção.',
      salary_context:
        'Inicia em R$ 2.000 para vídeos institucionais ou redes sociais e atinge R$ 10.000+ em séries, comerciais e filmes independentes.',
      key_responsibilities: [
        'Fazer decupagem e sincronização de multicâmeras e áudio',
        'Montar a narrativa respeitando a intenção do roteiro e do diretor',
        'Adicionar legendas dinâmicas, letterings e motion graphics básicos',
        'Exportar mídias nos padrões de qualidade e proporção exigidos',
      ],
      essential_skills: [
        'Montagem & Ritmo Narrativo',
        'Color Grading Básico',
        'Edição de Áudio',
        'Agilidade com Teclas de Atalho',
      ],
      soft_skills: [
        'Foco concentrado',
        'Paciência na busca do melhor take',
        'Abertura para feedbacks',
      ],
      tools_and_technologies: [
        'Adobe Premiere Pro',
        'DaVinci Resolve',
        'Final Cut Pro',
        'CapCut Pro',
      ],
      learning_tracks: [
        {
          title: 'Edição de Vídeo Profissional',
          description: 'Do corte básico ao color grading e sonorização completa.',
          level: 'Iniciante',
          duration: '60 horas',
        },
      ],
      suggested_courses: [{ title: 'Edição Audiovisual & Premiere', slug: 'edicao-audiovisual' }],
      market_trends:
        'Fluxos de trabalho com IA para corte de silêncio, legendagem automática e edição rápida para canais de criadores.',
      career_paths: [
        'Assistente de Ilha',
        'Editor de Vídeo Pleno',
        'Editor Sênior',
        'Pós-produtor Chefe',
      ],
      entry_level_advice:
        'Monte um showreel de 60 segundos com seus melhores cortes demonstrando variedade de ritmo e sensibilidade musical.',
    },
  },
  {
    name: 'Motion Designer',
    slug: 'motion-designer',
    area: 'Design',
    emoji: '🎨',
    description: 'Anima peças gráficas para redes, publicidade, TV e produtos digitais.',
    salary_min: 3000,
    salary_max: 14000,
    salary_display: 'R$ 3.000 - R$ 14.000',
    level: 'Intermediário',
    skills: ['Animação', 'Timing', 'Design gráfico', 'After Effects', 'Curvas de animação'],
    featured: true,
    related_count: 20,
    details: {
      summary:
        'Artista visual que dá vida e movimento a ilustrações, logos, interfaces e peças publicitárias.',
      what_they_do:
        'Aplica os 12 princípios clássicos de animação em elementos digitais, criando vinhetas, vídeos explicativos animados e micro-interações para produtos.',
      why_it_matters:
        'O movimento retém a atenção humana mais do que qualquer imagem estática, amplificando o recall da marca.',
      salary_context:
        'De R$ 3.000 para iniciantes a R$ 14.000+ em estúdios de motion ou agências internacionais.',
      key_responsibilities: [
        'Criar storyboards e animatics de planejamento',
        'Animar tipografias, ícones e personagens 2D',
        'Ajustar curvas de velocidade (easing) para fluidez natural',
        'Integrar áudio, efeitos visuais e renders otimizados',
      ],
      essential_skills: [
        '12 Princípios de Animação',
        'After Effects Avançado',
        'Curvas de Interpolação (Graph Editor)',
        'Design Gráfico',
      ],
      soft_skills: [
        'Percepção de ritmo e música',
        'Atenção aos detalhes físicos',
        'Curiosidade visual',
      ],
      tools_and_technologies: ['After Effects', 'Illustrator', 'Cinema 4D / Blender', 'Lottie'],
      learning_tracks: [
        {
          title: 'Motion Graphics na Prática',
          description: 'Fundamentos de animação, motion design 2D e vinhetas profissionais.',
          level: 'Intermediário',
          duration: '65 horas',
        },
      ],
      suggested_courses: [{ title: 'Motion Design Moderno', slug: 'motion-design' }],
      market_trends:
        'Uso crescente de animações Lottie em aplicativos e sites sem perda de performance.',
      career_paths: ['Motion Designer Júnior', 'Pleno', 'Sênior', 'Diretor de Animação'],
      entry_level_advice:
        'Crie um showreel vibrante com animações autorais curtas focadas em fluidez, sem exagerar na duração de cada plano.',
    },
  },
  {
    name: 'Analista de Dados',
    slug: 'analista-de-dados',
    area: 'Tecnologia',
    emoji: '💻',
    description: 'Transforma dados em dashboards e decisões de negócio.',
    salary_min: 3500,
    salary_max: 15000,
    salary_display: 'R$ 3.500 - R$ 15.000',
    level: 'Iniciante',
    skills: ['SQL', 'Visualização', 'Estatística básica', 'Power BI / Looker', 'Python'],
    featured: true,
    related_count: 22,
    details: {
      summary:
        'Detetive de números que traduz bases complexas em relatórios claros e acionáveis para tomadores de decisão.',
      what_they_do:
        'Extrai informações com SQL, trata inconsistências, cria modelos dimensionais e constrói dashboards no Power BI ou Looker Studio.',
      why_it_matters:
        'Empresas que decidem com base em dados erram menos, cortam desperdícios e encontram oportunidades antes da concorrência.',
      salary_context:
        'Iniciando em R$ 3.500 e evoluindo para R$ 15.000+ com forte domínio de modelagem analítica e storytelling com dados.',
      key_responsibilities: [
        'Escrever consultas SQL complexas para extração de métricas',
        'Construir painéis interativos com atualização automatizada',
        'Investigar anomalias em KPIs de vendas, uso e cancelamento',
        'Apresentar descobertas de negócio em linguagem clara para diretores',
      ],
      essential_skills: [
        'SQL Avançado',
        'Power BI / Tableau / Looker',
        'Estatística Descritiva',
        'Data Storytelling',
      ],
      soft_skills: [
        'Raciocínio lógico aguçado',
        'Comunicação didática',
        'Curiosidade investigativa',
      ],
      tools_and_technologies: [
        'SQL (Postgres/MySQL)',
        'Power BI',
        'Google Looker Studio',
        'Python (Pandas)',
        'Excel Avançado',
      ],
      learning_tracks: [
        {
          title: 'Análise de Dados & SQL Essencial',
          description: 'Consultas a bancos, modelagem de métricas e visualização executiva.',
          level: 'Iniciante',
          duration: '60 horas',
        },
      ],
      suggested_courses: [{ title: 'Python para Data Science', slug: 'python-para-data-science' }],
      market_trends:
        'Adoção de assistentes de IA para geração automática de consultas e democratização de dados (Self-Service BI).',
      career_paths: [
        'Analista de Dados Júnior',
        'Pleno',
        'Sênior',
        'Analytics Manager / Head of BI',
      ],
      entry_level_advice:
        'Construa um dashboard público resolvendo uma pergunta real de negócio com dados abertos e publique o link interativo.',
    },
  },
  {
    name: 'Diretor de Fotografia',
    slug: 'diretor-de-fotografia',
    area: 'Audiovisual',
    emoji: '🎬',
    description: 'Define luz, lente e enquadramento para traduzir a intenção narrativa em imagem.',
    salary_min: 5000,
    salary_max: 25000,
    salary_display: 'R$ 5.000 - R$ 25.000',
    level: 'Sênior',
    skills: ['Iluminação', 'Composição', 'Colorimetria', 'Ópticas', 'Câmeras'],
    featured: true,
    related_count: 20,
    details: {
      summary:
        'Arquiteto visual do cinema e da publicidade que decide como cada raio de luz e lente constroem a emoção da cena.',
      what_they_do:
        'Coordena equipes de iluminação e maquinária, seleciona câmeras e lentes, desenha mapas de luz e comanda a operação de câmera no set.',
      why_it_matters:
        'A fotografia dita a atmosfera dramática e estética que transporta o público para dentro da história.',
      salary_context:
        'De R$ 5.000 por projeto em curtas/comerciais menores até diárias que somam R$ 25.000+ em longas e campanhas nacionais.',
      key_responsibilities: [
        'Criar o conceito fotográfico junto com o diretor da obra',
        'Desenhar esquemas de luz para cada locação',
        'Definir parâmetros de exposição, lentes e enquadramentos',
        'Supervisionar a correção de cor final na pós-produção',
      ],
      essential_skills: [
        'Física da Luz & Temperatura de Cor',
        'Óptica & Profundidade de Campo',
        'Sensores Digitais & Exposição',
        'Composição Clássica',
      ],
      soft_skills: ['Liderança no set', 'Trabalho sob pressão de tempo', 'Sensibilidade dramática'],
      tools_and_technologies: [
        'Câmeras ARRI / RED / Sony Cine',
        'Lentes Anamórficas/Esféricas',
        'Fotômetro',
        'DaVinci Resolve',
      ],
      learning_tracks: [
        {
          title: 'Direção de Fotografia & Iluminação de Cinema',
          description: 'Composição, tipos de luz, lentes e operação prática de câmeras de cinema.',
          level: 'Avançado',
          duration: '70 horas',
        },
      ],
      suggested_courses: [{ title: 'Audiovisual Completo', slug: 'audiovisual-completo' }],
      market_trends:
        'Câmeras digitais de alto alcance dinâmico com iluminação LED configurável via rede sem fio (DMX/Bluetooth).',
      career_paths: ['Assistente de Câmera', 'Operador de Câmera', 'Diretor de Fotografia (DoP)'],
      entry_level_advice:
        'Treine iluminação com lâmpadas simples em casa e monte um portfólio de fotografias estáticas que contam histórias potentes.',
    },
  },
  {
    name: 'Arquiteto de Interiores',
    slug: 'arquiteto-de-interiores',
    area: 'Arquitetura',
    emoji: '🏛️',
    description: 'Projeta ambientes funcionais e alinhados ao estilo do cliente.',
    salary_min: 3000,
    salary_max: 15000,
    salary_display: 'R$ 3.000 - R$ 15.000',
    level: 'Intermediário',
    skills: ['Projeto executivo', 'Materiais', 'Ergonomia', 'AutoCAD / SketchUp', 'Renderização'],
    featured: true,
    related_count: 15,
    details: {
      summary:
        'Profissional que alia ergonomia, estética e soluções funcionais para transformar espaços residenciais ou comerciais em ambientes inspiradores.',
      what_they_do:
        'Mapeia necessidades dos clientes, projeta layouts funcionais, especifica revestimentos, mobiliário e iluminação e acompanha a obra.',
      why_it_matters:
        'Ambientes bem planejados aumentam o bem-estar, a produtividade em escritórios e valorizam financeiramente os imóveis.',
      salary_context:
        'De R$ 3.000 para arquitetos juniores até R$ 15.000+ em escritórios consolidados com faturamento por metro quadrado projetado.',
      key_responsibilities: [
        'Levantar medidas e elaborar plantas de layout funcional',
        'Desenvolver projetos luminotécnicos e de gesso',
        'Especificar mobiliário sob medida e paleta de acabamentos',
        'Produzir imagens fotorrealistas (renders 3D) para aprovação',
      ],
      essential_skills: [
        'Detalhamento Executivo',
        'Ergonomia & Normas Técnicas',
        'Modelagem 3D & Render',
        'Luminotécnica Básica',
      ],
      soft_skills: [
        'Escuta empática do cliente',
        'Organização de prazos de obra',
        'Paciência em alinhamentos',
      ],
      tools_and_technologies: ['AutoCAD', 'SketchUp', 'V-Ray / Lumion', 'Revit'],
      learning_tracks: [
        {
          title: 'Design de Interiores & Renderização 3D',
          description: 'Do conceito inicial ao detalhamento de marcenaria e render fotorrealista.',
          level: 'Intermediário',
          duration: '65 horas',
        },
      ],
      suggested_courses: [{ title: 'AutoCAD 2D e 3D', slug: 'autocad-2d-e-3d' }],
      market_trends:
        'Modelagem paramétrica em BIM, foco em sustentabilidade (materiais reciclados) e biofilia no design de ambientes.',
      career_paths: [
        'Desenhista Técnico / Modelador',
        'Arquiteto de Interiores',
        'Arquiteto Titular / Sócio',
      ],
      entry_level_advice:
        'Apresente seus projetos 3D com imagens renderizadas de alta qualidade e com a planta de detalhamento correspondente.',
    },
  },
  {
    name: 'Programador de Jogos',
    slug: 'programador-de-jogos',
    area: 'Games',
    emoji: '🎮',
    description: 'Implementa sistemas, física e gameplay em engines.',
    salary_min: 5000,
    salary_max: 15000,
    salary_display: 'R$ 5.000 - R$ 15.000',
    level: 'Intermediário',
    skills: ['C#', 'C++', 'Algoritmos', 'Unity', 'Unreal Engine'],
    featured: true,
    related_count: 20,
    details: {
      summary:
        'Engenheiro de software que transforma ideias de game design em lógica jogável, física responsiva e performance estável.',
      what_they_do:
        'Codifica a movimentação dos personagens, inteligência artificial dos inimigos, interfaces, salvamento de progresso e sistemas de rede.',
      why_it_matters:
        'Sem o programador, os modelos 3D e roteiros não saem do papel para responder aos controles do jogador.',
      salary_context:
        'De R$ 5.000 para programadores de jogos pleno até R$ 15.000+ em estúdios internacionais de desenvolvimento de games.',
      key_responsibilities: [
        'Programar mecânicas de gameplay responsivas e fluidas',
        'Otimizar consumo de memória, taxa de quadros (FPS) e draw calls',
        'Implementar rotinas de IA de comportamento e combate',
        'Integrar física, áudio e shaders na engine',
      ],
      essential_skills: [
        'Linguagens C# / C++',
        'Unity / Unreal Engine',
        'Estruturas de Dados & Matemática Vetorial',
        'Otimização de Performance',
      ],
      soft_skills: [
        'Gosto por resolver problemas difíceis',
        'Atenção ao game feel',
        'Trabalho em equipe',
      ],
      tools_and_technologies: ['Unity', 'Unreal Engine 5', 'Visual Studio', 'Git / Git LFS'],
      learning_tracks: [
        {
          title: 'Programação de Jogos com Unity e C#',
          description: 'Lógica orientada a objetos, vetores, colisões e ciclo de vida do jogo.',
          level: 'Intermediário',
          duration: '80 horas',
        },
      ],
      suggested_courses: [{ title: 'Programação de Jogos 2D e 3D', slug: 'programacao-jogos' }],
      market_trends:
        'Uso de C++ moderno e Blueprints na Unreal 5, simulações de iluminação Lumen e física Nanite de ponta.',
      career_paths: [
        'Gameplay Programmer Júnior',
        'Systems Programmer',
        'Lead Programmer',
        'Diretor Técnico de Jogos',
      ],
      entry_level_advice:
        'Publique pequenos protótipos jogáveis no itch.io demonstrando controles impecáveis e mecânicas polidas.',
    },
  },
  {
    name: 'Designer Gráfico',
    slug: 'designer-grafico',
    area: 'Design',
    emoji: '🎨',
    description:
      'Cria identidades visuais, materiais de marketing e comunicação visual para marcas e empresas.',
    salary_min: 2500,
    salary_max: 8000,
    salary_display: 'R$ 2.500 - R$ 8.000',
    level: 'Iniciante',
    skills: ['Criatividade', 'Tipografia', 'Teoria das cores', 'Photoshop', 'Illustrator'],
    featured: true,
    related_count: 20,
    details: {
      summary:
        'Profissional visual essencial para dar forma à comunicação de empresas através de logotipos, embalagens, materiais digitais e impressos.',
      what_they_do:
        'Desenvolve marcas do zero com manuais de identidade, desenha cartazes, posts para mídias, catálogos e materiais promocionais.',
      why_it_matters:
        'O design gráfico é o alicerce de qualquer estratégia de branding: constrói confiança imediata nos primeiros segundos de contato.',
      salary_context:
        'De R$ 2.500 no início de carreira até R$ 8.000 em estúdios de branding de prestígio ou como freelancer consolidado.',
      key_responsibilities: [
        'Criar logotipos, símbolos e manuais de marca completos',
        'Desenhar materiais para mídias digitais e impressas',
        'Garantir coerência na aplicação das diretrizes visuais da empresa',
        'Fechar arquivos para gráfica respeitando padrões de cor (CMYK) e sangria',
      ],
      essential_skills: [
        'Tipografia & Hierarquia Visual',
        'Teoria das Cores & Espaço Negativo',
        'Pacote Adobe (Illustrator, Photoshop)',
        'Fechamento de Arquivo',
      ],
      soft_skills: [
        'Repertório visual eclético',
        'Capacidade de receber críticas construtivas',
        'Agilidade',
      ],
      tools_and_technologies: ['Adobe Illustrator', 'Adobe Photoshop', 'Figma', 'InDesign'],
      learning_tracks: [
        {
          title: 'Design Gráfico & Identidade Visual',
          description: 'Fundamentos visuais, tipografia, criação de logos e manual de marca.',
          level: 'Iniciante',
          duration: '50 horas',
        },
      ],
      suggested_courses: [{ title: 'Design Gráfico Profissional', slug: 'design-grafico' }],
      market_trends:
        'Marcas adaptáveis e dinâmicas preparadas para ambientes digitais e identidades responsivas em múltiplos tamanhos.',
      career_paths: [
        'Designer Gráfico Júnior',
        'Pleno',
        'Sênior',
        'Especialista em Branding / Diretor de Arte',
      ],
      entry_level_advice:
        'Mantenha um perfil no Behance com estudos de caso mostrando o processo de criação de uma identidade visual do rascunho à aplicação real.',
    },
  },
]
