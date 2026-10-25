// pocketbase/migrations/0197_badges_nps_office_features.js
// 1. Coleções badges e user_badges (gamificação)
// 2. nps_responses (campo category e survey opcional)
// 3. Curso "Pacote Office Essencial" com 11 aulas (Word 3, Excel 3, PowerPoint 3, Outlook 2)

migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')

    // =========================================================================
    // 1. ATUALIZAR COLEÇÃO BADGES E CRIAR USER_BADGES
    // =========================================================================
    const badgesCol = app.findCollectionByNameOrId('badges')
    if (badgesCol) {
      if (!badgesCol.fields.getByName('nome')) {
        badgesCol.fields.add(new TextField({ name: 'nome' }))
      }
      if (!badgesCol.fields.getByName('description')) {
        badgesCol.fields.add(new TextField({ name: 'description' }))
      }
      if (!badgesCol.fields.getByName('icon')) {
        badgesCol.fields.add(new TextField({ name: 'icon' }))
      }
      if (!badgesCol.fields.getByName('criterion_type')) {
        badgesCol.fields.add(new TextField({ name: 'criterion_type' }))
      }
      if (!badgesCol.fields.getByName('target_value')) {
        badgesCol.fields.add(new NumberField({ name: 'target_value' }))
      }
      if (!badgesCol.fields.getByName('active')) {
        badgesCol.fields.add(new BoolField({ name: 'active' }))
      }
      const userField = badgesCol.fields.getByName('user')
      if (userField) {
        userField.required = false
      }
      badgesCol.listRule = ''
      badgesCol.viewRule = ''
      app.save(badgesCol)
    }

    // Criar user_badges
    if (!app.hasTable('user_badges')) {
      const userBadgesCol = new Collection({
        name: 'user_badges',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'badge',
            type: 'relation',
            required: true,
            collectionId: badgesCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'earned_at',
            type: 'date',
            required: false,
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
          {
            name: 'updated',
            type: 'autodate',
            onCreate: true,
            onUpdate: true,
          },
        ],
        indexes: [
          'CREATE INDEX idx_user_badges_user ON user_badges (user)',
          'CREATE INDEX idx_user_badges_badge ON user_badges (badge)',
          'CREATE UNIQUE INDEX idx_user_badges_unique ON user_badges (user, badge)',
        ],
      })
      app.save(userBadgesCol)
    }

    // Seed de 10 Badges no catálogo
    const badgeCatalog = [
      {
        key: 'primeiro_passo',
        nome: 'Primeiro Passo',
        label: 'Primeiro Passo',
        description: 'Conclua sua 1ª aula na Sala de Aula do MudarCurso.',
        icon: 'GraduationCap',
        color: '#8b5cf6',
        criterion_type: 'lessons_completed',
        target_value: 1,
        active: true,
      },
      {
        key: 'dedicado',
        nome: 'Dedicado',
        label: 'Dedicado',
        description: 'Conclua 5 aulas na plataforma.',
        icon: 'BookOpen',
        color: '#6366f1',
        criterion_type: 'lessons_completed',
        target_value: 5,
        active: true,
      },
      {
        key: 'explorador_madrugada',
        nome: 'Explorador de Conteúdo',
        label: 'Explorador de Conteúdo',
        description: 'Conclua 15 aulas em qualquer trilha de aprendizado.',
        icon: 'Compass',
        color: '#0ea5e9',
        criterion_type: 'lessons_completed',
        target_value: 15,
        active: true,
      },
      {
        key: 'digitador_veloz',
        nome: 'Digitador Veloz',
        label: 'Digitador Veloz',
        description: 'Realize 5 sessões práticas no Laboratório de Digitação.',
        icon: 'Keyboard',
        color: '#10b981',
        criterion_type: 'typing_sessions',
        target_value: 5,
        active: true,
      },
      {
        key: 'mestre_teclado',
        nome: 'Mestre do Teclado',
        label: 'Mestre do Teclado',
        description: 'Complete 10 sessões no Laboratório de Digitação com foco e agilidade.',
        icon: 'Zap',
        color: '#f59e0b',
        criterion_type: 'typing_sessions',
        target_value: 10,
        active: true,
      },
      {
        key: 'cerebro_ouro',
        nome: 'Cérebro de Ouro',
        label: 'Cérebro de Ouro',
        description: 'Realize 5 tentativas de simulados ou quizzes avaliativos.',
        icon: 'Brain',
        color: '#eab308',
        criterion_type: 'quiz_attempts',
        target_value: 5,
        active: true,
      },
      {
        key: 'mestre_simulados',
        nome: 'Mestre dos Simulados',
        label: 'Mestre dos Simulados',
        description: 'Supere 10 simulados na plataforma.',
        icon: 'Trophy',
        color: '#ec4899',
        criterion_type: 'quiz_attempts',
        target_value: 10,
        active: true,
      },
      {
        key: 'chama_acesa',
        nome: 'Chama Acesa',
        label: 'Chama Acesa',
        description: 'Mantenha sua ofensiva ativa por 7 dias seguidos.',
        icon: 'Flame',
        color: '#f97316',
        criterion_type: 'streak_days',
        target_value: 7,
        active: true,
      },
      {
        key: 'centurion',
        nome: 'Centurion',
        label: 'Centurion',
        description: 'Acumule 100 XP através de aulas, atividades e interações.',
        icon: 'Shield',
        color: '#8b5cf6',
        criterion_type: 'xp_total',
        target_value: 100,
        active: true,
      },
      {
        key: 'lenda_xp',
        nome: 'Lenda do XP',
        label: 'Lenda do XP',
        description: 'Atinja a marca lendária de 500 XP na Comunidade MudarCurso.',
        icon: 'Crown',
        color: '#d946ef',
        criterion_type: 'xp_total',
        target_value: 500,
        active: true,
      },
    ]

    for (const b of badgeCatalog) {
      try {
        let existing = null
        try {
          existing = app.findFirstRecordByData('badges', 'key', b.key)
        } catch (_) {}
        if (!existing) {
          const newBadge = new Record(badgesCol)
          newBadge.set('key', b.key)
          newBadge.set('label', b.label)
          newBadge.set('nome', b.nome)
          newBadge.set('description', b.description)
          newBadge.set('icon', b.icon)
          newBadge.set('color', b.color)
          newBadge.set('criterion_type', b.criterion_type)
          newBadge.set('target_value', b.target_value)
          newBadge.set('active', b.active)
          app.save(newBadge)
        } else {
          existing.set('nome', b.nome)
          existing.set('description', b.description)
          existing.set('icon', b.icon)
          existing.set('criterion_type', b.criterion_type)
          existing.set('target_value', b.target_value)
          existing.set('active', b.active)
          app.save(existing)
        }
      } catch (err) {
        console.log('Aviso ao semear badge ' + b.key + ':', err)
      }
    }

    // =========================================================================
    // 2. AJUSTES EM NPS_RESPONSES (categoria e survey opcional)
    // =========================================================================
    try {
      const npsResponsesCol = app.findCollectionByNameOrId('nps_responses')
      if (npsResponsesCol) {
        if (!npsResponsesCol.fields.getByName('category')) {
          npsResponsesCol.fields.add(new TextField({ name: 'category' }))
        }
        const surveyField = npsResponsesCol.fields.getByName('survey')
        if (surveyField) {
          surveyField.required = false
        }
        npsResponsesCol.listRule = ''
        npsResponsesCol.viewRule = ''
        npsResponsesCol.createRule = ''
        app.save(npsResponsesCol)
      }
    } catch (npsErr) {
      console.log('Aviso em nps_responses:', npsErr)
    }

    // =========================================================================
    // 3. CURSO "PACOTE OFFICE ESSENCIAL" E 11 AULAS NA TRILHA INFORMÁTICA
    // =========================================================================
    const coursesCol = app.findCollectionByNameOrId('courses')
    let officeCourse = null
    try {
      officeCourse = app.findFirstRecordByData('courses', 'slug', 'pacote-office-essencial')
    } catch (_) {
      try {
        officeCourse = app.findFirstRecordByData('courses', 'title', 'Pacote Office Essencial')
      } catch (_) {}
    }

    if (!officeCourse) {
      officeCourse = new Record(coursesCol)
      officeCourse.set('title', 'Pacote Office Essencial')
      officeCourse.set('slug', 'pacote-office-essencial')
      officeCourse.set(
        'description',
        'Domine os 4 pilares do escritório moderno: Word, Excel, PowerPoint e Outlook com exercícios práticos e certificados para o mercado de trabalho.',
      )
      officeCourse.set('price', 0)
      officeCourse.set('active', true)
      officeCourse.set('is_published', true)
      officeCourse.set('accent_color', '#6366f1') // Trilha Informática
      officeCourse.set('font_family', 'Inter')
      officeCourse.set(
        'course_cover',
        'https://img.usecurling.com/p/1280/720?q=office%20computer%20productivity%20software',
      )
      officeCourse.set(
        'module_banner_image',
        'https://img.usecurling.com/p/1200/400?q=modern%20indigo%20gradient%20mesh',
      )
      officeCourse.set('module_title_style', 'banner')
      officeCourse.set('addons_settings', {
        enable_mindmap: true,
        enable_magiccast: true,
        enable_magicvideo: true,
        enable_polls: true,
        enable_quiz: true,
        enable_certificate: true,
      })
      officeCourse.set('layout_settings', {
        density: 'comfortable',
        sections_order: ['continue', 'modules', 'bonus', 'included'],
        show_stats: true,
      })
      officeCourse.set('navigation_settings', {
        progression_mode: 'sequential',
        show_durations: true,
        show_next_module_button: true,
        show_progress_bar: true,
      })
      app.save(officeCourse)
    }

    // Criar Módulos
    const modulesCol = app.findCollectionByNameOrId('course_modules')
    const moduleDefs = [
      {
        slug: 'pacote-office-word',
        title: 'Módulo 1: Microsoft Word Essencial',
        description: 'Documentos profissionais, formatação corporativa, tabelas e relatórios.',
        order: 1,
        icon: '📝',
        badge_label: '3 Aulas',
      },
      {
        slug: 'pacote-office-excel',
        title: 'Módulo 2: Microsoft Excel Essencial',
        description: 'Planilhas inteligentes, fórmulas essenciais, formatação e dashboards.',
        order: 2,
        icon: '📊',
        badge_label: '3 Aulas',
      },
      {
        slug: 'pacote-office-powerpoint',
        title: 'Módulo 3: Microsoft PowerPoint Executivo',
        description: 'Apresentações de alto impacto, slides executivos e transições dinâmicas.',
        order: 3,
        icon: '📽️',
        badge_label: '3 Aulas',
      },
      {
        slug: 'pacote-office-outlook',
        title: 'Módulo 4: Microsoft Outlook & Produtividade',
        description: 'Comunicação corporativa, agendamento de reuniões e organização pessoal.',
        order: 4,
        icon: '✉️',
        badge_label: '2 Aulas',
      },
    ]

    const savedModules = {}
    for (const mDef of moduleDefs) {
      let modRec = null
      try {
        modRec = app.findFirstRecordByData('course_modules', 'slug', mDef.slug)
      } catch (_) {}
      if (!modRec) {
        modRec = new Record(modulesCol)
        modRec.set('course', officeCourse.id)
        modRec.set('title', mDef.title)
        modRec.set('slug', mDef.slug)
        modRec.set('description', mDef.description)
        modRec.set('order', mDef.order)
        modRec.set('icon', mDef.icon)
        modRec.set('badge_label', mDef.badge_label)
        modRec.set('status', 'publicado')
        app.save(modRec)
      }
      savedModules[mDef.slug] = modRec.id
    }

    // Criar 11 Aulas em classroom_lessons
    const lessonsCol = app.findCollectionByNameOrId('classroom_lessons')
    const lessonsDefs = [
      // Word (3 aulas)
      {
        posicao: 1,
        moduleSlug: 'pacote-office-word',
        title: 'Formatação Profissional e Estrutura de Documentos no Word',
        description:
          'Aprenda a criar documentos corporativos impecáveis: fontes, parágrafos, estilos rápidos e atalhos essenciais.',
        duration: 25,
      },
      {
        posicao: 2,
        moduleSlug: 'pacote-office-word',
        title: 'Tabelas, Cabeçalhos, Rodapés e Numeração Executiva',
        description:
          'Construa tabelas bem formatadas, organize cabeçalhos padronizados e numere páginas conforme normas corporativas.',
        duration: 30,
      },
      {
        posicao: 3,
        moduleSlug: 'pacote-office-word',
        title: 'Mala Direta, Exportação em PDF e Revisão Colaborativa',
        description:
          'Automatize envio de documentos personalizados, aplique controle de alterações e gere arquivos PDF prontos para envio.',
        duration: 35,
      },

      // Excel (3 aulas)
      {
        posicao: 4,
        moduleSlug: 'pacote-office-excel',
        title: 'Introdução ao Excel: Células, Operações Básicas e Formatação',
        description:
          'Dominando a grade: navegação, tipos de dados, formatação monetária e primeiras fórmulas matemáticas.',
        duration: 30,
      },
      {
        posicao: 5,
        moduleSlug: 'pacote-office-excel',
        title: 'Fórmulas Essenciais (SOMA, MÉDIA, SE, PROCV) e Validação',
        description:
          'Aplique as funções mais cobradas em processos seletivos e rotinas de escritório com exemplos práticos.',
        duration: 40,
      },
      {
        posicao: 6,
        moduleSlug: 'pacote-office-excel',
        title: 'Gráficos Dinâmicos, Filtros e Relatórios Financeiros',
        description:
          'Transforme tabelas em gráficos visuais profissionais e monte relatórios executivos com filtros rápidos.',
        duration: 45,
      },

      // PowerPoint (3 aulas)
      {
        posicao: 7,
        moduleSlug: 'pacote-office-powerpoint',
        title: 'Criação de Slides Impactantes e Princípios de Design Visual',
        description:
          'Descubra como estruturar apresentações atraentes com hierarquia visual, contraste e paletas harmoniosas.',
        duration: 30,
      },
      {
        posicao: 8,
        moduleSlug: 'pacote-office-powerpoint',
        title: 'Transições Suaves, Animações e Inserção de Multimídia',
        description:
          'Aplique movimento aos seus slides sem exageros: vídeos, áudios, ícones vetoriais e transições modernas.',
        duration: 35,
      },
      {
        posicao: 9,
        moduleSlug: 'pacote-office-powerpoint',
        title: 'Apresentações Executivas: Modos do Apresentador e Exportação',
        description:
          'Apresente com segurança utilizando notas do orador, cronômetro e exportação em formato de vídeo ou PDF.',
        duration: 30,
      },

      // Outlook (2 aulas)
      {
        posicao: 10,
        moduleSlug: 'pacote-office-outlook',
        title: 'Gestão Inteligente de E-mails, Pastas e Regras Automáticas',
        description:
          'Mantenha sua caixa de entrada zerada com organização por pastas, categorias coloridas e regras de arquivamento.',
        duration: 25,
      },
      {
        posicao: 11,
        moduleSlug: 'pacote-office-outlook',
        title: 'Calendário, Reuniões Virtuais e Agendamento Integrado',
        description:
          'Gerencie sua agenda de estudos e trabalho: convites de reunião, lembretes de compromissos e integração.',
        duration: 25,
      },
    ]

    for (const lDef of lessonsDefs) {
      let lessonRec = null
      try {
        const found = app.findRecordsByFilter(
          'classroom_lessons',
          `course_id = "${officeCourse.id}" && posicao = ${lDef.posicao}`,
          '-created',
          1,
          0,
        )
        if (found && found.length > 0) {
          lessonRec = found[0]
        }
      } catch (_) {}

      if (!lessonRec) {
        lessonRec = new Record(lessonsCol)
        lessonRec.set('title', lDef.title)
        lessonRec.set('description', lDef.description)
        lessonRec.set('order', lDef.posicao)
        lessonRec.set('posicao', lDef.posicao)
        lessonRec.set('id_da_aula', 'OFFICE_' + lDef.posicao)
        lessonRec.set('duration_minutes', lDef.duration)
        lessonRec.set('track', 'Informática')
        lessonRec.set('course_id', officeCourse.id)
        lessonRec.set('module_id', savedModules[lDef.moduleSlug] || '')
        lessonRec.set('published', true)
        lessonRec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
        lessonRec.set('tags', ['Pacote Office', 'Informática', 'Word', 'Excel', 'PowerPoint'])
        lessonRec.set('embeds', [])
        lessonRec.set('lab_config', {
          enabled: true,
          title: `Laboratório Prático: ${lDef.title}`,
          description: `Pratique os conceitos da aula com exercícios guiados passo a passo.`,
          instructions: `1. Abra a ferramenta do Pacote Office indicada.\n2. Execute a tarefa prática da aula ${lDef.posicao}.\n3. Salve o arquivo para seu portfólio.`,
          estimated_minutes: 20,
          tasks: [
            { id: 't1', title: `Preparação e abertura do arquivo de exemplo`, points: 30 },
            { id: 't2', title: `Execução prática das ferramentas da aula`, points: 40 },
            { id: 't3', title: `Validação e salvamento final`, points: 30 },
          ],
        })
        lessonRec.set('quiz_config', {
          enabled: true,
          passing_score_percent: 80,
          questions: [
            {
              id: `q_office_${lDef.posicao}_1`,
              statement: `Qual a melhor prática para o tema abordado em "${lDef.title}"?`,
              options: [
                { id: 'a', text: 'Aplicar a técnica com padronização e revisão final dos dados' },
                { id: 'b', text: 'Não formatar o documento nem salvar as alterações' },
                { id: 'c', text: 'Ignorar as normas corporativas e de legibilidade' },
              ],
              correct_option: 'a',
              explanation:
                'A padronização e organização profissional garantem clareza e produtividade.',
            },
          ],
        })
        lessonRec.set(
          'content',
          `<h2>Aula ${lDef.posicao}: ${lDef.title}</h2><p>${lDef.description}</p><p>Pratique os passos ensinados no laboratório interativo para fixar o aprendizado.</p>`,
        )
        app.save(lessonRec)
      } else {
        lessonRec.set('title', lDef.title)
        lessonRec.set('description', lDef.description)
        lessonRec.set('order', lDef.posicao)
        lessonRec.set('posicao', lDef.posicao)
        lessonRec.set('course_id', officeCourse.id)
        lessonRec.set('module_id', savedModules[lDef.moduleSlug] || '')
        lessonRec.set('published', true)
        app.save(lessonRec)
      }
    }
  },
  (app) => {
    // Down migration
    try {
      const officeCourse = app.findFirstRecordByData('courses', 'slug', 'pacote-office-essencial')
      if (officeCourse) {
        const lessons = app.findRecordsByFilter(
          'classroom_lessons',
          `course_id = "${officeCourse.id}"`,
          '-created',
          100,
          0,
        )
        if (lessons) {
          for (let i = 0; i < lessons.length; i++) {
            app.delete(lessons[i])
          }
        }
        const modules = app.findRecordsByFilter(
          'course_modules',
          `course = "${officeCourse.id}"`,
          '-created',
          100,
          0,
        )
        if (modules) {
          for (let i = 0; i < modules.length; i++) {
            app.delete(modules[i])
          }
        }
        app.delete(officeCourse)
      }
    } catch (_) {}
  },
)
