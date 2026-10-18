migrate(
  (app) => {
    // 1. Garantir configurações padrão do Painel Marketing & SEO em app_settings
    const appSettings = app.findCollectionByNameOrId('app_settings')

    const defaultTabs = [
      {
        id: 'dashboard',
        name: 'Dashboard',
        slug: 'dashboard',
        icon: 'BarChart3',
        visible: true,
        order: 1,
      },
      {
        id: 'tracking',
        name: 'Rastreamento',
        slug: 'tracking',
        icon: 'Activity',
        visible: true,
        order: 2,
      },
      { id: 'seo', name: 'SEO', slug: 'seo', icon: 'Search', visible: true, order: 3 },
      {
        id: 'keywords',
        name: 'Keywords',
        slug: 'keywords',
        icon: 'Target',
        visible: true,
        order: 4,
      },
      { id: 'audit', name: 'Auditoria SEO', slug: 'audit', icon: 'Scan', visible: true, order: 5 },
      {
        id: 'schema',
        name: 'Schema Markup',
        slug: 'schema',
        icon: 'Code2',
        visible: true,
        order: 6,
      },
      {
        id: 'ai-seo',
        name: 'IA & Conteúdo',
        slug: 'ai-seo',
        icon: 'Brain',
        visible: true,
        order: 7,
      },
      {
        id: 'backlinks',
        name: 'Backlinks',
        slug: 'backlinks',
        icon: 'Network',
        visible: true,
        order: 8,
      },
      {
        id: 'competitors',
        name: 'Concorrentes',
        slug: 'competitors',
        icon: 'Users',
        visible: true,
        order: 9,
      },
      { id: 'coupons', name: 'Cupons', slug: 'coupons', icon: 'Ticket', visible: true, order: 10 },
      {
        id: 'campaigns',
        name: 'Campanhas',
        slug: 'campaigns',
        icon: 'Megaphone',
        visible: true,
        order: 11,
      },
      {
        id: 'utm-builder',
        name: 'UTM Builder',
        slug: 'utm-builder',
        icon: 'Link2',
        visible: true,
        order: 12,
      },
      {
        id: 'promotions',
        name: 'Promoções',
        slug: 'promotions',
        icon: 'Flame',
        visible: true,
        order: 13,
      },
      {
        id: 'social-proof',
        name: 'Social Proof',
        slug: 'social-proof',
        icon: 'ThumbsUp',
        visible: true,
        order: 14,
      },
      {
        id: 'automation',
        name: 'Automação',
        slug: 'automation',
        icon: 'Zap',
        visible: true,
        order: 15,
      },
      {
        id: 'domain-audit',
        name: 'Auditoria Domínio',
        slug: 'domain-audit',
        icon: 'Globe',
        visible: true,
        order: 16,
      },
      {
        id: 'meta-preview',
        name: 'Prévia Meta Tags',
        slug: 'meta-preview',
        icon: 'Eye',
        visible: true,
        order: 17,
      },
      {
        id: 'sitemap-robots',
        name: 'Sitemap & Robots',
        slug: 'sitemap-robots',
        icon: 'FileCode2',
        visible: true,
        order: 18,
      },
    ]

    const marketingConfig = {
      title: 'Marketing & SEO',
      subtitle:
        'Gestão completa: rastreamento, SEO, cupons, campanhas, UTMs, promoções e automações.',
      tabs: defaultTabs,
      updated_at: new Date().toISOString(),
    }

    try {
      const existing = app.findFirstRecordByFilter(
        'app_settings',
        "key = 'marketing_seo_panel_config'",
      )
      if (existing) {
        existing.set('value_text', JSON.stringify(marketingConfig))
        existing.set('value_bool', true)
        app.save(existing)
      }
    } catch {
      const record = new Record(appSettings, {
        key: 'marketing_seo_panel_config',
        description:
          'Configuração completa de abas, título e visibilidade do painel Marketing & SEO',
        value_bool: true,
        value_text: JSON.stringify(marketingConfig),
      })
      app.save(record)
    }

    // 2. Garantir campanhas e métricas de referência no marketing_campaigns
    const marketingCampaigns = app.findCollectionByNameOrId('marketing_campaigns')

    const targetCampaigns = [
      {
        nome: 'Lançamento Curso Propósito',
        tipo: 'lancamento',
        status: 'Enviada',
        objetivo: '💰 Conversões (Vendas)',
        plataforma: 'E-mail Marketing & WhatsApp',
        orcamento_diario: 100,
        orcamento_total: 1500,
        duracao_dias: 15,
        publico_alvo: 'Base cadastrada e inscritos recentes na lista VIP',
        headline: 'Descubra seu Propósito — Da Paixão ao Negócio Lucrativo',
        descricao: 'Campanha oficial de lançamento com oferta promocional e bônus de aceleração.',
        cta: 'Garantir Vaga com Desconto',
        clicks_count: 387,
        conversoes_count: 1456,
        // Usaremos segmentacao JSON para guardar métricas complementares pedidas no dashboard:
        segmentacao: {
          enviados: 2340,
          aberturas: 1456,
          cliques: 387,
          taxa_str: '62.2%',
          taxa: 62.2,
        },
      },
      {
        nome: 'Black Friday 2026',
        tipo: 'data_sazonal',
        status: 'Agendada',
        objetivo: '💰 Conversões (Vendas)',
        plataforma: 'Multicanal (Meta Ads, E-mail, Portal)',
        orcamento_diario: 300,
        orcamento_total: 6000,
        duracao_dias: 7,
        publico_alvo: 'Todos os leads e visitantes dos últimos 180 dias',
        headline: 'A maior oferta do ano no MudarCurso',
        descricao: 'Descontos de até 60% em todas as trilhas e cursos profissionalizantes.',
        cta: 'Entrar na Lista VIP Black Friday',
        clicks_count: 0,
        conversoes_count: 0,
        segmentacao: {
          enviados: 5120,
          aberturas: 0,
          cliques: 0,
          taxa_str: '0.0%',
          taxa: 0.0,
        },
      },
      {
        nome: 'Reengajamento Inativos',
        tipo: 'reengajamento',
        status: 'Rascunho',
        objetivo: 'Engajamento e Retenção',
        plataforma: 'E-mail Marketing',
        orcamento_diario: 30,
        orcamento_total: 300,
        duracao_dias: 30,
        publico_alvo: 'Alunos sem login há mais de 21 dias',
        headline: 'Sentimos sua falta na comunidade de estudos',
        descricao: 'Novo cronograma liberado e novos simulados semanais disponíveis.',
        cta: 'Voltar aos Estudos Agora',
        clicks_count: 0,
        conversoes_count: 0,
        segmentacao: {
          enviados: 890,
          aberturas: 0,
          cliques: 0,
          taxa_str: '0.0%',
          taxa: 0.0,
        },
      },
    ]

    for (let i = 0; i < targetCampaigns.length; i++) {
      const item = targetCampaigns[i]
      try {
        const existing = app.findFirstRecordByFilter('marketing_campaigns', `nome = '${item.nome}'`)
        if (existing) {
          existing.set('status', item.status)
          existing.set('clicks_count', item.clicks_count)
          existing.set('conversoes_count', item.conversoes_count)
          existing.set('segmentacao', item.segmentacao)
          app.save(existing)
        }
      } catch {
        const record = new Record(marketingCampaigns, item)
        app.save(record)
      }
    }

    // 3. Garantir Cupons de referência (3 ativos)
    const coupons = app.findCollectionByNameOrId('coupons')
    const defaultCoupons = [
      {
        code: 'SERPRO10',
        description: '10% de desconto exclusivo para o curso SERPRÓ',
        discount_type: 'percentage',
        discount_value: 10,
        max_uses: 100,
        used_count: 0,
        active: true,
        course_slug: 'serpro',
      },
      {
        code: 'PLANNER20',
        description: 'R$ 20,00 de desconto em qualquer inscrição',
        discount_type: 'fixed',
        discount_value: 20,
        max_uses: 50,
        used_count: 0,
        active: true,
        course_slug: '',
      },
      {
        code: 'BEMVINDO15',
        description: '15% de boas-vindas para novos alunos',
        discount_type: 'percentage',
        discount_value: 15,
        max_uses: 200,
        used_count: 0,
        active: true,
        course_slug: '',
      },
    ]

    for (let j = 0; j < defaultCoupons.length; j++) {
      const cp = defaultCoupons[j]
      try {
        const existing = app.findFirstRecordByFilter('coupons', `code = '${cp.code}'`)
        if (existing) {
          existing.set('active', true)
          existing.set('used_count', 0)
          app.save(existing)
        }
      } catch {
        const record = new Record(coupons, cp)
        app.save(record)
      }
    }

    // 4. Garantir Promoções Ativas e Métricas em app_settings
    const defaultPromotions = [
      {
        id: 'promo-flash-sale',
        nome: 'Flash Sale Março',
        badge: '40% OFF',
        descricao: '⚡ FLASH SALE: 40% OFF em todos os cursos!',
        usosAtuais: 89,
        usosLimite: 200,
        usosTexto: '89/200',
        progresso: 44.5,
        ativa: true,
        expiraEm: '2026-03-31T23:59:59.000Z',
      },
      {
        id: 'promo-indique-ganhe',
        nome: 'Indique e Ganhe',
        badge: '15% OFF',
        descricao: '🎁 Indique um amigo e ambos ganham 15% OFF',
        usosAtuais: 234,
        usosLimite: null,
        usosTexto: '234/∞',
        progresso: 65,
        ativa: true,
        expiraEm: null,
      },
    ]

    try {
      const existingPromo = app.findFirstRecordByFilter(
        'app_settings',
        "key = 'marketing_active_promotions'",
      )
      if (existingPromo) {
        existingPromo.set('value_text', JSON.stringify(defaultPromotions))
        existingPromo.set('value_bool', true)
        app.save(existingPromo)
      }
    } catch {
      const record = new Record(appSettings, {
        key: 'marketing_active_promotions',
        description: 'Lista e status de promoções ativas exibidas no painel Marketing & SEO',
        value_bool: true,
        value_text: JSON.stringify(defaultPromotions),
      })
      app.save(record)
    }
  },
  (app) => {
    // Revert
  },
)
