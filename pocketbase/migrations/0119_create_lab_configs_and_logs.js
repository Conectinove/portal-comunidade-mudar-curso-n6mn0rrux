// pocketbase/migrations/0119_create_lab_configs_and_logs.js
migrate(
  (app) => {
    // 1. lab_configs
    if (!app.hasTable('lab_configs')) {
      const labConfigs = new Collection({
        name: 'lab_configs',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'lab_slug', type: 'text', required: true },
          { name: 'name', type: 'text', required: true },
          { name: 'default_class', type: 'text' },
          { name: 'description', type: 'text' },
          { name: 'levels', type: 'json' },
          { name: 'config', type: 'json' },
          { name: 'is_published', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_lab_configs_slug ON lab_configs (lab_slug)'],
      })
      app.save(labConfigs)
    }

    // 2. lab_event_logs
    if (!app.hasTable('lab_event_logs')) {
      const labEventLogs = new Collection({
        name: 'lab_event_logs',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          { name: 'lab_id', type: 'text' },
          { name: 'event', type: 'text', required: true },
          { name: 'request_id', type: 'text' },
          { name: 'simulated', type: 'bool' },
          { name: 'status_code', type: 'number' },
          { name: 'payload', type: 'json' },
          { name: 'delivery_info', type: 'json' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_lab_event_logs_event ON lab_event_logs (event)',
          'CREATE INDEX idx_lab_event_logs_created ON lab_event_logs (created)',
        ],
      })
      app.save(labEventLogs)
    }

    // 3. Seed inicial do lab de digitação CtOnline caso não exista
    const configsCol = app.findCollectionByNameOrId('lab_configs')
    try {
      app.findFirstRecordByData('lab_configs', 'lab_slug', 'digitacao')
    } catch (_) {
      const seedRec = new Record(configsCol)
      seedRec.set('lab_slug', 'digitacao')
      seedRec.set('name', 'Lab de Digitação CtOnline')
      seedRec.set('default_class', 'Turma Alpha — Digitação Profissional')
      seedRec.set(
        'description',
        'Laboratório prático de digitação com teclado virtual ABNT2, métricas em tempo real (WPM, precisão) e gamificação completa.',
      )
      seedRec.set('is_published', false)
      seedRec.set('levels', [
        { id: 'iniciante', name: 'Iniciante', min_wpm: 20, min_acc: 85, lessons_count: 12 },
        { id: 'intermediario', name: 'Intermediário', min_wpm: 40, min_acc: 92, lessons_count: 15 },
        {
          id: 'avancado',
          name: 'Avançado / Profissional',
          min_wpm: 65,
          min_acc: 96,
          lessons_count: 18,
        },
        { id: 'mestre', name: 'Mestre da Velocidade', min_wpm: 85, min_acc: 98, lessons_count: 10 },
      ])
      seedRec.set('config', {
        geral: {
          timer_enabled: true,
          timer_seconds: 60,
          sound_effects: true,
          sound_volume: 70,
          keyboard_layout: 'ABNT2',
          virtual_keyboard_visible: true,
          highlight_key: true,
          live_wpm: true,
          live_accuracy: true,
          backspace_penalty: true,
          strict_case: true,
          theme_mode: 'system',
          contrast_mode: 'high',
          font_size: 'medium',
          min_screen_width: 380,
        },
        programas: [
          {
            id: 'prog_iniciante',
            name: 'Digitação Básica: Linha Guia',
            total_modules: 4,
            lessons_count: 16,
            active: true,
          },
          {
            id: 'prog_superior',
            name: 'Linha Superior e Inferior',
            total_modules: 4,
            lessons_count: 16,
            active: true,
          },
          {
            id: 'prog_numeros',
            name: 'Números e Símbolos ABNT2',
            total_modules: 3,
            lessons_count: 12,
            active: true,
          },
          {
            id: 'prog_aceleracao',
            name: 'Aceleração & Resistência Profissional',
            total_modules: 5,
            lessons_count: 20,
            active: true,
          },
        ],
        tema: {
          primary_color: '#8b5cf6',
          secondary_color: '#a855f7',
          accent_color: '#ec4899',
          background_style: 'portal_violet',
          dark_mode_supported: true,
          font_family: 'Quicksand, Inter, sans-serif',
          card_border_radius: '16px',
        },
        recursos: {
          cronometro: { enabled: true, countdown_beeps: true, auto_stop_on_finish: true },
          teclado_virtual: { enabled: true, show_hands: true, abnt2_cedilla: true },
          sons_audio: {
            enabled: true,
            click_type: 'mechanical',
            error_beep: true,
            fanfare_on_win: true,
          },
          sessao_fluxo: { auto_advance: true, repeat_on_fail: true, min_pass_accuracy: 90 },
          acessibilidade: { high_contrast: true, screen_reader_hints: true, focus_ring: true },
          conectividade: { offline_mode: true, sync_on_reconnect: true },
        },
        avancado: {
          webhook_url: 'https://api.exemplo.com/hooks/lab',
          webhook_secret: 'whsec_lab_typing_online_prod',
          webhook_events: ['course.generated', 'lesson.completed', 'streak.milestone'],
          simulation_mode: true,
          lms_integration: true,
          whatsapp_alerts: true,
          ga4_measurement_id: 'G-TYPINGLAB01',
        },
        gamificacao: {
          xp_per_lesson: 50,
          bonus_speed_xp: 20,
          bonus_streak_xp: 15,
          badges_enabled: true,
          streaks_enabled: true,
          sound_level_up: true,
          leaderboard_enabled: true,
        },
        pedagogico: {
          avaliacao_criterios:
            'Média ponderada entre WPM líquido (peso 60%) e acurácia mínima de 90% (peso 40%).',
          ementa:
            'Domínio ergonômico, posicionamento das mãos na linha guia (ASDF JKLÇ), digitação sem olhar para o teclado, números e pontuação técnica.',
          bibliografia:
            'Manual de Ergonomia no Trabalho (NR-17); Técnicas Avançadas de Digitação Corporativa CtOnline.',
          materiais:
            'Apostila em PDF com exercícios complementares, guia de atalhos ABNT2 e folhas de metas semanais.',
          pre_requisitos:
            'Nenhum pré-requisito técnico; recomendado acesso a computador ou tablet com teclado físico/virtual.',
        },
        professor: {
          responsavel: 'Equipe Pedagógica CtOnline / MudarCurso',
          orientacoes:
            'Incentive o aluno a priorizar a precisão acima dos 95% antes de tentar aumentar o WPM bruto.',
          contato_suporte: 'suporte@mudarcurso.com.br',
          auto_feedback: true,
        },
        admin_master: {
          institution_name: 'MudarCurso Educação Tecnológica',
          cnpj: '48.914.821/0001-09',
          logo_url: 'https://portal.mudarcurso.com.br/logo.png',
          favicon_url: 'https://portal.mudarcurso.com.br/favicon.ico',
          footer_text: '© 2026 MudarCurso — Todos os direitos reservados. Plataforma CtOnline v2.0',
          rbac_roles: [
            { role: 'admin_master', label: 'Admin Master', permissions: ['all'] },
            {
              role: 'admin',
              label: 'Administrador',
              permissions: ['edit_config', 'view_logs', 'publish'],
            },
            {
              role: 'instructor',
              label: 'Professor / Instrutor',
              permissions: ['view_pedagogico', 'edit_pedagogico'],
            },
            {
              role: 'pedagogico',
              label: 'Coordenação Pedagógica',
              permissions: ['edit_ementa', 'edit_criterios'],
            },
            { role: 'student', label: 'Aluno', permissions: ['run_lab', 'view_ranking'] },
            { role: 'visitor', label: 'Visitante', permissions: ['preview_only'] },
          ],
        },
        publicacao: {
          slug: 'typing-lab',
          visibility: 'authenticated_only',
          is_published: false,
          custom_domain: 'https://www.mudarcurso.com.br/typing-lab',
          seo_title: 'Lab Prático de Digitação Profissional — CtOnline',
          seo_description:
            'Pratique digitação profissional, meça seu WPM e ganhe certificados no laboratório interativo CtOnline.',
          pages: [
            {
              id: 'p1',
              title: 'Home do Laboratório',
              slug: '',
              seo_description: 'Visão principal de prática',
              published: true,
            },
            {
              id: 'p2',
              title: 'Ranking Geral WPM',
              slug: 'ranking',
              seo_description: 'Classificação dos melhores digitadores',
              published: true,
            },
            {
              id: 'p3',
              title: 'Certificado Oficial',
              slug: 'certificado',
              seo_description: 'Validação de velocidade e certificado',
              published: true,
            },
          ],
        },
      })
      app.save(seedRec)
    }
  },
  (app) => {
    try {
      const logs = app.findCollectionByNameOrId('lab_event_logs')
      app.delete(logs)
    } catch (_) {}
    try {
      const configs = app.findCollectionByNameOrId('lab_configs')
      app.delete(configs)
    } catch (_) {}
  },
)
