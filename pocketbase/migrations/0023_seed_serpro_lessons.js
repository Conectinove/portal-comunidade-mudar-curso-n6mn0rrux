migrate(
  (app) => {
    let serproClass
    try {
      serproClass = app.findFirstRecordByData('course_classes', 'name', 'SERPRÓ — Turma 1')
    } catch (_) {
      return
    }

    const classLessonsCol = app.findCollectionByNameOrId('class_lessons')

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
      const records = app.findRecordsByFilter(
        'class_lessons',
        'class = "' + serproClass.id + '" && title = "' + l.title + '"',
        'created',
        1,
        0,
      )
      if (records.length === 0) {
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
  },
  (app) => {
    // Revert opcional
  },
)
