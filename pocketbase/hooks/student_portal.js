routerAdd('GET', '/backend/v1/student/portal/{code}', (e) => {
  const pathParams = e.requestInfo()?.pathParams || {}
  const code = pathParams.code || ''
  if (!code) return e.badRequestError('Código de acesso é obrigatório')

  const enrollments = $app.findRecordsByFilter(
    'enrollments',
    'access_code = "' + code.trim() + '"',
    'created',
    1,
    0,
  )

  if (enrollments.length === 0) {
    return e.notFoundError('Aluno ou matrícula não encontrada para este código de acesso')
  }

  const enrollment = enrollments[0]
  const studentId = enrollment.getString('student')
  const classId = enrollment.getString('class')
  const courseId = enrollment.getString('course')

  const studentUser = $app.findRecordById('users', studentId)
  const courseClass = classId ? $app.findRecordById('course_classes', classId) : null
  const course = courseId ? $app.findRecordById('courses', courseId) : null

  // Aulas da turma
  let lessons = []
  if (classId) {
    const lessonRecords = $app.findRecordsByFilter(
      'class_lessons',
      'class = "' + classId + '"',
      'order',
      100,
      0,
    )
    lessons = lessonRecords.map((l) => ({
      id: l.id,
      title: l.getString('title'),
      order: l.getInt('order'),
      status: l.getString('status'),
      summary: l.getString('summary'),
      duration_minutes: l.getInt('duration_minutes'),
      material_url: l.getString('material_url'),
      recording_url: l.getString('recording_url'),
    }))
  }

  // Aulas concluídas
  const completedLessons = lessons.filter((l) => l.status === 'concluida')

  // Certificado emitido para o aluno (se houver)
  let certificate = null
  const certRecords = $app.findRecordsByFilter(
    'certificates',
    'user = "' + studentId + '"',
    '-issued_at',
    1,
    0,
  )
  if (certRecords.length > 0) {
    const c = certRecords[0]
    certificate = {
      id: c.id,
      code: c.getString('code'),
      track: c.getString('track'),
      user_name: c.getString('user_name'),
      duration_hours: c.getInt('duration_hours'),
      lessons_count: c.getInt('lessons_count'),
      issued_at: c.getString('issued_at'),
    }
  }

  // Histórico de eventos da jornada do aluno
  const history = [
    {
      id: 'evt-enr',
      type: 'matricula',
      title: 'Matrícula Realizada',
      date: enrollment.getString('created'),
      description: 'Matrícula solicitada no curso ' + (course?.getString('title') || 'SERPRÓ'),
      status: 'completed',
    },
    {
      id: 'evt-pay',
      type: 'pagamento',
      title:
        enrollment.getString('payment_status') === 'paga'
          ? 'Pagamento Aprovado'
          : 'Pagamento Pendente',
      date: enrollment.getString('paid_at') || enrollment.getString('created'),
      description:
        enrollment.getString('payment_status') === 'paga'
          ? 'Cobrança quitada via Asaas. Aulas liberadas!'
          : 'Aguardando confirmação de pagamento do Asaas.',
      status: enrollment.getString('payment_status') === 'paga' ? 'completed' : 'pending',
    },
  ]

  for (const cl of completedLessons) {
    history.push({
      id: 'evt-les-' + cl.id,
      type: 'aula',
      title: 'Aula Concluída: ' + cl.title,
      date: cl.recording_url ? enrollment.getString('updated') : enrollment.getString('created'),
      description: cl.summary || 'Presença confirmada e conteúdo absorvido.',
      status: 'completed',
    })
  }

  if (certificate) {
    history.push({
      id: 'evt-cert',
      type: 'certificado',
      title: 'Certificado de Conclusão Emitido 🎓',
      date: certificate.issued_at,
      description: 'Certificado oficial gerado com código ' + certificate.code,
      status: 'completed',
    })
  }

  return e.json(200, {
    student_name: enrollment.getString('student_name') || studentUser.getString('name'),
    student_email: enrollment.getString('student_email') || studentUser.getString('email'),
    access_code: enrollment.getString('access_code'),
    payment_status: enrollment.getString('payment_status'),
    paid_at: enrollment.getString('paid_at'),
    amount: enrollment.getInt('amount'),
    course: course
      ? {
          id: course.id,
          title: course.getString('title'),
          description: course.getString('description'),
        }
      : null,
    class: courseClass
      ? {
          id: courseClass.id,
          name: courseClass.getString('name'),
          schedule_days: courseClass.getString('schedule_days'),
          schedule_start_time: courseClass.getString('schedule_start_time'),
          schedule_end_time: courseClass.getString('schedule_end_time'),
          is_live: courseClass.getBool('is_live'),
        }
      : null,
    lessons: lessons,
    completed_lessons: completedLessons,
    certificate: certificate,
    history: history,
    lessons_unlocked: enrollment.getString('payment_status') === 'paga',
  })
})
