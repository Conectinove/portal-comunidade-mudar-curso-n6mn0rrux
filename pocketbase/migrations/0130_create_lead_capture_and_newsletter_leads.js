migrate(
  (app) => {
    // 1. Coleção lead_capture_settings (configurações do Admin Master - singleton)
    // Regras: list/view públicas para o frontend renderizar nas rotas configuradas;
    // create/update/delete apenas usuários autenticados (Admin Master)
    let settingsCol
    try {
      settingsCol = app.findCollectionByNameOrId('lead_capture_settings')
    } catch (_) {
      settingsCol = new Collection({
        name: 'lead_capture_settings',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          // Faixa de Newsletter
          { name: 'band_enabled', type: 'bool' },
          { name: 'band_routes', type: 'json' }, // array de rotas ex: ["/catalogo", "/comunidade", "/comunidade/feed"]
          { name: 'band_title', type: 'text' },
          { name: 'band_subtitle', type: 'text' },
          { name: 'band_button_text', type: 'text' },

          // Popup Modal (Exit Intent / Timer / Scroll)
          { name: 'popup_enabled', type: 'bool' },
          { name: 'popup_routes', type: 'json' },
          {
            name: 'popup_trigger',
            type: 'select',
            values: ['exit_intent', 'delay', 'scroll'],
            maxSelect: 1,
          },
          { name: 'popup_delay_seconds', type: 'number', min: 1, max: 120, onlyInt: true },
          { name: 'popup_scroll_percent', type: 'number', min: 10, max: 95, onlyInt: true },
          {
            name: 'popup_frequency',
            type: 'select',
            values: ['once_per_visitor', 'every_visit'],
            maxSelect: 1,
          },
          { name: 'popup_badge', type: 'text' },
          { name: 'popup_title', type: 'text' },
          { name: 'popup_subtitle', type: 'text' },
          { name: 'popup_card_label', type: 'text' },
          { name: 'popup_card_title', type: 'text' },
          { name: 'popup_button_text', type: 'text' },

          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(settingsCol)

      // Seed singleton padrão fiel aos screenshots e requisitos
      const record = new Record(settingsCol, {
        band_enabled: true,
        band_routes: ['/catalogo', '/comunidade', '/comunidade/feed', '/cursos/:slug', '/lp/:slug'],
        band_title: 'Receba os melhores conteúdos sobre Carreiras e Tecnologia.',
        band_subtitle:
          'Inscreva-se e receba com exclusividade toda semana a MudarCurso News no seu e-mail.',
        band_button_text: 'INSCREVA–SE',

        popup_enabled: true,
        popup_routes: [
          '/catalogo',
          '/comunidade',
          '/comunidade/feed',
          '/cursos/:slug',
          '/lp/:slug',
        ],
        popup_trigger: 'exit_intent',
        popup_delay_seconds: 15,
        popup_scroll_percent: 50,
        popup_frequency: 'once_per_visitor',
        popup_badge: '🎁 📚 Conteúdo Exclusive',
        popup_title: 'Não vá embora ainda!',
        popup_subtitle:
          'Cadastre-se e receba conteúdos exclusivos sobre carreira e desenvolvimento profissional',
        popup_card_label: 'MATERIAL EXCLUSIVE',
        popup_card_title: 'Guia de Carreiras Criativas + Newsletter Semanal',
        popup_button_text: 'Quero Receber →',
      })
      app.save(record)
    }

    // 2. Coleção newsletter_leads (captura de leads)
    // Regras: criação pública (visitante anônimo pode cadastrar email);
    // list/view/update/delete apenas usuários autenticados (admin/admin master)
    let leadsCol
    try {
      leadsCol = app.findCollectionByNameOrId('newsletter_leads')
    } catch (_) {
      leadsCol = new Collection({
        name: 'newsletter_leads',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: '', // visitante não logado PODE se inscrever
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'name', type: 'text' },
          { name: 'email', type: 'email', required: true },
          { name: 'whatsapp', type: 'text' },
          { name: 'channel', type: 'select', values: ['email', 'whatsapp'], maxSelect: 1 },
          { name: 'area_interesse', type: 'text' },
          { name: 'source', type: 'text' }, // "faixa" ou "popup"
          { name: 'page', type: 'text' }, // rota onde capturou, ex: /catalogo
          { name: 'referrer', type: 'text' },
          { name: 'utm_source', type: 'text' },
          { name: 'utm_medium', type: 'text' },
          { name: 'utm_campaign', type: 'text' },
          { name: 'utm_term', type: 'text' },
          { name: 'utm_content', type: 'text' },

          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_newsletter_leads_email ON newsletter_leads (email)',
          'CREATE INDEX idx_newsletter_leads_source ON newsletter_leads (source)',
          'CREATE INDEX idx_newsletter_leads_created ON newsletter_leads (created DESC)',
        ],
      })
      app.save(leadsCol)
    }
  },
  (app) => {
    try {
      const s = app.findCollectionByNameOrId('lead_capture_settings')
      if (s) app.delete(s)
    } catch (_) {}
    try {
      const l = app.findCollectionByNameOrId('newsletter_leads')
      if (l) app.delete(l)
    } catch (_) {}
  },
)
