migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')

    // 1. Coleção community_webinars
    const webinars = new Collection({
      name: 'community_webinars',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor' || created_by = @request.auth.id || @request.auth.id != '')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor' || created_by = @request.auth.id)",
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'description', type: 'text' },
        { name: 'event_date', type: 'date', required: true },
        { name: 'duration_minutes', type: 'number' },
        { name: 'speaker', type: 'text' },
        { name: 'cover_url', type: 'url' },
        { name: 'live_url', type: 'url' },
        {
          name: 'platform',
          type: 'select',
          values: ['zoom', 'youtube', 'google_meet', 'outro'],
          maxSelect: 1,
        },
        { name: 'registration_ids', type: 'json' },
        { name: 'max_participants', type: 'number' },
        {
          name: 'status',
          type: 'select',
          values: ['scheduled', 'live', 'finished', 'cancelled'],
          maxSelect: 1,
        },
        {
          name: 'created_by',
          type: 'relation',
          collectionId: usersCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_comm_webinars_date ON community_webinars (event_date)',
        'CREATE INDEX idx_comm_webinars_status ON community_webinars (status)',
        'CREATE INDEX idx_comm_webinars_creator ON community_webinars (created_by)',
      ],
    })
    app.save(webinars)

    // 2. Coleção forum_categories
    const forumCategories = new Collection({
      name: 'forum_categories',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      fields: [
        { name: 'nome', type: 'text', required: true },
        { name: 'descricao', type: 'text' },
        { name: 'cor', type: 'text' },
        { name: 'icone', type: 'text' },
        { name: 'ordem', type: 'number' },
        { name: 'slug', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_forum_cat_ordem ON forum_categories (ordem)'],
    })
    app.save(forumCategories)

    // 3. Coleção forum_threads
    const forumThreads = new Collection({
      name: 'forum_threads',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor' || autor = @request.auth.id || @request.auth.id != '')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor' || autor = @request.auth.id)",
      fields: [
        {
          name: 'categoria',
          type: 'relation',
          collectionId: forumCategories.id,
          maxSelect: 1,
          cascadeDelete: false,
          required: true,
        },
        { name: 'titulo', type: 'text', required: true },
        { name: 'conteudo', type: 'text', required: true },
        {
          name: 'autor',
          type: 'relation',
          collectionId: usersCol.id,
          maxSelect: 1,
          cascadeDelete: false,
          required: true,
        },
        { name: 'pinned', type: 'bool' },
        { name: 'locked', type: 'bool' },
        { name: 'views', type: 'number' },
        { name: 'likes', type: 'json' },
        { name: 'replies_count', type: 'number' },
        { name: 'last_reply_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_forum_thr_cat ON forum_threads (categoria)',
        'CREATE INDEX idx_forum_thr_autor ON forum_threads (autor)',
        'CREATE INDEX idx_forum_thr_pinned ON forum_threads (pinned)',
      ],
    })
    app.save(forumThreads)

    // 4. Coleção forum_replies
    const forumReplies = new Collection({
      name: 'forum_replies',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor' || autor = @request.auth.id || @request.auth.id != '')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor' || autor = @request.auth.id)",
      fields: [
        {
          name: 'thread',
          type: 'relation',
          collectionId: forumThreads.id,
          maxSelect: 1,
          cascadeDelete: true,
          required: true,
        },
        {
          name: 'autor',
          type: 'relation',
          collectionId: usersCol.id,
          maxSelect: 1,
          cascadeDelete: false,
          required: true,
        },
        { name: 'conteudo', type: 'text', required: true },
        { name: 'likes', type: 'json' },
        { name: 'resposta_a', type: 'text' }, // id da resposta pai para árvore
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_forum_rep_thr ON forum_replies (thread)',
        'CREATE INDEX idx_forum_rep_autor ON forum_replies (autor)',
      ],
    })
    app.save(forumReplies)

    // 5. Coleção gamification_levels (Níveis configuráveis)
    const gamificationLevels = new Collection({
      name: 'gamification_levels',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      fields: [
        { name: 'level_number', type: 'number' },
        { name: 'nome', type: 'text', required: true },
        { name: 'min_xp', type: 'number' },
        { name: 'cor', type: 'text' },
        { name: 'icone', type: 'text' },
        { name: 'descricao', type: 'text' },
        { name: 'beneficios', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_gam_lvl_num ON gamification_levels (level_number)',
        'CREATE INDEX idx_gam_lvl_min_xp ON gamification_levels (min_xp)',
      ],
    })
    app.save(gamificationLevels)

    // 6. Coleção gamification_rules (Regras de XP configuráveis)
    const gamificationRules = new Collection({
      name: 'gamification_rules',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      updateRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      deleteRule:
        "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')",
      fields: [
        { name: 'action_key', type: 'text', required: true },
        { name: 'nome', type: 'text', required: true },
        { name: 'descricao', type: 'text' },
        { name: 'xp_points', type: 'number' },
        { name: 'active', type: 'bool' },
        { name: 'cooldown_minutes', type: 'number' },
        { name: 'icone', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_gam_rule_key ON gamification_rules (action_key)'],
    })
    app.save(gamificationRules)

    // Sementes iniciais de Níveis
    const initialLevels = [
      {
        level_number: 1,
        nome: 'Iniciante Curioso',
        min_xp: 0,
        cor: '#8b5cf6',
        icone: '🌱',
        descricao: 'Primeiros passos na jornada de aprendizado',
      },
      {
        level_number: 2,
        nome: 'Aprendiz Ativo',
        min_xp: 350,
        cor: '#6366f1',
        icone: '📚',
        descricao: 'Consistência nos estudos e participação',
      },
      {
        level_number: 3,
        nome: 'Praticante Dedicado',
        min_xp: 700,
        cor: '#0ea5e9',
        icone: '⚡',
        descricao: 'Domínio das rotinas e aulas concluídas',
      },
      {
        level_number: 4,
        nome: 'Explorador Ávido',
        min_xp: 1200,
        cor: '#10b981',
        icone: '🧭',
        descricao: 'Participação ativa na comunidade e fórum',
      },
      {
        level_number: 5,
        nome: 'Especialista Criativo',
        min_xp: 1800,
        cor: '#f59e0b',
        icone: '🏆',
        descricao: 'Alto desempenho em simulados e projetos',
      },
      {
        level_number: 6,
        nome: 'Mestre da Comunidade',
        min_xp: 2500,
        cor: '#ec4899',
        icone: '👑',
        descricao: 'Liderança e inspiração para outros alunos',
      },
      {
        level_number: 7,
        nome: 'Lenda MudarCurso',
        min_xp: 3500,
        cor: '#ef4444',
        icone: '🌟',
        descricao: 'Nível máximo de maestria e conquistas',
      },
    ]

    for (let i = 0; i < initialLevels.length; i++) {
      const lvl = initialLevels[i]
      const rec = new Record(gamificationLevels)
      rec.set('level_number', lvl.level_number)
      rec.set('nome', lvl.nome)
      rec.set('min_xp', lvl.min_xp)
      rec.set('cor', lvl.cor)
      rec.set('icone', lvl.icone)
      rec.set('descricao', lvl.descricao)
      app.save(rec)
    }

    // Sementes iniciais de Regras de XP
    const initialRules = [
      {
        action_key: 'lesson_complete',
        nome: 'Aula Concluída',
        descricao: 'Conclusão de uma aula na Sala de Aula',
        xp_points: 20,
        active: true,
        icone: '🎓',
      },
      {
        action_key: 'simulado_base',
        nome: 'Simulado Feito',
        descricao: 'Realização de simulado com aproveitamento',
        xp_points: 25,
        active: true,
        icone: '📝',
      },
      {
        action_key: 'forum_post',
        nome: 'Tópico Criado no Fórum',
        descricao: 'Novo tópico aberto para debate na comunidade',
        xp_points: 15,
        active: true,
        icone: '💬',
      },
      {
        action_key: 'forum_reply',
        nome: 'Resposta no Fórum',
        descricao: 'Comentário ou resposta construtiva em tópico',
        xp_points: 8,
        active: true,
        icone: '✍️',
      },
      {
        action_key: 'feed_post',
        nome: 'Post no Feed',
        descricao: 'Publicação compartilhada no mural da comunidade',
        xp_points: 10,
        active: true,
        icone: '📢',
      },
      {
        action_key: 'feed_comment',
        nome: 'Comentário no Feed',
        descricao: 'Interação com publicação de colegas',
        xp_points: 5,
        active: true,
        icone: '💭',
      },
      {
        action_key: 'event_attendance',
        nome: 'Presença em Webinar/Evento',
        descricao: 'Participação ao vivo em transmissão ou workshop',
        xp_points: 30,
        active: true,
        icone: '🎥',
      },
      {
        action_key: 'typing_session',
        nome: 'Laboratório de Digitação',
        descricao: 'Sessão concluída no TypingLab',
        xp_points: 15,
        active: true,
        icone: '⌨️',
      },
      {
        action_key: 'goal_validated',
        nome: 'Meta Mensal Validada',
        descricao: 'Meta pessoal aprovada pela coordenação',
        xp_points: 50,
        active: true,
        icone: '🎯',
      },
    ]

    for (let i = 0; i < initialRules.length; i++) {
      const r = initialRules[i]
      const rec = new Record(gamificationRules)
      rec.set('action_key', r.action_key)
      rec.set('nome', r.nome)
      rec.set('descricao', r.descricao)
      rec.set('xp_points', r.xp_points)
      rec.set('active', r.active)
      rec.set('icone', r.icone)
      app.save(rec)
    }

    // Sementes iniciais de Categorias do Fórum
    const initialCategories = [
      {
        nome: 'Dúvidas das Aulas & Exercícios',
        descricao: 'Tire dúvidas sobre os conteúdos de informática, digitação e rotina',
        cor: '#8b5cf6',
        icone: '💡',
        ordem: 1,
        slug: 'duvidas-aulas',
      },
      {
        nome: 'Mercado de Trabalho & Carreiras',
        descricao: 'Dicas de currículo, entrevistas, vagas e primeiros trabalhos',
        cor: '#0ea5e9',
        icone: '💼',
        ordem: 2,
        slug: 'carreiras-mercado',
      },
      {
        nome: 'Projetos & Portfólios',
        descricao: 'Compartilhe seus trabalhos, planilhas e receba feedback dos colegas',
        cor: '#ec4899',
        icone: '🚀',
        ordem: 3,
        slug: 'projetos-portfolios',
      },
      {
        nome: 'Avisos & Sugestões da Comunidade',
        descricao: 'Novidades da plataforma, ideias para novos cursos e melhorias',
        cor: '#10b981',
        icone: '📢',
        ordem: 4,
        slug: 'avisos-sugestoes',
      },
    ]

    for (let i = 0; i < initialCategories.length; i++) {
      const c = initialCategories[i]
      const rec = new Record(forumCategories)
      rec.set('nome', c.nome)
      rec.set('descricao', c.descricao)
      rec.set('cor', c.cor)
      rec.set('icone', c.icone)
      rec.set('ordem', c.ordem)
      rec.set('slug', c.slug)
      app.save(rec)
    }
  },
  (app) => {
    try {
      const r = app.findCollectionByNameOrId('gamification_rules')
      if (r) app.delete(r)
    } catch (_) {}
    try {
      const l = app.findCollectionByNameOrId('gamification_levels')
      if (l) app.delete(l)
    } catch (_) {}
    try {
      const rep = app.findCollectionByNameOrId('forum_replies')
      if (rep) app.delete(rep)
    } catch (_) {}
    try {
      const thr = app.findCollectionByNameOrId('forum_threads')
      if (thr) app.delete(thr)
    } catch (_) {}
    try {
      const cat = app.findCollectionByNameOrId('forum_categories')
      if (cat) app.delete(cat)
    } catch (_) {}
    try {
      const web = app.findCollectionByNameOrId('community_webinars')
      if (web) app.delete(web)
    } catch (_) {}
  },
)
