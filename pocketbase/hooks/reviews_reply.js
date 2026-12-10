// Frente 4 — Hook: responder avaliação como instrutor.
// POST /backend/v1/reviews-reply
//   body { review_id, reply }  → grava instructor_reply (e instructor_reply_at via autodate)
//
// Quem pode responder:
//  - admin_master: qualquer avaliação;
//  - instrutor: apenas se for o dono do curso da avaliação (courses.instructor_user
//    igual ao usuário autenticado, ou courses.instructor_email igual ao e-mail dele).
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
        const course = $app.findRecordById('courses', review.getString('course'))
        const instructorUser = course.getString('instructor_user') || ''
        const instructorEmail = (course.getString('instructor_email') || '').toLowerCase()
        const authEmail = (auth.getString('email') || '').toLowerCase()
        isCourseInstructor =
          (instructorUser && instructorUser === auth.id) ||
          (instructorEmail && instructorEmail === authEmail)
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
