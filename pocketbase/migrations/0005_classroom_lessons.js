migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    const userCollectionId = users.id

    const classroomLessons = new Collection({
      name: 'classroom_lessons',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { name: 'title', type: 'text', required: true, max: 240 },
        { name: 'description', type: 'text', max: 2000 },
        { name: 'order', type: 'number', onlyInt: true, min: 0 },
        { name: 'duration_minutes', type: 'number', onlyInt: true, min: 1 },
        {
          name: 'track',
          type: 'select',
          required: true,
          values: ['Português', 'Matemática', 'Redação', 'Informática', 'Metodologia & Rotina'],
          maxSelect: 1,
        },
        { name: 'material_url', type: 'url' },
        { name: 'video_url', type: 'url' },
        { name: 'published', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_classroom_lessons_track_order ON classroom_lessons (track, "order")',
        'CREATE INDEX idx_classroom_lessons_published ON classroom_lessons (published)',
      ],
    })
    app.save(classroomLessons)

    const lessonProgress = new Collection({
      name: 'lesson_progress',
      type: 'base',
      listRule: "@request.auth.id != '' && user = @request.auth.id",
      viewRule: "@request.auth.id != '' && user = @request.auth.id",
      createRule: "@request.auth.id != '' && user = @request.auth.id",
      updateRule: "@request.auth.id != '' && user = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user = @request.auth.id",
      fields: [
        {
          name: 'lesson',
          type: 'relation',
          required: true,
          collectionId: classroomLessons.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['nao_iniciada', 'em_andamento', 'concluida'],
          maxSelect: 1,
        },
        { name: 'completed_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_lesson_progress_user_lesson ON lesson_progress (user, lesson)',
        'CREATE INDEX idx_lesson_progress_user_status ON lesson_progress (user, status)',
      ],
    })
    app.save(lessonProgress)

    // Seed com ~10 aulas distribuídas em trilhas
    const seedLessons = [
      {
        title: 'Interpretação de Texto: Identificando a Ideia Central',
        description:
          'Técnicas de leitura atenta, palavras-chave e identificação de teses em questões de concurso e Enem.',
        order: 1,
        duration_minutes: 35,
        track: 'Português',
        material_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        video_url: '',
        published: true,
      },
      {
        title: 'Crase e Regência Sem Segredos',
        description:
          'Mapeamento mnemônico e casos obrigatórios, proibidos e facultativos de crase.',
        order: 2,
        duration_minutes: 40,
        track: 'Português',
        material_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        video_url: '',
        published: true,
      },
      {
        title: 'Pontuação Expressiva: Vírgulas e Conectivos',
        description:
          'Como pontuar corretamente para garantir clareza e nota máxima na gramática da banca.',
        order: 3,
        duration_minutes: 30,
        track: 'Português',
        material_url: '',
        video_url: '',
        published: true,
      },
      {
        title: 'Porcentagem e Regra de Três Aplicada',
        description:
          'Resolução rápida de problemas de variação percentual, descontos sucessivos e proporções.',
        order: 1,
        duration_minutes: 45,
        track: 'Matemática',
        material_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        video_url: '',
        published: true,
      },
      {
        title: 'Análise Combinatória e Princípio Fundamental',
        description:
          'Diferenciação clara entre arranjo, combinação e permutação com exemplos práticos.',
        order: 2,
        duration_minutes: 50,
        track: 'Matemática',
        material_url: '',
        video_url: '',
        published: true,
      },
      {
        title: 'Estrutura da Redação Nota 1000 / Padrão Banca',
        description:
          'Esqueleto estratégico: introdução com tese, desenvolvimento por causa-consequência e conclusão.',
        order: 1,
        duration_minutes: 40,
        track: 'Redação',
        material_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        video_url: '',
        published: true,
      },
      {
        title: 'Repertório Sociocultural e Argumentação Consistente',
        description:
          'Alusões históricas, conceitos filosóficos e argumentos coringas para temas de impacto social.',
        order: 2,
        duration_minutes: 35,
        track: 'Redação',
        material_url: '',
        video_url: '',
        published: true,
      },
      {
        title: 'Segurança da Informação e Golpes Digitais',
        description:
          'Phishing, malware, ransomwares e boas práticas cobradas em provas de concursos públicos.',
        order: 1,
        duration_minutes: 30,
        track: 'Informática',
        material_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        video_url: '',
        published: true,
      },
      {
        title: 'Redes de Computadores e Navegação Web',
        description: 'Protocolos HTTP/HTTPS, DNS, conceitos de nuvem e ferramentas colaborativas.',
        order: 2,
        duration_minutes: 35,
        track: 'Informática',
        material_url: '',
        video_url: '',
        published: true,
      },
      {
        title: 'Ciclo de Estudos e o Método Planner 360',
        description:
          'Como organizar sessões de 45 minutos, intervalos ativos, revisões periódicas e ofensiva diária.',
        order: 1,
        duration_minutes: 25,
        track: 'Metodologia & Rotina',
        material_url: 'https://www.mudarcurso.com.br/planner-360.html?v=0',
        video_url: '',
        published: true,
      },
      {
        title: 'Gestão Emocional e Combate à Procrastinação',
        description:
          'Estratégias mentais para sustentar o ritmo sem culpa, lidar com a ansiedade pré-prova e manter a constância.',
        order: 2,
        duration_minutes: 30,
        track: 'Metodologia & Rotina',
        material_url: '',
        video_url: '',
        published: true,
      },
    ]

    for (const item of seedLessons) {
      try {
        app.findFirstRecordByData('classroom_lessons', 'title', item.title)
      } catch (_) {
        const record = new Record(classroomLessons)
        record.set('title', item.title)
        record.set('description', item.description)
        record.set('order', item.order)
        record.set('duration_minutes', item.duration_minutes)
        record.set('track', item.track)
        record.set('material_url', item.material_url || '')
        record.set('video_url', item.video_url || '')
        record.set('published', item.published)
        app.save(record)
      }
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('lesson_progress'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('classroom_lessons'))
    } catch (_) {}
  },
)
