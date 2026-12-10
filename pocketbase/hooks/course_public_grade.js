// Leitura pública da grade de um curso (módulos + aulas publicadas).
// A coleção classroom_lessons exige autenticação (list/view = @request.auth.id != ''),
// o que impederia o visitante de ver a grade em /curso/:id antes de logar.
// Segue o padrão do hook public_profile.js: rota GET pública, só leitura.
routerAdd('GET', '/backend/v1/public/course-grade', (e) => {
  const info = e.requestInfo()
  const query = (info.query && info.query.course) || ''
  const courseId = String(query).trim()

  if (!courseId) {
    return e.badRequestError('O parâmetro course é obrigatório.')
  }

  // Resolve por id ou slug
  let course = null
  try {
    course = $app.findRecordById('courses', courseId)
  } catch (_) {
    try {
      course = $app.findFirstRecordByData('courses', 'slug', courseId)
    } catch (err) {
      return e.notFoundError('Curso não encontrado.')
    }
  }
  if (!course) return e.notFoundError('Curso não encontrado.')

  // Aulas publicadas deste curso, ordenadas por ordem/created
  let lessons = []
  try {
    lessons = $app.findRecordsByFilter(
      'classroom_lessons',
      'course_id = "' + course.id + '" && published = true',
      'order,created',
      500,
      0,
    )
  } catch (errA) {
    try {
      // Fallback: campo course (relation) em vez de course_id
      lessons = $app.findRecordsByFilter(
        'classroom_lessons',
        'course = "' + course.id + '" && published = true',
        'order,created',
        500,
        0,
      )
    } catch (errB) {
      console.log('course_public_grade: erro ao listar aulas: ' + errB)
      lessons = []
    }
  }

  // Módulos do curso
  let modules = []
  try {
    modules = $app.findRecordsByFilter(
      'course_modules',
      'course = "' + course.id + '"',
      'order,created',
      100,
      0,
    )
  } catch (err) {
    console.log('course_public_grade: erro ao listar módulos: ' + err)
    modules = []
  }

  const lessonsOut = lessons.map((l, index) => {
    let moduleId = ''
    try {
      moduleId = l.getString('module_id') || ''
    } catch (_) {}
    let lessonTitle = ''
    try {
      lessonTitle = l.getString('title') || ''
    } catch (_) {}
    let order = 0
    try {
      order = l.getInt('order') || 0
    } catch (_) {}
    let duration = 0
    try {
      duration = l.getInt('duration_minutes') || 0
    } catch (_) {}
    let track = ''
    try {
      track = l.getString('track') || ''
    } catch (_) {}
    return {
      id: l.id,
      title: lessonTitle,
      order: order,
      duration_minutes: duration,
      track: track,
      module_id: moduleId,
      index: index + 1,
    }
  })

  const modulesOut = modules.map((m) => {
    let title = ''
    try {
      title = m.getString('title') || ''
    } catch (_) {}
    let order = 0
    try {
      order = m.getInt('order') || 0
    } catch (_) {}
    let badge = ''
    try {
      badge = m.getString('badge_label') || ''
    } catch (_) {}
    let icon = ''
    try {
      icon = m.getString('icon') || ''
    } catch (_) {}
    return { id: m.id, title: title, order: order, badge_label: badge, icon: icon }
  })

  return e.json(200, {
    course_id: course.id,
    title: course.getString('title'),
    modules: modulesOut,
    lessons: lessonsOut,
  })
})
