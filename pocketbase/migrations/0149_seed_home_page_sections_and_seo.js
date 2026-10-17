migrate((app) => {
  const settingsCol = app.findCollectionByNameOrId('app_settings')

  // Permitir leitura pública (para a Home page deslogada poder ler as seções e SEO)
  // e permitir escrita para admin_master / admin
  settingsCol.listRule = ''
  settingsCol.viewRule = ''
  settingsCol.updateRule =
    "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')"
  settingsCol.createRule =
    "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')"

  // Remover o limite de 500 caracteres de value_text re-criando ou atualizando com max: 1000000
  const valField = settingsCol.fields.getByName('value_text')
  if (valField) {
    settingsCol.fields.removeByName('value_text')
  }
  settingsCol.fields.add(
    new TextField({
      name: 'value_text',
      max: 2000000,
    }),
  )

  app.save(settingsCol)

  // 1. Configurações de SEO da Home
  let existingSeo = null
  try {
    existingSeo = app.findFirstRecordByFilter('app_settings', "key = 'home_seo_settings'")
  } catch (err) {
    existingSeo = null
  }

  const seoData = {
    title: 'MudarCurso —',
    description:
      'Cursos profissionalizantes SERPRÓ com turmas ao vivo, gravações, material prático e certificado. Web Design, Programação, Excel e mais. Inscreva-se.',
    tags: 'Cursos SERPRÓ, Cursos Profissionalizantes, Aulas ao Vivo, Curso com Certificado, Web Designer, Programação, Excel, Designer Gráfico, Preparatório Bancário, Rolim de Moura, MudarCurso, Conectinove',
  }

  if (existingSeo) {
    existingSeo.set('value_text', JSON.stringify(seoData))
    app.save(existingSeo)
  } else {
    const record = new Record(settingsCol, {
      key: 'home_seo_settings',
      value_bool: true,
      value_text: JSON.stringify(seoData),
      description: 'Configurações de SEO e Meta Tags da Home Page Oficial MudarCurso',
    })
    app.save(record)
  }

  // 2. Seções da Home Page (28 seções: 9 publicadas essenciais, 4 custom, 15 rascunho)
  const defaultSections = [
    {
      id: 'sec-hero-principal',
      num: 1,
      emoji: '🚀',
      title: 'Hero principal',
      tipo: 'Nativa',
      description: 'Mude de curso. Mude de vida.',
      status: 'Publicada',
      variante: 'Editorial minimalista',
      categoria: 'ESTRUTURA',
      order: 1,
    },
    {
      id: 'sec-como-funciona',
      num: 2,
      emoji: '⚡',
      title: 'Como funciona',
      tipo: 'Nativa',
      description: 'Do cadastro ao certificado em 4 passos',
      status: 'Publicada',
      variante: 'Passo a passo com timeline',
      categoria: 'CONTEÚDO',
      order: 2,
    },
    {
      id: 'sec-cursos-destaque',
      num: 3,
      emoji: '🎓',
      title: 'Cursos em destaque',
      tipo: 'Nativa',
      description: 'Cursos em destaque',
      status: 'Publicada',
      variante: 'Carrossel em cards modernos',
      categoria: 'CONTEÚDO',
      order: 3,
    },
    {
      id: 'sec-descubra-carreiras',
      num: 4,
      emoji: '🧭',
      title: 'Descubra carreiras',
      tipo: 'Nativa',
      description: 'Descubra carreiras',
      status: 'Publicada',
      variante: 'Grid interativo com filtros',
      categoria: 'CONTEÚDO',
      order: 4,
    },
    {
      id: 'sec-teste-vocacional',
      num: 5,
      emoji: '🧭',
      title: 'Teste vocacional (CTA do quiz)',
      tipo: 'Nativa',
      description: 'Teste vocacional (CTA do quiz)',
      status: 'Publicada',
      variante: 'Bento card em destaque',
      categoria: 'ESTRUTURA',
      url: '/quiz-carreira',
      order: 5,
    },
    {
      id: 'sec-mudarcurso-numeros',
      num: 6,
      emoji: '📊',
      title: 'Mudarcurso em números',
      tipo: 'Nativa',
      description: 'Mudarcurso em números',
      status: 'Publicada',
      variante: 'Contadores com gradiente violeta',
      categoria: 'CONTEÚDO',
      order: 6,
    },
    {
      id: 'sec-depoimentos',
      num: 7,
      emoji: '💬',
      title: 'Depoimentos',
      tipo: 'Nativa',
      description: 'Depoimentos',
      status: 'Publicada',
      variante: 'Grid de 3 colunas',
      categoria: 'CONTEÚDO',
      order: 7,
    },
    {
      id: 'sec-por-que-escolher',
      num: 8,
      emoji: '✨',
      title: 'Por que escolher a MudarCurso?',
      tipo: 'Nativa',
      description: 'Por que escolher a MudarCurso?',
      status: 'Publicada',
      variante: 'Lista com ícones ilustrados',
      categoria: 'CONTEÚDO',
      order: 8,
    },
    {
      id: 'sec-pronto-mudar-curso',
      num: 9,
      emoji: '🎯',
      title: 'Pronto para mudar de curso?',
      tipo: 'Nativa',
      description: 'Pronto para mudar de curso?',
      status: 'Publicada',
      variante: 'CTA padrão',
      categoria: 'ESTRUTURA',
      order: 9,
    },
    {
      id: 'sec-newsletter',
      num: 10,
      emoji: '📩',
      title: 'Newsletter',
      tipo: 'Nativa',
      description: 'Newsletter',
      status: 'Rascunho',
      variante: 'Faixa com campo direto',
      categoria: 'CONTEÚDO',
      order: 10,
    },
    {
      id: 'sec-banner-promo',
      num: 11,
      emoji: '🔥',
      title: 'Banner Promo',
      tipo: 'Nativa',
      description: 'Faixa promocional reutilizável (cupom, desconto, urgência)',
      status: 'Rascunho',
      variante: 'Banner fixo no topo',
      categoria: 'ESTRUTURA',
      order: 11,
    },
    {
      id: 'sec-hero-carreiras-criativas',
      num: 12,
      emoji: '🎨',
      title: 'Hero Carreiras Criativas',
      tipo: 'Nativa',
      description: 'Hero editorial com foco em carreiras criativas',
      status: 'Rascunho',
      variante: 'Editorial minimalista',
      categoria: 'ESTRUTURA',
      order: 12,
    },
    {
      id: 'sec-diferenciais-bento',
      num: 13,
      emoji: '💎',
      title: 'Diferenciais (Bento)',
      tipo: 'Nativa',
      description: 'Grid bento com diferenciais da plataforma',
      status: 'Rascunho',
      variante: 'Grid bento moderno',
      categoria: 'ESTRUTURA',
      order: 13,
    },
    {
      id: 'sec-cursos-da-semana',
      num: 14,
      emoji: '⭐',
      title: 'Cursos da semana',
      tipo: 'Nativa',
      description: 'Cursos da semana',
      status: 'Rascunho',
      variante: 'Tabela compacta',
      categoria: 'CONTEÚDO',
      order: 14,
    },
    {
      id: 'sec-leaderboard',
      num: 15,
      emoji: '🏆',
      title: 'Leaderboard',
      tipo: 'Nativa',
      description: 'Leaderboard',
      status: 'Rascunho',
      variante: 'Top 5 com avatares',
      categoria: 'CONTEÚDO',
      order: 15,
    },
    {
      id: 'sec-materiais-gratuitos',
      num: 16,
      emoji: '📚',
      title: 'Materiais gratuitos',
      tipo: 'Nativa',
      description: 'Materiais gratuitos',
      status: 'Rascunho',
      variante: 'Cards com botão de download',
      categoria: 'CONTEÚDO',
      order: 16,
    },
    {
      id: 'sec-autenticacao-pronta',
      num: 17,
      emoji: '🔐',
      title: 'Autenticação Pronta para Uso',
      tipo: 'Nativa',
      description: 'Autenticação Pronta para Uso',
      status: 'Rascunho',
      variante: 'Card flutuante',
      categoria: 'ESTRUTURA',
      order: 17,
    },
    {
      id: 'sec-para-educadores',
      num: 18,
      emoji: '👨‍🏫',
      title: 'Para educadores / Para empresas / Para jovens',
      tipo: 'Nativa',
      description: 'Para educadores / Para empresas / Para jovens',
      status: 'Rascunho',
      variante: 'Abas segmentadas',
      categoria: 'CONTEÚDO',
      order: 18,
    },
    {
      id: 'sec-promocao-destaque',
      num: 19,
      emoji: '🏷️',
      title: 'Promoção em destaque',
      tipo: 'Nativa',
      description: 'Promoção em destaque',
      status: 'Rascunho',
      variante: 'Timer com badge promocional',
      categoria: 'CONTEÚDO',
      order: 19,
    },
    {
      id: 'sec-ultimas-noticias',
      num: 20,
      emoji: '📰',
      title: 'Últimas notícias',
      tipo: 'Nativa',
      description: 'Últimas notícias',
      status: 'Rascunho',
      variante: 'Lista editorial',
      categoria: 'CONTEÚDO',
      order: 20,
    },
    {
      id: 'sec-vantagens-mercado',
      num: 21,
      emoji: '💼',
      title: 'Vantagens de mercado',
      tipo: 'Nativa',
      description: 'Vantagens de mercado',
      status: 'Rascunho',
      variante: 'Comparativo lado a lado',
      categoria: 'CONTEÚDO',
      order: 21,
    },
    {
      id: 'sec-hero-marca',
      num: 22,
      emoji: '🚀',
      title: 'Hero Principal (Marca)',
      tipo: 'Nativa',
      description: 'Hero da marca com mesh roxo, CTA duplo e selos de confiança',
      status: 'Rascunho',
      variante: 'Editorial minimalista',
      categoria: 'ESTRUTURA',
      order: 22,
    },
    {
      id: 'sec-teste-vocacional-bento',
      num: 23,
      emoji: '🧭',
      title: 'Teste Vocacional (CTA) bento',
      tipo: 'Nativa',
      description: 'Bloco bento linkando o /quiz-carreira',
      status: 'Rascunho',
      variante: 'Bento card em destaque',
      categoria: 'ESTRUTURA',
      url: '/quiz-carreira',
      order: 23,
    },
    // Custom sections
    {
      id: 'sec-custom-projovem',
      num: 24,
      emoji: '🌱',
      title: 'Projovem',
      tipo: 'Custom',
      description: 'Projovem',
      status: 'Rascunho',
      variante: 'Card institucional com botão',
      categoria: 'CUSTOM',
      url: '/quiz-carreira',
      order: 24,
    },
    {
      id: 'sec-custom-primeiro-emprego',
      num: 25,
      emoji: '💼',
      title: 'Do primeiro emprego à primeira criação',
      tipo: 'Custom',
      description: 'Do primeiro emprego à primeira criação',
      status: 'Rascunho',
      variante: 'Banner temático com depoimento',
      categoria: 'CUSTOM',
      url: '/catalogo',
      order: 25,
    },
    {
      id: 'sec-custom-onde-quer-atuar',
      num: 26,
      emoji: '🗺️',
      title: 'Onde você quer atuar?',
      tipo: 'Custom',
      description: 'Onde você quer atuar?',
      status: 'Rascunho',
      variante: 'Seletor de polos regionais',
      categoria: 'CUSTOM',
      url: '/catalogo',
      order: 26,
    },
    {
      id: 'sec-custom-sua-jornada',
      num: 27,
      emoji: '🛤️',
      title: 'Sua jornada, do primeiro clique ao primeiro contrato',
      tipo: 'Custom',
      description: 'Sua jornada, do primeiro clique ao primeiro contrato',
      status: 'Rascunho',
      variante: 'Infográfico linear',
      categoria: 'CUSTOM',
      url: '/curso/serpro',
      order: 27,
    },
    {
      id: 'sec-custom-historias-brasil',
      num: 28,
      emoji: '🇧🇷',
      title: 'Histórias de quem estuda no Brasil',
      tipo: 'Custom',
      description: 'Histórias de quem estuda no Brasil',
      status: 'Rascunho',
      variante: 'Carrossel de retratos em vídeo',
      categoria: 'CUSTOM',
      url: '/comunidade/feed',
      order: 28,
    },
  ]

  let existingConfig = null
  try {
    existingConfig = app.findFirstRecordByFilter('app_settings', "key = 'home_sections_config'")
  } catch (err) {
    existingConfig = null
  }

  if (existingConfig) {
    existingConfig.set('value_text', JSON.stringify(defaultSections))
    app.save(existingConfig)
  } else {
    const record = new Record(settingsCol, {
      key: 'home_sections_config',
      value_bool: true,
      value_text: JSON.stringify(defaultSections),
      description: 'Configuração das 28 seções ativas e rascunhos da Home Page do Portal',
    })
    app.save(record)
  }
})
