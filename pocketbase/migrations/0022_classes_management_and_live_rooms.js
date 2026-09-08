migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const usersColId = usersCol.id

    // 1. Coleção courses (Cursos disponíveis, ex: SERPRÓ)
    let coursesCol
    try {
      coursesCol = app.findCollectionByNameOrId('courses')
    } catch (_) {
      coursesCol = new Collection({
        name: 'courses',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: '',
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          { name: 'title', type: 'text', required: true, max: 200 },
          { name: 'slug', type: 'text', required: true, max: 100 },
          { name: 'description', type: 'text', max: 2000 },
          { name: 'price', type: 'number', min: 0 },
          { name: 'active', type: 'bool' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_courses_slug ON courses (slug)'],
      })
      app.save(coursesCol)
    }

    // 2. Coleção course_classes (Turmas: "SERPRÓ — Turma 1")
    let classesCol
    try {
      classesCol = app.findCollectionByNameOrId('course_classes')
    } catch (_) {
      classesCol = new Collection({
        name: 'course_classes',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          { name: 'name', type: 'text', required: true, max: 200 },
          {
            name: 'course',
            type: 'relation',
            collectionId: coursesCol.id,
            required: true,
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'teacher',
            type: 'relation',
            collectionId: usersColId,
            required: false,
            maxSelect: 1,
          },
          { name: 'schedule_days', type: 'text', max: 200 }, // ex: "Segunda, Quarta e Sexta"
          { name: 'schedule_start_time', type: 'text', max: 10 }, // ex: "19:00"
          { name: 'schedule_end_time', type: 'text', max: 10 }, // ex: "21:00"
          {
            name: 'status',
            type: 'select',
            required: true,
            values: ['planejada', 'ativa', 'concluida'],
            maxSelect: 1,
          },
          { name: 'is_live', type: 'bool' },
          { name: 'current_lesson_id', type: 'text', max: 100 },
          { name: 'live_started_at', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_course_classes_course ON course_classes (course)',
          'CREATE INDEX idx_course_classes_teacher ON course_classes (teacher)',
        ],
      })
      app.save(classesCol)
    }

    // 3. Coleção class_lessons (Grade de aulas de cada turma)
    let classLessonsCol
    try {
      classLessonsCol = app.findCollectionByNameOrId('class_lessons')
    } catch (_) {
      classLessonsCol = new Collection({
        name: 'class_lessons',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: '',
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'class',
            type: 'relation',
            collectionId: classesCol.id,
            required: true,
            maxSelect: 1,
            cascadeDelete: true,
          },
          { name: 'title', type: 'text', required: true, max: 250 },
          { name: 'order', type: 'number', onlyInt: true, min: 1 },
          { name: 'scheduled_date', type: 'date' },
          {
            name: 'status',
            type: 'select',
            required: true,
            values: ['agendada', 'em_andamento', 'concluida'],
            maxSelect: 1,
          },
          { name: 'summary', type: 'text', max: 2000 },
          { name: 'material_url', type: 'url' },
          { name: 'recording_url', type: 'url' },
          { name: 'started_at', type: 'date' },
          { name: 'ended_at', type: 'date' },
          { name: 'duration_minutes', type: 'number', min: 0 },
          { name: 'attendees_count', type: 'number', min: 0 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_class_lessons_class ON class_lessons (class)',
          'CREATE INDEX idx_class_lessons_status ON class_lessons (status)',
        ],
      })
      app.save(classLessonsCol)
    }

    // 4. Coleção enrollments (Matrículas dos alunos nas turmas/cursos)
    let enrollmentsCol
    try {
      enrollmentsCol = app.findCollectionByNameOrId('enrollments')
    } catch (_) {
      enrollmentsCol = new Collection({
        name: 'enrollments',
        type: 'base',
        // listRule e viewRule: dono da matrícula, admin, ou se tem acesso com código de acesso
        listRule:
          "@request.auth.id != '' && (student = @request.auth.id || @request.auth.role = 'admin')",
        viewRule: '', // consulta pública pelo access_token
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'student',
            type: 'relation',
            collectionId: usersColId,
            required: true,
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'class',
            type: 'relation',
            collectionId: classesCol.id,
            required: true,
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'course',
            type: 'relation',
            collectionId: coursesCol.id,
            required: false,
            maxSelect: 1,
          },
          {
            name: 'payment_status',
            type: 'select',
            required: true,
            values: ['pendente', 'paga', 'cancelada'],
            maxSelect: 1,
          },
          { name: 'paid_at', type: 'date' },
          { name: 'amount', type: 'number', min: 0 },
          { name: 'access_code', type: 'text', required: true, max: 80 },
          { name: 'student_name', type: 'text', max: 200 },
          { name: 'student_email', type: 'email' },
          { name: 'student_cpf', type: 'text', max: 30 },
          { name: 'asaas_payment_id', type: 'text', max: 100 },
          { name: 'asaas_customer_id', type: 'text', max: 100 },
          { name: 'asaas_invoice_url', type: 'url' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_enrollments_access_code ON enrollments (access_code)',
          'CREATE UNIQUE INDEX idx_enrollments_student_class ON enrollments (student, class)',
          'CREATE INDEX idx_enrollments_payment_status ON enrollments (payment_status)',
        ],
      })
      app.save(enrollmentsCol)
    }

    // 5. Coleção live_room_events (Presença, quem entrou, quem saiu, qual aula está vendo)
    let liveEventsCol
    try {
      liveEventsCol = app.findCollectionByNameOrId('live_room_events')
    } catch (_) {
      liveEventsCol = new Collection({
        name: 'live_room_events',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'class',
            type: 'relation',
            collectionId: classesCol.id,
            required: true,
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'user',
            type: 'relation',
            collectionId: usersColId,
            required: true,
            maxSelect: 1,
          },
          {
            name: 'event_type',
            type: 'select',
            required: true,
            values: ['enter', 'leave', 'lesson_view', 'heartbeat'],
            maxSelect: 1,
          },
          { name: 'current_lesson_title', type: 'text', max: 200 },
          { name: 'active', type: 'bool' },
          { name: 'last_seen_at', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_live_events_class ON live_room_events (class, active)',
          'CREATE INDEX idx_live_events_user ON live_room_events (user)',
        ],
      })
      app.save(liveEventsCol)
    }

    // 6. Coleção live_room_messages (Chat em tempo real da turma ao vivo)
    let liveChatCol
    try {
      liveChatCol = app.findCollectionByNameOrId('live_room_messages')
    } catch (_) {
      liveChatCol = new Collection({
        name: 'live_room_messages',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule:
          "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin')",
        deleteRule:
          "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin')",
        fields: [
          {
            name: 'class',
            type: 'relation',
            collectionId: classesCol.id,
            required: true,
            maxSelect: 1,
            cascadeDelete: true,
          },
          {
            name: 'author',
            type: 'relation',
            collectionId: usersColId,
            required: false, // se for mensagem de sistema, pode ser null
            maxSelect: 1,
          },
          { name: 'content', type: 'text', required: true, max: 2000 },
          {
            name: 'type',
            type: 'select',
            required: true,
            values: ['chat', 'system', 'announcement'],
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_live_messages_class ON live_room_messages (class, created)'],
      })
      app.save(liveChatCol)
    }

    // 7. Seed Curso "SERPRÓ" + Turma 1 + Grade inicial + Matrícula de teste
    let serproCourse
    try {
      serproCourse = app.findFirstRecordByData('courses', 'slug', 'serpro-capacitacao')
    } catch (_) {
      serproCourse = new Record(coursesCol)
      serproCourse.set('title', 'SERPRÓ — Tecnologia, Métodos & Carreira Pública')
      serproCourse.set('slug', 'serpro-capacitacao')
      serproCourse.set(
        'description',
        'Curso preparatório completo SERPRÓ com imersão ao vivo, resolução de provas, informática avançada e mentoria 360.',
      )
      serproCourse.set('price', 297.0)
      serproCourse.set('active', true)
      app.save(serproCourse)
    }

    // Buscar admin para atribuir como professor padrão
    let adminUser = null
    try {
      adminUser = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
    } catch (_) {}

    let serproClass
    try {
      serproClass = app.findFirstRecordByData('course_classes', 'name', 'SERPRÓ — Turma 1')
    } catch (_) {
      serproClass = new Record(classesCol)
      serproClass.set('name', 'SERPRÓ — Turma 1')
      serproClass.set('course', serproCourse.id)
      if (adminUser) {
        serproClass.set('teacher', adminUser.id)
      }
      serproClass.set('schedule_days', 'Segunda, Quarta e Sexta')
      serproClass.set('schedule_start_time', '19:30')
      serproClass.set('schedule_end_time', '21:30')
      serproClass.set('status', 'ativa')
      serproClass.set('is_live', false)
      app.save(serproClass)
    }

    // Grade de aulas da Turma 1 do SERPRÓ
    const initialLessons = [
      {
        title: 'Aula Inaugural: Visão Geral do Edital SERPRÓ e Arquitetura de Nuvem',
        order: 1,
        status: 'agendada',
        summary:
          'Apresentação do cronograma, método de estudos Planner 360 e introdução aos fundamentos de infraestrutura.',
        duration_minutes: 90,
      },
      {
        title: 'Segurança da Informação, LGPD e Gestão de Incidentes em TI',
        order: 2,
        status: 'agendada',
        summary:
          'Casos práticos de criptografia, políticas de segurança corporativa e questões de bancas recentes.',
        duration_minutes: 100,
      },
      {
        title: 'Banco de Dados Relacional, NoSQL e Engenharia de Software Moderna',
        order: 3,
        status: 'agendada',
        summary: 'Modelagem dimensional, SQL avançado, transações ACID e microsserviços.',
        duration_minutes: 110,
      },
      {
        title: 'Mentoria Ao Vivo: Simulado Prático e Resolução Interativa de Questões',
        order: 4,
        status: 'agendada',
        summary:
          'Sessão aberta ao vivo com tirada de dúvidas, cronômetro de questões e dicas de reta final.',
        duration_minutes: 120,
      },
    ]

    for (const l of initialLessons) {
      try {
        app.findRecordsByFilter(
          'class_lessons',
          'class = "' + serproClass.id + '" && title = "' + l.title + '"',
          'created',
          1,
          0,
        )
      } catch (_) {
        const lessonRec = new Record(classLessonsCol)
        lessonRec.set('class', serproClass.id)
        lessonRec.set('title', l.title)
        lessonRec.set('order', l.order)
        lessonRec.set('status', l.status)
        lessonRec.set('summary', l.summary)
        lessonRec.set('duration_minutes', l.duration_minutes)
        app.save(lessonRec)
      }
    }

    // Matricular um aluno de teste real (ex.: Carlos M. carlos.seed@mudarcurso.com.br ou Otaviano Costa)
    // Criamos uma matrícula paga com código de acesso único 'ALUNO-SERPRO-8899'
    let sampleStudent = null
    try {
      sampleStudent = app.findAuthRecordByEmail('users', 'carlos.seed@mudarcurso.com.br')
    } catch (_) {}

    if (sampleStudent) {
      try {
        app.findFirstRecordByData('enrollments', 'access_code', 'ALUNO-SERPRO-8899')
      } catch (_) {
        const enr = new Record(enrollmentsCol)
        enr.set('student', sampleStudent.id)
        enr.set('class', serproClass.id)
        enr.set('course', serproCourse.id)
        enr.set('payment_status', 'paga')
        enr.set('paid_at', new Date().toISOString())
        enr.set('amount', 297.0)
        enr.set('access_code', 'ALUNO-SERPRO-8899')
        enr.set('student_name', sampleStudent.getString('name') || 'Carlos M.')
        enr.set(
          'student_email',
          sampleStudent.getString('email') || 'carlos.seed@mudarcurso.com.br',
        )
        enr.set('student_cpf', '012.345.678-99')
        enr.set('asaas_payment_id', 'pay_serpro_demo_real_001')
        enr.set('asaas_invoice_url', 'https://www.asaas.com/i/demo-serpro-001')
        app.save(enr)
      }
    }
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('live_room_messages'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('live_room_events'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('enrollments'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('class_lessons'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('course_classes'))
    } catch (_) {}
    try {
      app.delete(app.findCollectionByNameOrId('courses'))
    } catch (_) {}
  },
)
