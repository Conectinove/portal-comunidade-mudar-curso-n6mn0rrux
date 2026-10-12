// pocketbase/migrations/0127_lab_config_pedagogico_defaults.js
// Enriquece o JSON `config` dos registros existentes de lab_configs com os
// grupos novos do painel Admin Master: Sistema de Avaliação, Trilha de
// Aprendizagem, Metodologia Ativa, Configuração do Portal (identidade/SEO),
// Informações do Portal, Tema & Cores, Tipografia, Layout & Componentes,
// Código Personalizado e Módulos (19 módulos em 7 grupos).
migrate(
  (app) => {
    const DEFAULTS = {
      avaliacao: {
        grading_system: 'percentual',
        min_grade: 70,
        quiz_attempts: 3,
        quiz_time_limit: 30,
        attendance_required: false,
        min_attendance: 75,
        auto_certificate: false,
        min_progress: 100,
      },
      trilha: { sequential_modules: false, prerequisites: false, drip_content: false },
      metodologia: {
        competency_tracks: false,
        skill_mapping: false,
        peer_review: false,
        laboratories: true,
      },
      portal: {
        name: 'CtLabs',
        route: '/ctlabs',
        description: 'Laboratório de cursos, editor avançado e certificação',
        meta_title: '',
        meta_description: '',
        og_image: '',
        keywords: 'cursos, ead, online',
        canonical_url: '',
        published: true,
        featured_home: false,
        noindex: false,
        tagline: '',
        welcome_message: '',
        logo_url: '',
        favicon_url: '',
        whatsapp: '(69) 90000-0000',
        contact_email: 'contato@mudarcurso.com.br',
        course_ids: '',
        max_students: 100,
        timezone: 'America/Sao_Paulo',
        language: 'pt-BR',
        maintenance_mode: false,
      },
      portal_tema: {
        palette: 'violet',
        primary_color: '#8b5cf6',
        accent_color: '#ec4899',
        display_font: 'Plus Jakarta Sans',
        body_font: 'DM Sans',
        base_font_size: 16,
      },
      portal_layout: {
        border_radius: 12,
        density: 'confortavel',
        hero_style: 'gradiente',
        card_style: 'elevado',
        nav_position: 'topo',
        dark_mode_default: false,
        animations: true,
      },
      portal_codigo: { custom_css: '', header_script: '', footer_script: '' },
      modulos: {
        quizzes_interativos: true,
        certificados: true,
        laboratorio_pratico: true,
        scorm_xapi: false,
        gamificacao: true,
        streaks_habitos: true,
        mentoria: false,
        portfolio: true,
        foruns: true,
        aulas_ao_vivo: false,
        pagamentos: true,
        chat: true,
        analytics: true,
        webhooks: false,
        notificacoes: true,
        assistente_ia: true,
        marketplace: false,
        blog_conteudo: false,
        calendario: true,
        two_fa_required: false,
        ip_whitelisting: false,
        session_timeout_min: 30,
        upload_limit_mb: 10,
        rate_limiting_api: true,
        requests_per_min: 60,
        cdn_ativo: true,
        cache_strategy: 'em_memoria',
        backup_automatico: 'diario',
        white_label: false,
        multi_tenant: false,
        custom_domain: '',
        maintenance_mode_module: false,
        debug_mode: false,
        raw_json: '',
      },
    }

    const GROUP_KEYS = Object.keys(DEFAULTS)
    const records = app.findRecordsByFilter('lab_configs', '', '', 200, 0)

    for (const rec of records) {
      let config = {}
      try {
        const raw = rec.get('config')
        if (raw) config = raw
      } catch (_) {
        config = {}
      }
      if (typeof config !== 'object' || config === null) config = {}

      let changed = false
      for (const key of GROUP_KEYS) {
        if (config[key] === undefined || config[key] === null) {
          config[key] = DEFAULTS[key]
          changed = true
        }
      }
      if (changed) {
        rec.set('config', config)
        app.save(rec)
        console.log('lab_configs: grupos novos aplicados ao registro ' + rec.id)
      }
    }
  },
  (app) => {
    // Down: remove apenas os grupos novos do JSON (best effort).
    try {
      const records = app.findRecordsByFilter('lab_configs', '', '', 200, 0)
      for (const rec of records) {
        let config = rec.get('config')
        if (!config || typeof config !== 'object') continue
        const cleaned = {}
        const drop = [
          'avaliacao',
          'trilha',
          'metodologia',
          'portal',
          'portal_tema',
          'portal_layout',
          'portal_codigo',
          'modulos',
        ]
        for (const k of Object.keys(config)) {
          if (drop.indexOf(k) === -1) cleaned[k] = config[k]
        }
        rec.set('config', cleaned)
        app.save(rec)
      }
    } catch (_) {}
  },
)
