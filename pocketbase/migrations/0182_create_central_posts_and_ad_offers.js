migrate(
  (app) => {
    // 1. Criar coleção central_posts (posts do boletim com estilo avançado)
    try {
      const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
      const centralPostsCol = new Collection({
        name: 'central_posts',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'title', type: 'text', required: true },
          { name: 'subtitle', type: 'text' },
          { name: 'slug', type: 'text' },
          {
            name: 'status',
            type: 'select',
            values: ['rascunho', 'publicado', 'agendado'],
            maxSelect: 1,
          },
          { name: 'author', type: 'relation', collectionId: usersCol.id, maxSelect: 1 },
          { name: 'content_html', type: 'editor' },
          { name: 'content_text', type: 'text' },
          { name: 'words_count', type: 'number' },
          { name: 'preview_text', type: 'text' },
          { name: 'canvas_bg_color', type: 'text' }, // ex: #6B03ED
          { name: 'post_bg_color', type: 'text' }, // ex: #F8EAFF
          { name: 'border_color', type: 'text' }, // ex: #6B03ED
          { name: 'margin_px', type: 'number' }, // ex: 51
          { name: 'margin_mode', type: 'text' }, // all | individual
          { name: 'padding_px', type: 'number' }, // ex: 30
          { name: 'padding_mode', type: 'text' }, // all | vertical | horizontal
          { name: 'border_radius_px', type: 'number' }, // ex: 10
          { name: 'border_width_px', type: 'number' }, // ex: 0
          { name: 'advanced_styles', type: 'json' },
          { name: 'recipients_count', type: 'number' },
          { name: 'open_rate', type: 'number' },
          { name: 'click_rate', type: 'number' },
          { name: 'unsubscribe_rate', type: 'number' },
          { name: 'published_at', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_central_posts_status ON central_posts (status)',
          'CREATE INDEX idx_central_posts_created ON central_posts (created DESC)',
        ],
      })
      app.save(centralPostsCol)
    } catch (err) {
      console.log('central_posts collection setup note:', err)
    }

    // 2. Criar coleção central_ad_offers (ofertas da Rede de Anúncios)
    try {
      const adOffersCol = new Collection({
        name: 'central_ad_offers',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'partner_name', type: 'text', required: true },
          { name: 'partner_logo_text', type: 'text' },
          { name: 'partner_category', type: 'text' },
          { name: 'headline', type: 'text' },
          { name: 'payout_text', type: 'text', required: true }, // ex: Ganhe US$ 1,87 por clique
          { name: 'payout_cpc', type: 'number' },
          { name: 'payout_type', type: 'select', values: ['cpc', 'cpm', 'fixo'], maxSelect: 1 },
          { name: 'earnings_cap_text', type: 'text' }, // ex: Ganhos ilimitados
          { name: 'cta_text', type: 'text' },
          { name: 'target_url', type: 'text' },
          { name: 'accent_color', type: 'text' },
          { name: 'badge_text', type: 'text' },
          { name: 'active', type: 'bool' },
          { name: 'order', type: 'number' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_central_ad_offers_order ON central_ad_offers (order, created)'],
      })
      app.save(adOffersCol)
    } catch (err) {
      console.log('central_ad_offers collection setup note:', err)
    }

    // 3. Seed inicial das ofertas de anúncios exibidas nas capturas do beehiiv
    try {
      const offersCol = app.findCollectionByNameOrId('central_ad_offers')
      const count = app.countRecords('central_ad_offers')
      if (count === 0) {
        const seedOffers = [
          {
            partner_name: 'Partícula para Homens',
            partner_logo_text: 'PARTICLE',
            partner_category: 'Saúde & Bem-estar',
            headline: 'Cuidados pessoais masculinos de alta performance',
            payout_text: 'Ganhe US$ 1,87 por clique',
            payout_cpc: 1.87,
            payout_type: 'cpc',
            earnings_cap_text: 'Ganhos ilimitados',
            cta_text: 'Reivindicar anúncio',
            target_url: 'https://www.particleformen.com',
            accent_color: '#111827',
            badge_text: 'Em alta',
            active: true,
            order: 1,
          },
          {
            partner_name: 'Kalshi',
            partner_logo_text: 'Kalshi',
            partner_category: 'Mercados & Finanças',
            headline: 'Negocie eventos reais no primeiro mercado regulamentado dos EUA',
            payout_text: 'Ganhe US$ 2,25 por clique',
            payout_cpc: 2.25,
            payout_type: 'cpc',
            earnings_cap_text: 'Ganhos ilimitados',
            cta_text: 'Reivindicar anúncio',
            target_url: 'https://kalshi.com',
            accent_color: '#10b981',
            badge_text: 'Mais rentável',
            active: true,
            order: 2,
          },
          {
            partner_name: 'Frente (Front)',
            partner_logo_text: 'Front',
            partner_category: 'Comunicação & SaaS',
            headline: 'A plataforma de comunicação com o cliente que equipes amam',
            payout_text: 'Ganhe US$ 2,06 por clique',
            payout_cpc: 2.06,
            payout_type: 'cpc',
            earnings_cap_text: 'Ganhos ilimitados',
            cta_text: 'Reivindicar anúncio',
            target_url: 'https://front.com',
            accent_color: '#6366f1',
            badge_text: 'Parceiro Oficial',
            active: true,
            order: 3,
          },
          {
            partner_name: 'Wispr Flow',
            partner_logo_text: 'Wispr Flow',
            partner_category: 'Produtividade & IA',
            headline: 'Ditado por IA 3x mais rápido que digitação manual em qualquer app',
            payout_text: 'Ganhe US$ 2,15 por clique',
            payout_cpc: 2.15,
            payout_type: 'cpc',
            earnings_cap_text: 'Ganhos ilimitados',
            cta_text: 'Reivindicar anúncio',
            target_url: 'https://wisprflow.ai',
            accent_color: '#8b5cf6',
            badge_text: 'Novo',
            active: true,
            order: 4,
          },
        ]

        for (const item of seedOffers) {
          const record = new Record(offersCol, item)
          app.save(record)
        }
      }
    } catch (err) {
      console.log('Seed central_ad_offers error:', err)
    }

    // 4. Seed de um post de exemplo para o editor e painel
    try {
      const postsCol = app.findCollectionByNameOrId('central_posts')
      const count = app.countRecords('central_posts')
      if (count === 0) {
        const samplePost = new Record(postsCol, {
          title: 'PÍLULAS INSPIRE-ME AÇÃO!',
          subtitle: 'Você tem dois minutos? Comece suas manhãs com uma DOSE de inspiração',
          slug: 'pilulas-inspire-me-acao',
          status: 'publicado',
          words_count: 662,
          preview_text:
            'Você tem dois minutos? Comece suas manhãs com uma DOSE de inspiração carregada de energia nuclear que vai acender o seu dia.',
          canvas_bg_color: '#6B03ED',
          post_bg_color: '#F8EAFF',
          border_color: '#6B03ED',
          margin_px: 51,
          margin_mode: 'individual',
          padding_px: 30,
          padding_mode: 'all',
          border_radius_px: 10,
          border_width_px: 0,
          advanced_styles: {
            canvasBg: '#6B03ED',
            postBg: '#F8EAFF',
            borderColor: '#6B03ED',
            margin: 51,
            padding: 30,
            borderRadius: 10,
            borderWidth: 0,
            fontFamily: 'Inter',
            textColor: '#1f1035',
          },
          recipients_count: 4,
          open_rate: 75.0,
          click_rate: 100.0,
          unsubscribe_rate: 0.0,
          published_at: new Date().toISOString(),
        })
        app.save(samplePost)
      }
    } catch (err) {
      console.log('Seed central_posts error:', err)
    }
  },
  (app) => {
    try {
      const p = app.findCollectionByNameOrId('central_posts')
      if (p) app.delete(p)
    } catch (_) {}
    try {
      const a = app.findCollectionByNameOrId('central_ad_offers')
      if (a) app.delete(a)
    } catch (_) {}
  },
)
