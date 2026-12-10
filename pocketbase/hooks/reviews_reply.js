// Frente 4 — Hook: responder avaliação como instrutor.
// POST /backend/v1/reviews-reply
//   body { review_id, reply }  → grava instructor_reply (e instructor_reply_at via autodate)
//
// Quem pode responder:
//  - admin_master: qualquer avaliação;
//  - instrutor (role professor): apenas se for o dono do curso da avaliação.
//    POSSE REAL: courses NÃO tem instructor_user/instructor_email — a vinculação
//    usada no projeto é courses.instructor_name (contém o nome do usuário, mesma
//    lógica do instructor_metrics.js) OU course_classes.teacher = usuário autenticado.
//
// Segurança: $apis.requireAuth() + checagem de permissão dentro do handler.

routerAdd(
  'POST',
  '/backend/v1/reviews-reply',
  (e) => {
    const info = e.requestInfo() // PocketBase v0.23+: NUNCA $apis.requestInfo

    const auth = e.auth
    if (!auth) {
      return e.json(401, { success: false, error: 'Autenticação obrigatória.' })
    }

    const body = info.body || {}
    const reviewId = body.review_id ? String(body.review_id) : ''
    const reply = body.reply ? String(body.reply).trim().slice(0, 2000) : ''
    const clear = body.clear === true

    if (!reviewId) {
      return e.json(400, { success: false, error: 'Informe o id da avaliação.' })
    }
    if (!clear && !reply) {
      return e.json(400, { success: false, error: 'Escreva a resposta antes de enviar.' })
    }

    let review = null
    try {
      review = $app.findRecordById('course_reviews', reviewId)
    } catch (_) {
      return e.json(404, { success: false, error: 'Avaliação não encontrada.' })
    }

    const role = auth.getString('role') || ''
    const isMaster = role === 'admin_master'

    if (!isMaster) {
      let isCourseInstructor = false
      try {
        const courseId = review.getString('course')
        const authName = (auth.getString('name') || auth.getString('username') || '')
          .trim()
          .toLowerCase()

        // Vínculo 1: courses.instructor_name contém o nome do usuário (mesma
        // lógica do instructor_metrics.js — courses não tem instructor_user).
        const owned = $app.findRecordsByFilter(
          'courses',
          'id = "' + courseId + '" && instructor_name ~ "' + authName.replace(/"/g, '') + '"',
          '',
          1,
          0,
        )
        if (owned && owned.length > 0) {
          isCourseInstructor = true
        }

        // Vínculo 2: instrutor é teacher de alguma turma (course_classes) do curso.
        if (!isCourseInstructor) {
          const classes = $app.findRecordsByFilter(
            'course_classes',
            'course = "' + courseId + '" && teacher = "' + auth.id + '"',
            '',
            1,
            0,
          )
          if (classes && classes.length > 0) {
            isCourseInstructor = true
          }
        }
      } catch (_) {
        isCourseInstructor = false
      }
      if (!isCourseInstructor) {
        return e.json(403, {
          success: false,
          error: 'Somente o instrutor responsável pelo curso ou um administrador pode responder.',
        })
      }
    }

    try {
      if (clear || !reply) {
        review.set('instructor_reply', '')
        review.set('instructor_reply_at', null)
      } else {
        review.set('instructor_reply', reply)
        review.set('instructor_reply_at', new Date().toISOString())
      }
      $app.save(review)
    } catch (err) {
      return e.json(500, { success: false, error: 'Falha ao salvar a resposta: ' + err })
    }

    return e.json(200, {
      success: true,
      instructor_reply: review.getString('instructor_reply') || '',
      instructor_reply_at: review.getString('instructor_reply_at') || '',
    })
  },
  $apis.requireAuth(),
)
