migrate(
  (app) => {
    // 1. Localiza a turma "SERPRÓ — Turma 1" (ou variações com hífen / id conhecido 1ymu9sb3cdvqqzq)
    let serproClass = null
    try {
      serproClass = app.findRecordById('course_classes', '1ymu9sb3cdvqqzq')
    } catch (_) {
      try {
        serproClass = app.findFirstRecordByFilter(
          'course_classes',
          'name ~ "SERPRÓ" && (name ~ "Turma 1" || name ~ "Turma 01")',
        )
      } catch (_) {}
    }

    if (!serproClass) {
      console.log('Turma SERPRÓ — Turma 1 não encontrada, pulando seed de presença.')
      return
    }

    const classId = serproClass.id
    const attendanceCol = app.findCollectionByNameOrId('attendance_records')

    // Data de hoje no formato YYYY-MM-DD
    const now = new Date()
    const yyyy = now.getUTCFullYear()
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0')
    const dd = String(now.getUTCDate()).padStart(2, '0')
    const todayStr = `${yyyy}-${mm}-${dd}`

    // 2. Verifica se já existe qualquer registro de presença para esta turma na data de hoje
    const existingForToday = app.findRecordsByFilter(
      'attendance_records',
      `class = "${classId}" && date >= "${todayStr} 00:00:00.000Z" && date <= "${todayStr} 23:59:59.999Z"`,
      '',
      1,
      0,
    )

    if (existingForToday && existingForToday.length > 0) {
      console.log(
        `Presença para a turma ${classId} na data ${todayStr} já existe. Pulando migração.`,
      )
      return
    }

    // 3. Os 5 alunos especificados: Pedro, Ronaldo, Carlos, Otaviano, Ana
    // Buscamos o usuário correspondente no banco (ou na lista de matrículas) para ter o ID real do usuário
    const studentsConfig = [
      {
        keyword: 'Pedro',
        defaultName: 'Pedro Barreto',
        userFilter: 'name ~ "Pedro"',
      },
      {
        keyword: 'Ronaldo',
        defaultName: 'Ronaldo Barreto',
        userFilter: 'name ~ "Ronaldo"',
      },
      {
        keyword: 'Carlos',
        defaultName: 'Carlos M.',
        userFilter: 'name ~ "Carlos"',
      },
      {
        keyword: 'Otaviano',
        defaultName: 'Otaviano Costa e Silva',
        userFilter: 'name ~ "Otaviano"',
      },
      {
        keyword: 'Ana',
        defaultName: 'Ana Silva',
        userFilter: 'name ~ "Ana"',
      },
    ]

    for (const item of studentsConfig) {
      let resolvedUserId = ''
      let resolvedStudentName = item.defaultName

      // Tenta achar via tabela users
      try {
        const u = app.findFirstRecordByFilter('users', item.userFilter)
        if (u) {
          resolvedUserId = u.id
          if (u.getString('name')) {
            resolvedStudentName = u.getString('name')
          }
        }
      } catch (_) {}

      // Se não achou em users, tenta via enrollments da turma
      if (!resolvedUserId) {
        try {
          const enr = app.findFirstRecordByFilter(
            'enrollments',
            `class = "${classId}" && student_name ~ "${item.keyword}"`,
          )
          if (enr) {
            resolvedUserId = enr.getString('student')
            if (enr.getString('student_name')) {
              resolvedStudentName = enr.getString('student_name')
            }
          }
        } catch (_) {}
      }

      // Se ainda não tiver ID de usuário válido (15 chars), cria um registro apontando student_name
      // Nota: o schema de attendance_records possui student (relation para users) e student_name (texto).
      const record = new Record(attendanceCol)
      record.set('class', classId)
      if (resolvedUserId) {
        record.set('student', resolvedUserId)
      }
      record.set('student_name', resolvedStudentName)
      // PocketBase DateField armazena como UTC ISO string
      record.set('date', `${todayStr} 12:00:00.000Z`)
      record.set('status', 'presente')
      record.set('notes', 'Chamada de abertura — ajustar no painel')
      record.set('recorded_by', 'admin')

      try {
        app.save(record)
      } catch (err) {
        console.log(`Erro ao salvar presença para ${resolvedStudentName}:`, err)
      }
    }
  },
  (app) => {
    // Reversão opcional (não estritamente necessária para backfills idempotentes)
    try {
      const records = app.findRecordsByFilter(
        'attendance_records',
        'notes = "Chamada de abertura — ajustar no painel"',
        '',
        100,
        0,
      )
      for (const r of records) {
        try {
          app.delete(r)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
