// Frente C — Hook de moderação de avaliações de cursos (course_reviews).
// POST /backend/v1/reviews-moderate
//   body {}                            → lista todas (autor/curso/nota/comentário/data)
//   body { action: 'delete', id }      → exclui por id
// Segurança: $apis.requireAuth() + cheque de role admin_master dentro do handler
// (as regras da coleção sozinhas não garantem a leitura admin agregada no frontend).

routerAdd(
  'POST',
  '/backend/v1/reviews-moderate',
  (e) => {
    const info = e.requestInfo() // PocketBase v0.23+: NUNCA $apis.requestInfo

    const auth = e.auth
    if (!auth) {
      return e.json(401, { success: false, error: 'Autenticação obrigatória.' })
    }
    if (auth.getString('role') !== 'admin_master') {
      return e.json(403, { success: false, error: 'Acesso restrito a administradores master.' })
    }

    const body = info.body || {}
    const action = body.action || 'list'

    // ---------- DELETE ----------
    if (action === 'delete') {
      const id = body.id ? String(body.id) : ''
      if (!id) {
        return e.json(400, { success: false, error: 'Informe o id da avaliação a excluir.' })
      }
      let record = null
      try {
        record = $app.findRecordById('course_reviews', id)
      } catch (_) {
        return e.json(404, { success: false, error: 'Avaliação não encontrada.' })
      }
      try {
        $app.delete(record)
      } catch (err) {
        return e.json(500, { success: false, error: 'Falha ao excluir avaliação: ' + err })
      }
      return e.json(200, { success: true })
    }

    // ---------- LIST ----------
    try {
      const records = $app.findRecordsByFilter('course_reviews', '', '-created', 500, 0)
      const reviews = []
      for (const r of records) {
        let courseTitle = ''
        try {
          const course = $app.findRecordById('courses', r.getString('course'))
          courseTitle = course.getString('title') || course.getString('name') || ''
        } catch (_) {
          courseTitle = ''
        }

        let userName = r.getString('user_name')
        let userEmail = ''
        try {
          const u = $app.findRecordById('users', r.getString('user'))
          if (!userName) userName = u.getString('name') || ''
          userEmail = u.getString('email') || ''
        } catch (_) {
          // autor removido: mantém o user_name gravado no review
        }

        reviews.push({
          id: r.id,
          course: r.getString('course'),
          course_title: courseTitle,
          user: r.getString('user'),
          user_name: userName,
          user_email: userEmail,
          rating: r.getInt('rating'),
          comment: r.getString('comment'),
          instructor_reply: r.getString('instructor_reply'),
          instructor_reply_at: r.getString('instructor_reply_at'),
          created: r.getString('created'),
        })
      }
      return e.json(200, { success: true, reviews })
    } catch (err) {
      return e.json(500, { success: false, error: 'Falha ao listar avaliações: ' + err })
    }
  },
  $apis.requireAuth(),
)
