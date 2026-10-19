migrate(
  (app) => {
    const appSettings = app.findCollectionByNameOrId('app_settings')

    // 1. Configurações Globais de Rastreamento & Scripts (GTM, GA4, Meta Pixel, TikTok, Clarity, etc.)
    const defaultTracking = {
      gtm_id: 'GTM-MUDAR99',
      ga4_id: 'G-99MUDARCURSO',
      meta_pixel_id: '184920492817291',
      tiktok_pixel_id: '',
      clarity_id: '',
      cookie_consent_enabled: true,
      conversion_api_enabled: false,
      track_page_views: true,
      track_outbound_clicks: true,
      track_downloads: true,
      updated_at: new Date().toISOString(),
    }

    try {
      const existingTracking = app.findFirstRecordByFilter(
        'app_settings',
        "key = 'marketing_tracking_config'",
      )
      if (existingTracking) {
        existingTracking.set('value_text', JSON.stringify(defaultTracking))
        existingTracking.set('value_bool', true)
        app.save(existingTracking)
      }
    } catch {
      const record = new Record(appSettings, {
        key: 'marketing_tracking_config',
        description: 'Configuração centralizada de tags, pixels e rastreamento analítico',
        value_bool: true,
        value_text: JSON.stringify(defaultTracking),
      })
      app.save(record)
    }

    // 2. Overrides de Metadados de SEO por Página (rotas estáticas e dinâmicas)
    const defaultPageOverrides = {
      '/comunidade': {
        title: 'Comunidade MudarCurso — Início & Networking Profissional',
        description:
          'Comunidade aberta e colaborativa de alunos, mentores e especialistas em formação profissional do portal MudarCurso.',
        canonical: 'https://www.mudarcurso.com.br/comunidade',
        og_image: '/og-image.png',
        keywords: 'comunidade de alunos, cursos profissionalizantes, networking, estudos',
      },
      '/comunidade/feed': {
        title: 'Feed Oficial — Dúvidas, Artigos e Debates',
        description:
          'Explore postagens em tempo real, artigos dos alunos e novidades acadêmicas da Comunidade MudarCurso.',
        canonical: 'https://www.mudarcurso.com.br/comunidade/feed',
        og_image: '/og-image.png',
        keywords: 'feed, artigos, novidades, comunidade mudarcurso',
      },
      '/catalogo': {
        title: 'Catálogo de Cursos Profissionalizantes — MudarCurso',
        description:
          'Conheça nosso catálogo com mais de 100 cursos práticos, certificações oficiais e imersões presenciais e EAD.',
        canonical: 'https://www.mudarcurso.com.br/catalogo',
        og_image: '/og-image.png',
        keywords: 'catálogo de cursos, informática, redação, serpro, cursos ead',
      },
      '/comunidade/ranking': {
        title: 'Ranking & Conquistas de Alunos — MudarCurso',
        description:
          'Veja os alunos em destaque, pontuação de XP mensal, medalhas desbloqueadas e posições na liga de aprendizado.',
        canonical: 'https://www.mudarcurso.com.br/comunidade/ranking',
        og_image: '/og-image.png',
        keywords: 'ranking de alunos, xp, conquistas, gamificação',
      },
      '/comunidade/sala-de-aula': {
        title: 'Sala de Aula Virtual — Aulas Práticas e Exercícios',
        description:
          'Acesse suas aulas, materiais didáticos, cronograma de estudos e laboratórios práticos com mentoria.',
        canonical: 'https://www.mudarcurso.com.br/comunidade/sala-de-aula',
        og_image: '/og-image.png',
        keywords: 'sala de aula, aulas gravadas, materiais, exercícios',
      },
      '/home': {
        title: 'MudarCurso — Transforme Seu Futuro Profissional',
        description:
          'Cursos com imersões ao vivo, projetos reais, professores qualificados e certificado oficial reconhecido.',
        canonical: 'https://www.mudarcurso.com.br/home',
        og_image: '/og-image.png',
        keywords: 'mudarcurso, qualificação profissional, cursos presenciais e ead',
      },
      '/quiz-carreira': {
        title: 'Quiz Vocacional & Teste de Carreira — 101 Profissões',
        description:
          'Descubra a carreira ideal para seu perfil comportamental e habilidades com nosso teste vocacional interativo e gratuito.',
        canonical: 'https://www.mudarcurso.com.br/quiz-carreira',
        og_image: '/og-image.png',
        keywords: 'teste de carreira, quiz vocacional, 101 profissões, orientação profissional',
      },
      '/comunidade/series': {
        title: 'Séries Temáticas & Trilhas Curadas — MudarCurso',
        description:
          'Artigos aprofundados, trilhas sequenciais de estudo e minicursos temáticos para acelerar sua formação.',
        canonical: 'https://www.mudarcurso.com.br/comunidade/series',
        og_image: '/og-image.png',
        keywords: 'séries temáticas, trilhas de estudo, artigos práticos',
      },
    }

    try {
      const existingOverrides = app.findFirstRecordByFilter(
        'app_settings',
        "key = 'marketing_seo_page_overrides'",
      )
      if (existingOverrides) {
        existingOverrides.set('value_text', JSON.stringify(defaultPageOverrides))
        existingOverrides.set('value_bool', true)
        app.save(existingOverrides)
      }
    } catch {
      const record = new Record(appSettings, {
        key: 'marketing_seo_page_overrides',
        description:
          'Overrides customizados de meta tags (title, description, canonical, og:image) por rota',
        value_bool: true,
        value_text: JSON.stringify(defaultPageOverrides),
      })
      app.save(record)
    }
  },
  (app) => {
    // Revert
  },
)
