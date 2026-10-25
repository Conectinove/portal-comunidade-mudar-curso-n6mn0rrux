migrate(
  (app) => {
    // 1. Localiza a turma alvo: "SERPRÓ — Turma 1" (id conhecido: 1ymu9sb3cdvqqzq)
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
      throw new Error(
        'Turma "SERPRÓ — Turma 1" não encontrada em course_classes. Abortando migração.',
      )
    }

    const classId = serproClass.id
    const attendanceCol = app.findCollectionByNameOrId('attendance_records')
    if (!attendanceCol) {
      throw new Error('Coleção attendance_records não encontrada.')
    }

    // 2. Determinar o usuário "admin" para o campo recorded_by (relation -> users)
    let adminUser = null
    try {
      adminUser = app.findFirstRecordByFilter('users', 'role = "admin_master"')
    } catch (_) {}
    if (!adminUser) {
      try {
        adminUser = app.findFirstRecordByFilter('users', 'role = "admin"')
      } catch (_) {}
    }
    if (!adminUser) {
      // Fallback: pega o primeiro usuário existente
      try {
        adminUser = app.findFirstRecordByFilter('users', 'id != ""')
      } catch (_) {}
    }
    if (!adminUser) {
      throw new Error('Nenhum usuário administrador encontrado para preencher recorded_by.')
    }
    const adminUserId = adminUser.id

    // 3. Data de hoje (UTC)
    const now = new Date()
    const yyyy = now.getUTCFullYear()
    const mm = String(now.getUTCMonth() + 1).padStart(2, '0')
    const dd = String(now.getUTCDate()).padStart(2, '0')
    const todayStr = `${yyyy}-${mm}-${dd}`
    const attendanceDateTime = `${todayStr} 12:00:00.000Z`

    // 4. Os 5 alunos a registrar: Pedro, Ronaldo, Carlos, Otaviano e Ana
    // Buscamos os IDs reais de cada aluno consultando enrollments da turma e a coleção users.
    const targets = [
      {
        alias: 'Pedro',
        userQuery: 'name ~ "Pedro Jose da Silva" || (name ~ "Pedro" && role = "professor")',
        enrollQuery: `class = "${classId}" && student_name ~ "Pedro"`,
      },
      {
        alias: 'Ronaldo',
        userQuery: 'email = "ronaldoconectinove@gmail.com" || name ~ "Ronaldo Barreto"',
        enrollQuery: `class = "${classId}" && (student_name ~ "Ronaldo" || student_email ~ "ronaldo")`,
      },
      {
        alias: 'Carlos',
        userQuery: 'name ~ "Carlos Silva Teste" || name ~ "Carlos M."',
        enrollQuery: `class = "${classId}" && student_name ~ "Carlos"`,
      },
      {
        alias: 'Otaviano',
        userQuery: 'name ~ "Otaviano"',
        enrollQuery: `class = "${classId}" && student_name ~ "Otaviano"`,
      },
      {
        alias: 'Ana',
        userQuery: 'name ~ "Ana da Silva Albuquerque" || name ~ "Ana Silva"',
        enrollQuery: `class = "${classId}" && student_name ~ "Ana"`,
      },
    ]

    const noteText = 'Chamada de abertura — ajustar no painel'
    const statusVal = 'present' // enum schema: present | absent | late

    for (const t of targets) {
      let resolvedUserId = ''

      // 1ª tentativa: buscar em enrollments da turma (prioridade: matrícula vinculada)
      try {
        const enr = app.findFirstRecordByFilter('enrollments', t.enrollQuery)
        if (enr) {
          const s = enr.getString('student')
          if (s) {
            resolvedUserId = s
          }
        }
      } catch (_) {}

      // 2ª tentativa: buscar diretamente em users
      if (!resolvedUserId) {
        try {
          const u = app.findFirstRecordByFilter('users', t.userQuery)
          if (u) {
            resolvedUserId = u.id
          }
        } catch (_) {}
      }

      if (!resolvedUserId) {
        throw new Error(
          `Não foi possível localizar o usuário para o aluno "${t.alias}" na turma SERPRÓ.`,
        )
      }

      // Idempotência por aluno: verifica se já existe registro para user + class na data de hoje
      let existingRecord = null
      try {
        existingRecord = app.findFirstRecordByFilter(
          'attendance_records',
          `user = "${resolvedUserId}" && class = "${classId}" && date >= "${todayStr} 00:00:00" && date <= "${todayStr} 23:59:59"`,
        )
      } catch (_) {}

      if (existingRecord) {
        // Atualiza campos caso necessário
        existingRecord.set('status', statusVal)
        existingRecord.set('note', noteText)
        existingRecord.set('recorded_by', adminUserId)
        app.save(existingRecord)
      } else {
        // Cria novo registro com os campos reais do schema de attendance_records:
        // user (relation), class (relation), date (date), status (select), note (text), recorded_by (relation)
        const record = new Record(attendanceCol, {
          user: resolvedUserId,
          class: classId,
          date: attendanceDateTime,
          status: statusVal,
          note: noteText,
          recorded_by: adminUserId,
        })
        app.save(record)
      }
    }
  },
  (app) => {
    // Reversão: remove os registros criados com a nota específica
    try {
      const records = app.findRecordsByFilter(
        'attendance_records',
        'note = "Chamada de abertura — ajustar no painel"',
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
