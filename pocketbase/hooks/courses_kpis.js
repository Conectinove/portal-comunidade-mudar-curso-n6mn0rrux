// KPIs reais do curso para o modal "Gestão do Curso" (/gestao).
// Por que server-side: course_reviews tem regras list/view VAZIAS (só superuser lê
// direto) e lesson_progress não tem campo course (progresso precisa resolver
// lesson → course_id). Matriculados contam via turmas: course_classes → enrollments.class.
routerAdd(
  'GET',
  '/backend/v1/courses/kpis',
  (e) => {
    const auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    const role = auth.getString('role')
    if (role !== 'admin_master' && role !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores')
    }
    const courseId = String(e.request.url.query().get('course_id') || '').trim()
    if (!courseId) return e.badRequestError('Informe course_id')

    // Matriculados: enrollments cujo class pertence a uma turma do curso
    let matriculados = 0
    let pagos = 0
    let receita = 0
    try {
      const classes = $app.findRecordsByFilter('course_classes', 'course = {:cid}', '', 500, 0, {
        cid: courseId,
      })
      const classIds = classes.map((c) => c.id)
      const enrollments = []
      if (classIds.length > 0) {
        const inClause = classIds.map((id) => '"' + id + '"').join(',')
        enrollments.push(
          ...$app.findRecordsByFilter('enrollments', 'class IN (' + inClause + ')', '', 5000, 0),
        )
      }
      // alguns fluxos gravam só course sem class
      try {
        enrollments.push(
          ...$app.findRecordsByFilter('enrollments', 'course = {:cid}', '', 5000, 0, {
            cid: courseId,
          }),
        )
      } catch (_) {}
      const seen = {}
      for (const enr of enrollments) {
        if (seen[enr.id]) continue
        seen[enr.id] = true
        matriculados++
        if (String(enr.getString('payment_status') || '').toLowerCase() === 'paga') pagos++
      }
    } catch (_) {}

    // Receita: course_payments com status 'confirmed'
    try {
      const payments = $app.findRecordsByFilter('course_payments', 'course = {:cid}', '', 5000, 0, {
        cid: courseId,
      })
      for (const p of payments) {
        if (String(p.getString('status') || '').toLowerCase() === 'confirmed') {
          receita += p.getFloat('amount')
        }
      }
    } catch (_) {}

    // Avaliação: média de course_reviews (regras vazias — só leitura server-side)
    let avaliacao = 0
    let totalReviews = 0
    try {
      const reviews = $app.findRecordsByFilter('course_reviews', 'course = {:cid}', '', 5000, 0, {
        cid: courseId,
      })
      totalReviews = reviews.length
      if (reviews.length > 0) {
        let sum = 0
        for (const r of reviews) sum += r.getFloat('rating')
        avaliacao = Math.round((sum / reviews.length) * 10) / 10
      }
    } catch (_) {}

    // Certificados emitidos
    let certificados = 0
    try {
      const certs = $app.findRecordsByFilter(
        'course_certificates',
        'course = {:cid}',
        '',
        5000,
        0,
        {
          cid: courseId,
        },
      )
      certificados = certs.length
    } catch (_) {}

    // Progresso médio: lesson_progress → classroom_lessons (course_id TEXT)
    let progressoMedio = 0
    let progressoDisponivel = false
    try {
      const lessons = $app.findRecordsByFilter(
        'classroom_lessons',
        'course_id = {:cid}',
        '',
        2000,
        0,
        { cid: courseId },
      )
      if (lessons.length > 0) {
        const lessonIds = lessons.map((l) => l.id)
        const inClause = lessonIds.map((id) => '"' + id + '"').join(',')
        const progress = $app.findRecordsByFilter(
          'lesson_progress',
          'lesson IN (' + inClause + ')',
          '',
          20000,
          0,
        )
        if (progress.length > 0) {
          let sum = 0
          for (const p of progress) {
            const st = String(p.getString('status') || '').toLowerCase()
            sum += st === 'completed' || st === 'concluido' || st === 'concluída' ? 100 : 0
          }
          progressoMedio = Math.round(sum / progress.length)
          progressoDisponivel = true
        }
      }
    } catch (_) {}

    return e.json(200, {
      matriculados: matriculados,
      pagos: pagos,
      receita: receita,
      avaliacao: avaliacao,
      totalReviews: totalReviews,
      certificados: certificados,
      progressoMedio: progressoMedio,
      progressoDisponivel: progressoDisponivel,
    })
  },
  $apis.requireAuth(),
)

// Notificação de novas aulas: ao publicar uma aula (classroom_lessons.published vira
// true), cria registro em notifications para cada aluno matriculado no curso/turma.
onRecordAfterUpdateSuccess((e) => {
  const lesson = e.record
  const courseId = lesson.getString('course_id')
  if (!courseId || lesson.getString('published') !== 'true') return next()
  const wasPublished = e.record.original().getString('published') === 'true'
  if (wasPublished) return next() // só primeira publicação

  try {
    const classes = $app.findRecordsByFilter('course_classes', 'course = {:cid}', '', 500, 0, {
      cid: courseId,
    })
    const seen = {}
    const userIds = []
    for (const c of classes) {
      let enrs = []
      try {
        enrs = $app.findRecordsByFilter('enrollments', 'class = {:cid}', '', 5000, 0, { cid: c.id })
      } catch (_) {
        continue
      }
      for (const enr of enrs) {
        const sid = enr.getString('student')
        if (sid && !seen[sid]) {
          seen[sid] = true
          userIds.push(sid)
        }
      }
    }
    if (userIds.length === 0) return next()

    const collection = $app.findCollectionByNameOrId('notifications')
    let title = 'Nova aula publicada'
    let body = 'Uma nova aula foi publicada no seu curso.'
    try {
      title = 'Nova aula: ' + lesson.getString('title')
      body = 'A aula "' + lesson.getString('title') + '" já está disponível na sua sala de aula.'
    } catch (_) {}
    for (const uid of userIds) {
      const rec = new Record(collection)
      rec.set('user', uid)
      rec.set('title', title)
      rec.set('body', body)
      rec.set('link', '/sala-de-aula')
      rec.set('read', false)
      rec.set('type', 'aula')
      $app.save(rec)
    }
  } catch (err) {
    console.log('course_lessons_notify erro: ' + String(err))
  }
  return next()
}, 'classroom_lessons')
