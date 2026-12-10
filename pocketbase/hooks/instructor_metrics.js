// Endpoint de métricas do instrutor: POST /backend/v1/instructor-metrics
// Retorna, por curso do instrutor (courses.instructor_name ~ nome do usuário
// autenticado), nº de alunos (enrollments), receita (course_payments pagos) e
// média de avaliações (course_reviews) — mais totais gerais e alunos de cada
// curso (frente 3: lista de alunos com nome do usuário).
//
// Feito como hook porque as regras de acesso de enrollments/course_reviews
// não garantem leitura agregada pelo instrutor no frontend.

routerAdd(
  'POST',
  '/backend/v1/instructor-metrics',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const user = e.auth
    const userName = (user.getString('name') || user.getString('username') || '').trim()
    const isAdmin = user.getString('role') === 'admin_master'

    // Cursos do instrutor (admin master vê todos)
    let courses = []
    try {
      const filter = isAdmin ? "id != ''" : 'instructor_name ~ "' + userName.replace(/"/g, '') + '"'
      courses = $app.findRecordsByFilter('courses', filter, 'title', 100, 0)
    } catch (err) {
      console.warn('[instructor-metrics] Erro ao buscar cursos:', err)
      return e.json(200, { success: false, message: 'Falha ao buscar cursos.' })
    }

    const metrics = []
    let totalStudents = 0
    let totalRevenue = 0
    let totalReviews = 0
    let reviewSum = 0
    let totalLessons = 0

    for (const course of courses) {
      const courseId = course.id
      let students = 0
      let revenue = 0
      let reviews = 0
      let revSum = 0
      let lessons = 0

      // Alunos matriculados (enrollments, payment_status paga ou pendente — conta todas)
      let enrollmentRecords = []
      try {
        enrollmentRecords = $app.findRecordsByFilter(
          'enrollments',
          'course = "' + courseId + '"',
          '-created',
          500,
          0,
        )
      } catch (_) {}
      students = enrollmentRecords.length

      // Alunos matriculados (frente 3 + CSV: nome, e-mail, status e data)
      const studentList = []
      for (const enr of enrollmentRecords.slice(0, 100)) {
        let name = ''
        let email = ''
        try {
          const sid = enr.getString('student')
          if (sid) {
            const u = $app.findRecordById('users', sid)
            name = u.getString('name') || u.getString('username') || ''
            email = u.getString('email') || ''
          }
        } catch (_) {}
        if (!name) name = 'Aluno'
        studentList.push({
          name: name,
          email: email,
          status: enr.getString('payment_status') || '',
          created: enr.getString('created'),
        })
      }

      // Receita: course_payments pagos do curso
      try {
        const pays = $app.findRecordsByFilter(
          'course_payments',
          'course = "' + courseId + '" && status = "paid"',
          '-created',
          500,
          0,
        )
        for (const p of pays) {
          revenue += Number(p.get('amount')) || 0
        }
      } catch (_) {}

      // Avaliações
      try {
        const revs = $app.findRecordsByFilter(
          'course_reviews',
          'course = "' + courseId + '"',
          '-created',
          500,
          0,
        )
        for (const r of revs) {
          const rating = Number(r.get('rating')) || 0
          if (rating > 0) {
            reviews++
            revSum += rating
          }
        }
      } catch (_) {}

      // Aulas publicadas (lessons do curso) — best effort
      try {
        const les = $app.findRecordsByFilter(
          'lessons',
          'course = "' + courseId + '"',
          'created',
          500,
          0,
        )
        lessons = les.length
      } catch (_) {}

      metrics.push({
        course_id: courseId,
        title: course.getString('title') || 'Curso',
        slug: course.getString('slug') || '',
        students: students,
        revenue: Math.round(revenue * 100) / 100,
        reviews_count: reviews,
        reviews_avg: reviews > 0 ? Math.round((revSum / reviews) * 10) / 10 : 0,
        lessons: lessons,
        students_list: studentList,
      })

      totalStudents += students
      totalRevenue += revenue
      totalReviews += reviews
      reviewSum += revSum
      totalLessons += lessons
    }

    return e.json(200, {
      success: true,
      instructor_name: userName,
      totals: {
        courses: metrics.length,
        students: totalStudents,
        revenue: Math.round(totalRevenue * 100) / 100,
        reviews_count: totalReviews,
        reviews_avg: totalReviews > 0 ? Math.round((reviewSum / totalReviews) * 10) / 10 : 0,
        lessons: totalLessons,
      },
      courses: metrics,
    })
  },
  $apis.requireAuth(),
)
