// pocketbase/migrations/0160_matricular_janete_redacao_1000.js
migrate(
  (app) => {
    const studentUserId = 'y0t9e8lnmkq4e86'
    const studentEmail = 'janete.henz@gmail.com'
    const courseId = '6n4wg8xsbbsgb4j'
    const classId = 'rgxz2j1j4mg1rr3'

    console.log('Migração 0160: Iniciando matrícula de Janete Muller em Redação 1000...')

    if (!app.hasTable('enrollments')) {
      console.warn('Migração 0160: Tabela enrollments não encontrada.')
      return
    }

    const enrollmentsCol = app.findCollectionByNameOrId('enrollments')

    // 1. Verificar idempotência: verificar se já existe matrícula dessa usuária nesse curso ou turma
    try {
      const existing = app.findRecordsByFilter(
        'enrollments',
        'student = {:std} && (course = {:crs} || class = {:cls})',
        'created',
        1,
        0,
        {
          std: studentUserId,
          crs: courseId,
          cls: classId,
        },
      )

      if (existing && existing.length > 0) {
        console.log(
          `Migração 0160: Usuária ${studentUserId} já possui matrícula registrada (${existing[0].id}). Operação idempotente no-op.`,
        )
        return
      }
    } catch (errCheck) {
      console.warn('Migração 0160: Aviso na verificação de matrícula existente:', errCheck)
    }

    // 2. Buscar dados da usuária para complementar campos do registro
    let studentName = 'Janete Muller'
    let studentPhone = '(69) 98412-9320'
    try {
      const user = app.findRecordById('users', studentUserId)
      if (user) {
        studentName = user.getString('name') || studentName
        studentPhone = user.getString('phone') || studentPhone
      }
    } catch (errUser) {
      console.warn('Migração 0160: Usuário buscado por fallback:', errUser)
    }

    // 3. Gerar código de acesso único
    const randomSuffix = $security.randomString(6).toUpperCase()
    const accessCode = 'MAT-RED1000-' + randomSuffix

    // 4. Criar o registro de matrícula
    // Decisão do admin/cortesia interna: NÃO disparar cobrança Asaas
    // payment_status: 'paga' (para liberação imediata como cortesia)
    // amount: 0
    // aluno_bolsista: 'Bolsista / Cortesia'
    // enrollment_origin: 'admin_cortesia'
    // status_aluno: 'ATIVO'
    // tipo_acesso: 'ALUNO'
    // billing_type: 'CORTESIA'
    const enrollment = new Record(enrollmentsCol, {
      student: studentUserId,
      class: classId,
      course: courseId,
      access_code: accessCode,
      payment_status: 'paga',
      paid_at: new Date().toISOString().replace('T', ' ').substring(0, 19) + 'Z',
      amount: 0,
      student_name: studentName,
      student_email: studentEmail,
      student_phone: studentPhone,
      enrollment_origin: 'admin_cortesia',
      status_aluno: 'ATIVO',
      tipo_acesso: 'ALUNO',
      aluno_bolsista: 'Bolsista / Cortesia',
      billing_type: 'CORTESIA',
      product_slug: 'redacao-1000',
    })

    app.save(enrollment)
    console.log(
      `Migração 0160: Matrícula de ${studentName} criada com sucesso (ID: ${enrollment.id}, Access: ${accessCode}).`,
    )
  },
  (app) => {
    // Reversão segura
    try {
      const studentUserId = 'y0t9e8lnmkq4e86'
      const courseId = '6n4wg8xsbbsgb4j'
      const classId = 'rgxz2j1j4mg1rr3'

      const existing = app.findRecordsByFilter(
        'enrollments',
        'student = {:std} && (course = {:crs} || class = {:cls})',
        'created',
        10,
        0,
        {
          std: studentUserId,
          crs: courseId,
          cls: classId,
        },
      )

      for (const enr of existing) {
        app.delete(enr)
      }
    } catch (_) {}
  },
)
