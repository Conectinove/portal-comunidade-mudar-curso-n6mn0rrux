/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // 1. Atualizar ou criar coleção track_milestones com campos completos
  let milestonesCol
  try {
    milestonesCol = app.findCollectionByNameOrId('track_milestones')
  } catch (_) {
    milestonesCol = new Collection('track_milestones')
    milestonesCol.name = 'track_milestones'
    milestonesCol.type = 'base'
  }

  // Garantir campos
  const ensureField = (name, type, options = {}) => {
    let f = milestonesCol.fields.getByName(name)
    if (!f) {
      if (type === 'text') f = new TextField()
      else if (type === 'number') f = new NumberField()
      else if (type === 'bool') f = new BoolField()
      else if (type === 'json') f = new JSONField()
      else if (type === 'select') f = new SelectField()
      f.name = name
      milestonesCol.fields.add(f)
    }
    if (options.required !== undefined) f.required = options.required
    if (type === 'select' && options.values) f.values = options.values
  }

  ensureField('track', 'text', { required: true })
  ensureField('user', 'text')
  ensureField('percentage', 'number', { required: true })
  ensureField('title', 'text', { required: true })
  ensureField('description', 'text')
  ensureField('badge_icon', 'text')
  ensureField('badge_label', 'text')
  ensureField('xp_reward', 'number')
  ensureField('unlocked', 'bool')
  ensureField('unlocked_at', 'text')

  milestonesCol.listRule = ''
  milestonesCol.viewRule = ''
  milestonesCol.createRule = '@request.auth.id != ""'
  milestonesCol.updateRule = '@request.auth.id != ""'
  milestonesCol.deleteRule = '@request.auth.id != ""'
  app.save(milestonesCol)

  // 2. Criar ou atualizar coleção learning_track_courses para incluir createRule se faltar
  try {
    const ltc = app.findCollectionByNameOrId('learning_track_courses')
    ltc.listRule = ''
    ltc.viewRule = ''
    ltc.createRule = '@request.auth.id != ""'
    ltc.updateRule = '@request.auth.id != ""'
    ltc.deleteRule = '@request.auth.id != ""'
    app.save(ltc)
  } catch (_) {}

  // 3. Cadastrar Novas Trilhas de Aprendizado Idempotentes
  const tracksCollection = app.findCollectionByNameOrId('learning_tracks')
  const tracksData = [
    {
      title: 'Marketing Digital e Criação de Conteúdo',
      description:
        'Domine estratégias de tráfego, copywriting, posicionamento de marca, redes sociais e lançamentos para alavancar carreiras e negócios no digital.',
      target_audience: 'Criadores, profissionais autônomos, social media e aspirantes a marketing',
      level: 'Todos os níveis',
      category: 'Marketing',
      icon: 'Megaphone',
      color: '#ec4899', // Rosa/Poppins da identidade visual
      active: true,
      is_template: true,
      coursesSlugs: [
        'marketing-digital-afiliados',
        'designer-grafico',
        'viver-de-youtube',
        'fotografia-e-edicao-mobile',
      ],
    },
    {
      title: 'Informática Essencial e Produtividade',
      description:
        'Formação completa em computação prática, pacote Office (Word, Excel, PowerPoint), digitação profissional e ferramentas modernas do ambiente corporativo.',
      target_audience: 'Estudantes, candidatos a primeiro emprego e profissionais em transição',
      level: 'Iniciante ao Avançado',
      category: 'Informática',
      icon: 'Laptop',
      color: '#6366f1', // Inter #6366f1
      active: true,
      is_template: true,
      coursesSlugs: [
        'informatica-essencial',
        'excel-avancado-dashboard',
        'operador-de-caixa',
        'atendente-de-farmacia',
      ],
    },
    {
      title: 'Redação 1000 e Comunicação Estratégica',
      description:
        'Aprenda o método das 5 etapas da dissertação argumentativa perfeita, repertório sociocultural e escrita de alta performance para vestibulares e concursos.',
      target_audience: 'Estudantes do ENEM, vestibulandos e concurseiros focados em nota máxima',
      level: 'Intermediário',
      category: 'Redação',
      icon: 'PenTool',
      color: '#f59e0b', // Lato #f59e0b
      active: true,
      is_template: true,
      coursesSlugs: ['redacao-1000', 'metodo-serpro-concursos', 'assistente-administrativo'],
    },
    {
      title: 'Concursos Públicos e Carreiras Fiscais',
      description:
        'Metodologia SERPRÓ focada em resolução acelerada de questões, memorização, direito administrativo, português e planejamento de ciclo de estudos.',
      target_audience: 'Concurseiros iniciantes e avançados que buscam aprovação e estabilidade',
      level: 'Avançado',
      category: 'Concursos',
      icon: 'Award',
      color: '#0ea5e9', // Montserrat #0ea5e9
      active: true,
      is_template: true,
      coursesSlugs: ['metodo-serpro-concursos', 'auxiliar-de-recursos-humanos', 'redacao-1000'],
    },
    {
      title: 'Gestão, Liderança e Negócios',
      description:
        'Habilidades de liderança operacional, rotinas administrativas, controle financeiro pessoal e corporativo, e técnicas de atendimento ao cliente.',
      target_audience: 'Supervisores, auxiliares administrativos e empreendedores',
      level: 'Intermediário',
      category: 'Negócios',
      icon: 'Briefcase',
      color: '#8b5cf6', // Quicksand #8b5cf6
      active: true,
      is_template: true,
      coursesSlugs: [
        'assistente-administrativo',
        'lideranca-gestao-equipes',
        'gestao-financeira-pequenos-negocios',
        'oratoria-e-comunicacao',
      ],
    },
  ]

  for (const t of tracksData) {
    let trackRecord
    try {
      trackRecord = app.findFirstRecordByFilter('learning_tracks', `title = '${t.title}'`)
    } catch (_) {
      trackRecord = null
    }

    if (!trackRecord) {
      trackRecord = new Record(tracksCollection)
    }

    trackRecord.set('title', t.title)
    trackRecord.set('description', t.description)
    trackRecord.set('target_audience', t.target_audience)
    trackRecord.set('level', t.level)
    trackRecord.set('category', t.category)
    trackRecord.set('icon', t.icon)
    trackRecord.set('color', t.color)
    trackRecord.set('active', t.active)
    trackRecord.set('is_template', t.is_template)
    app.save(trackRecord)

    // Relacionar cursos na learning_track_courses se a tabela existir
    try {
      const ltcCol = app.findCollectionByNameOrId('learning_track_courses')
      const coursesCol = app.findCollectionByNameOrId('courses')
      let orderIdx = 0
      for (const slug of t.coursesSlugs) {
        let courseRec
        try {
          courseRec = app.findFirstRecordByFilter('courses', `slug = '${slug}'`)
        } catch (_) {
          courseRec = null
        }

        if (courseRec) {
          let existingLink
          try {
            existingLink = app.findFirstRecordByFilter(
              'learning_track_courses',
              `track = '${trackRecord.id}' && course = '${courseRec.id}'`,
            )
          } catch (_) {
            existingLink = null
          }
          if (!existingLink) {
            const linkRec = new Record(ltcCol)
            linkRec.set('track', trackRecord.id)
            linkRec.set('course', courseRec.id)
            linkRec.set('order', orderIdx++)
            app.save(linkRec)
          }
        }
      }
    } catch (_) {}
  }

  // 4. Cadastrar Milestones Padrão de Gamificação para as Trilhas na track_milestones
  try {
    const defaultMilestones = [
      {
        percentage: 25,
        title: 'Primeiro Impulso (25%)',
        description: 'Você completou 1/4 da sua trilha de aprendizado!',
        badge_icon: 'Zap',
        badge_label: 'Impulso Inicial',
        xp_reward: 100,
      },
      {
        percentage: 50,
        title: 'Metade do Caminho (50%)',
        description: 'Você atingiu 50% dos cursos da trilha com maestria!',
        badge_icon: 'Flame',
        badge_label: 'Rumo ao Topo',
        xp_reward: 250,
      },
      {
        percentage: 75,
        title: 'Especialista em Formação (75%)',
        description: 'Três quartos concluídos! Quase tudo dominado!',
        badge_icon: 'Star',
        badge_label: 'Quase Mestre',
        xp_reward: 400,
      },
      {
        percentage: 100,
        title: 'Mestre da Trilha (100%)',
        description: 'Trilha 100% concluída! Certificação de honra garantida!',
        badge_icon: 'Trophy',
        badge_label: 'Mestre da Trilha',
        xp_reward: 800,
      },
    ]

    const allTracks = app.findRecordsByFilter('learning_tracks', 'active = true', '-created', 50)
    const msCol = app.findCollectionByNameOrId('track_milestones')

    for (const track of allTracks) {
      for (const ms of defaultMilestones) {
        let exists
        try {
          exists = app.findFirstRecordByFilter(
            'track_milestones',
            `track = '${track.id}' && percentage = ${ms.percentage} && (user = '' || user = null)`,
          )
        } catch (_) {
          exists = null
        }
        if (!exists) {
          const msRec = new Record(msCol)
          msRec.set('track', track.id)
          msRec.set('percentage', ms.percentage)
          msRec.set('title', ms.title)
          msRec.set('description', ms.description)
          msRec.set('badge_icon', ms.badge_icon)
          msRec.set('badge_label', ms.badge_label)
          msRec.set('xp_reward', ms.xp_reward)
          msRec.set('unlocked', false)
          app.save(msRec)
        }
      }
    }
  } catch (_) {}
})
