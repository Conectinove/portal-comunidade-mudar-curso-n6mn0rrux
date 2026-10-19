migrate(
  (app) => {
    // 1. Coleção utm_links para persistir os links gerados no UTM Builder
    let utmLinksCol
    try {
      utmLinksCol = app.findCollectionByNameOrId('utm_links')
    } catch {
      utmLinksCol = new Collection({
        name: 'utm_links',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'url_base', type: 'text', required: true },
          { name: 'utm_source', type: 'text', required: true },
          { name: 'utm_medium', type: 'text' },
          { name: 'utm_campaign', type: 'text' },
          { name: 'utm_term', type: 'text' },
          { name: 'utm_content', type: 'text' },
          { name: 'full_url', type: 'text', required: true },
          { name: 'clicks_count', type: 'number' },
          { name: 'created_by', type: 'relation', collectionId: '_pb_users_auth_', maxSelect: 1 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(utmLinksCol)
    }

    // 2. Coleção marketing_promotions para gestão real das promoções
    let promosCol
    try {
      promosCol = app.findCollectionByNameOrId('marketing_promotions')
    } catch {
      promosCol = new Collection({
        name: 'marketing_promotions',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'nome', type: 'text', required: true },
          { name: 'badge', type: 'text' },
          { name: 'descricao', type: 'text' },
          { name: 'desconto_percentual', type: 'number' },
          { name: 'usos_atuais', type: 'number' },
          { name: 'usos_limite', type: 'number' },
          { name: 'ativa', type: 'bool' },
          { name: 'expira_em', type: 'date' },
          { name: 'tipo', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(promosCol)
    }

    // 3. Semear promoções exibidas no screenshot (Flash Sale Março 40%, Indique e Ganhe 15%, Early Bird)
    const seedPromos = [
      {
        nome: 'Flash Sale Março',
        badge: '40% OFF',
        descricao: '⚡ FLASH SALE: 40% OFF em todos os cursos!',
        desconto_percentual: 40,
        usos_atuais: 89,
        usos_limite: 200,
        ativa: true,
        expira_em: '2026-03-30 23:59:59.000Z',
        tipo: 'flash_sale',
      },
      {
        nome: 'Indique e Ganhe',
        badge: '15% OFF',
        descricao: '🎁 Indique um amigo e ambos ganham 15% OFF',
        desconto_percentual: 15,
        usos_atuais: 234,
        usos_limite: 0, // infinito
        ativa: true,
        expira_em: '2026-12-30 23:59:59.000Z',
        tipo: 'referral',
      },
      {
        nome: 'Early Bird - Novo Curso',
        badge: 'Agendada',
        descricao:
          '🚀 Lançamento antecipado com valor promocional para os 50 primeiros matriculados',
        desconto_percentual: 50,
        usos_atuais: 0,
        usos_limite: 50,
        ativa: false,
        expira_em: '2026-04-15 23:59:59.000Z',
        tipo: 'early_bird',
      },
    ]

    for (const p of seedPromos) {
      try {
        const found = app.findFirstRecordByFilter(
          'marketing_promotions',
          `nome = '${p.nome.replace(/'/g, "\\'")}'`,
        )
        if (!found) {
          const rec = new Record(promosCol, p)
          app.save(rec)
        }
      } catch {
        const rec = new Record(promosCol, p)
        app.save(rec)
      }
    }

    // 4. Semear os cupons mostrados no screenshot: OFF90, MUDAR95, PROMO90
    const couponsCol = app.findCollectionByNameOrId('coupons')
    const seedCoupons = [
      {
        code: 'OFF90',
        discount_type: 'percentage',
        discount_value: 90,
        expires_at: '2026-08-28 23:59:59.000Z',
        max_uses: 0,
        used_count: 0,
        active: true,
        description: 'Cupom institucional de 90% OFF',
        course_slug: '',
      },
      {
        code: 'MUDAR95',
        discount_type: 'percentage',
        discount_value: 95,
        expires_at: '2026-12-09 23:59:59.000Z',
        max_uses: 0,
        used_count: 0,
        active: true,
        description: 'Cupom especial de transição MudarCurso 95%',
        course_slug: '',
      },
      {
        code: 'PROMO90',
        discount_type: 'percentage',
        discount_value: 90,
        expires_at: '2026-10-09 23:59:59.000Z',
        max_uses: 0,
        used_count: 0,
        active: true,
        description: 'Promoção relâmpago de 90% em inscrições',
        course_slug: '',
      },
    ]

    for (const c of seedCoupons) {
      try {
        const existing = app.findFirstRecordByFilter('coupons', `code = '${c.code}'`)
        if (!existing) {
          const rec = new Record(couponsCol, c)
          app.save(rec)
        }
      } catch {
        const rec = new Record(couponsCol, c)
        app.save(rec)
      }
    }

    // 5. Configurar campanha central "Conectinove 20 Anos — Profissões Lucrativas para uma Nova Geração"
    // e o fluxo WhatsApp da Donna em app_settings
    const appSettings = app.findCollectionByNameOrId('app_settings')

    const centralCampaigns = [
      {
        id: 'camp-conectinove-20',
        nome: 'Conectinove 20 Anos — Profissões Lucrativas para uma Nova Geração',
        subtitulo: '20 anos Conectinove: do primeiro curso à próxima profissão lucrativa',
        atos: 4,
        semanas: 4,
        ofertas: 4,
        slug: '/c/conectinove-20-anos-profissoes-lucrativa',
        publicada: true,
        leadCount: 0,
        metricas: {
          whatsappLeads: 0,
          diagnosticos: 0,
          qualificados: 0,
          matriculasTrilha: 0,
        },
      },
    ]

    try {
      const campSetting = app.findFirstRecordByFilter(
        'app_settings',
        "key = 'marketing_central_campaigns'",
      )
      if (campSetting) {
        campSetting.set('value_text', JSON.stringify(centralCampaigns))
        campSetting.set('value_bool', true)
        app.save(campSetting)
      }
    } catch {
      const rec = new Record(appSettings, {
        key: 'marketing_central_campaigns',
        description: 'Campanhas centrais de marketing institucional com briefing e narrativa',
        value_bool: true,
        value_text: JSON.stringify(centralCampaigns),
      })
      app.save(rec)
    }

    // 6. Mensagens por trilha do Fluxo WhatsApp da Donna
    const donnaFlowMessages = {
      tecnologia:
        'Boa escolha! Tecnologia é a trilha com mais demanda em Rondônia. Te indico começar por Lógica de Programação + JavaScript. Posso te enviar a grade?',
      redacao:
        'Excelente foco! Redação Nota 1000 abre portas para aprovação rápida em concursos e vestibulares. Quer conhecer o método das 5 etapas?',
      informatica:
        'Perfeito! Informática Essencial e Pacote Office são a base para qualquer rotina de escritório bem remunerada. Posso te enviar as vagas abertas?',
      concursos:
        'Parabéns pela decisão! Carreiras públicas oferecem a estabilidade que você procura. Vamos montar seu cronograma de estudos?',
      marketing:
        'Ótimo direcionamento! Marketing Digital e Vendas colocam você direto no mercado de trabalho e rendimentos rápidos. Deseja conferir o plano?',
    }

    try {
      const donnaSetting = app.findFirstRecordByFilter(
        'app_settings',
        "key = 'marketing_donna_flow_messages'",
      )
      if (donnaSetting) {
        donnaSetting.set('value_text', JSON.stringify(donnaFlowMessages))
        donnaSetting.set('value_bool', true)
        app.save(donnaSetting)
      }
    } catch {
      const rec = new Record(appSettings, {
        key: 'marketing_donna_flow_messages',
        description: 'Mensagens por trilha da assistente Donna no fluxo de WhatsApp',
        value_bool: true,
        value_text: JSON.stringify(donnaFlowMessages),
      })
      app.save(rec)
    }

    // 7. Sincronizar ordem padrão das abas no painel marketing_seo_panel_config
    // Garantindo que a lista comece com: Conteúdo, Backlinks, Concorrentes, Cupons, Campanhas, UTM Builder, Promoções, Social Proof, Automação, Auditoria Domínio, Prévia Meta Tags, Sitemap & Robots, Rastreamento
    const fullOrderedTabs = [
      { id: 'seo', name: 'Conteúdo', slug: 'seo', icon: 'Search', visible: true, order: 1 },
      {
        id: 'backlinks',
        name: 'Backlinks',
        slug: 'backlinks',
        icon: 'Network',
        visible: true,
        order: 2,
      },
      {
        id: 'competitors',
        name: 'Concorrentes',
        slug: 'competitors',
        icon: 'Users',
        visible: true,
        order: 3,
      },
      { id: 'coupons', name: 'Cupons', slug: 'coupons', icon: 'Ticket', visible: true, order: 4 },
      {
        id: 'campaigns',
        name: 'Campanhas',
        slug: 'campaigns',
        icon: 'Megaphone',
        visible: true,
        order: 5,
      },
      {
        id: 'utm-builder',
        name: 'UTM Builder',
        slug: 'utm-builder',
        icon: 'Link2',
        visible: true,
        order: 6,
      },
      {
        id: 'promotions',
        name: 'Promoções',
        slug: 'promotions',
        icon: 'Flame',
        visible: true,
        order: 7,
      },
      {
        id: 'social-proof',
        name: 'Social Proof',
        slug: 'social-proof',
        icon: 'ThumbsUp',
        visible: true,
        order: 8,
      },
      {
        id: 'automation',
        name: 'Automação',
        slug: 'automation',
        icon: 'Zap',
        visible: true,
        order: 9,
      },
      {
        id: 'domain-audit',
        name: 'Auditoria Domínio',
        slug: 'domain-audit',
        icon: 'Globe',
        visible: true,
        order: 10,
      },
      {
        id: 'meta-preview',
        name: 'Prévia Meta Tags',
        slug: 'meta-preview',
        icon: 'Eye',
        visible: true,
        order: 11,
      },
      {
        id: 'sitemap-robots',
        name: 'Sitemap & Robots',
        slug: 'sitemap-robots',
        icon: 'FileCode2',
        visible: true,
        order: 12,
      },
      {
        id: 'tracking',
        name: 'Rastreamento',
        slug: 'tracking',
        icon: 'Activity',
        visible: true,
        order: 13,
      },
      {
        id: 'keywords',
        name: 'Keywords',
        slug: 'keywords',
        icon: 'Target',
        visible: true,
        order: 14,
      },
      { id: 'audit', name: 'Auditoria SEO', slug: 'audit', icon: 'Scan', visible: true, order: 15 },
      {
        id: 'schema',
        name: 'Schema Markup',
        slug: 'schema',
        icon: 'Code2',
        visible: true,
        order: 16,
      },
      {
        id: 'ai-seo',
        name: 'IA & Conteúdo',
        slug: 'ai-seo',
        icon: 'Brain',
        visible: true,
        order: 17,
      },
      {
        id: 'dashboard',
        name: 'Dashboard',
        slug: 'dashboard',
        icon: 'BarChart3',
        visible: true,
        order: 18,
      },
    ]

    try {
      const panelSetting = app.findFirstRecordByFilter(
        'app_settings',
        "key = 'marketing_seo_panel_config'",
      )
      if (panelSetting) {
        panelSetting.set(
          'value_text',
          JSON.stringify({
            title: 'Marketing & SEO',
            subtitle:
              'Gestão completa: rastreamento, SEO, cupons, campanhas, UTMs, promoções e automações.',
            tabs: fullOrderedTabs,
            updated_at: new Date().toISOString(),
          }),
        )
        panelSetting.set('value_bool', true)
        app.save(panelSetting)
      }
    } catch {
      // Se não existir, será criado
    }
  },
  (app) => {
    // Reversão
  },
)
