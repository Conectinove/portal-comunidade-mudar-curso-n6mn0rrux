/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  // 1. Ampliar coleção course_certificates para suportar certificados de aula
  try {
    const courseCerts = app.findCollectionByNameOrId('course_certificates')
    let hasType = false
    let hasLesson = false
    let hasLessonTitle = false

    courseCerts.fields.forEach((f) => {
      if (f.name === 'certificate_type') hasType = true
      if (f.name === 'lesson') hasLesson = true
      if (f.name === 'lesson_title') hasLessonTitle = true
    })

    if (!hasType) {
      courseCerts.fields.add(
        new TextField({
          name: 'certificate_type',
        }),
      )
    }
    if (!hasLesson) {
      courseCerts.fields.add(
        new TextField({
          name: 'lesson',
        }),
      )
    }
    if (!hasLessonTitle) {
      courseCerts.fields.add(
        new TextField({
          name: 'lesson_title',
        }),
      )
    }

    app.save(courseCerts)
  } catch (err) {
    console.warn('[0272] Erro ao atualizar course_certificates:', err)
  }

  // 2. Ampliar ou criar coleção learning_tracks
  let tracksCol = null
  try {
    tracksCol = app.findCollectionByNameOrId('learning_tracks')
  } catch (_) {}

  if (tracksCol) {
    let hasCover = false
    let hasIcon = false
    let hasColor = false
    let hasActive = false

    tracksCol.fields.forEach((f) => {
      if (f.name === 'cover_url') hasCover = true
      if (f.name === 'icon') hasIcon = true
      if (f.name === 'color') hasColor = true
      if (f.name === 'active') hasActive = true
    })

    if (!hasCover) tracksCol.fields.add(new TextField({ name: 'cover_url' }))
    if (!hasIcon) tracksCol.fields.add(new TextField({ name: 'icon' }))
    if (!hasColor) tracksCol.fields.add(new TextField({ name: 'color' }))
    if (!hasActive) tracksCol.fields.add(new BoolField({ name: 'active' }))

    // Garante permissões públicas de leitura
    tracksCol.listRule = ''
    tracksCol.viewRule = ''
    app.save(tracksCol)
  } else {
    tracksCol = new Collection({
      name: 'learning_tracks',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        new TextField({ name: 'id', primaryKey: true }),
        new TextField({ name: 'title', required: true }),
        new TextField({ name: 'description' }),
        new TextField({ name: 'cover_url' }),
        new TextField({ name: 'icon' }),
        new TextField({ name: 'color' }),
        new BoolField({ name: 'active' }),
        new AutodateField({ name: 'created', onCreate: true }),
        new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }),
      ],
    })
    app.save(tracksCol)
  }

  // 3. Criar coleção learning_track_courses para vincular cursos às trilhas com ordem
  let trackCoursesCol = null
  try {
    trackCoursesCol = app.findCollectionByNameOrId('learning_track_courses')
  } catch (_) {}

  if (!trackCoursesCol) {
    trackCoursesCol = new Collection({
      name: 'learning_track_courses',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        new TextField({ name: 'id', primaryKey: true }),
        new TextField({ name: 'track', required: true }),
        new TextField({ name: 'course', required: true }),
        new NumberField({ name: 'order' }),
        new AutodateField({ name: 'created', onCreate: true }),
        new AutodateField({ name: 'updated', onCreate: true, onUpdate: true }),
      ],
      indexes: [
        'CREATE INDEX idx_track_courses_track ON learning_track_courses (track)',
        'CREATE INDEX idx_track_courses_course ON learning_track_courses (course)',
      ],
    })
    app.save(trackCoursesCol)
  }

  // 4. Seed inicial de trilhas ativas se não houver nenhuma com active = true
  try {
    const existing = app.findRecordsByFilter('learning_tracks', 'active = true', 'created', 1, 0)
    if (existing.length === 0) {
      // Buscar cursos existentes para vincular
      const courses = app.findRecordsByFilter(
        'courses',
        'active = true || is_published = true',
        'title',
        6,
        0,
      )

      const track1 = new Record(tracksCol)
      track1.set('title', 'Trilha Especialista Digital & Produtividade')
      track1.set(
        'description',
        'Desenvolva habilidades essenciais em informática, ferramentas de produtividade e aplicações práticas para o mercado de trabalho moderno.',
      )
      track1.set('color', '#6366f1')
      track1.set('icon', 'Laptop')
      track1.set('active', true)
      app.save(track1)

      const track2 = new Record(tracksCol)
      track2.set('title', 'Trilha Comunicação, Marketing & Vendas')
      track2.set(
        'description',
        'Domine estratégias de divulgação, redação persuasiva e atração de clientes para impulsionar sua carreira e projetos.',
      )
      track2.set('color', '#ec4899')
      track2.set('icon', 'TrendingUp')
      track2.set('active', true)
      app.save(track2)

      // Vincular cursos se houver
      if (courses.length > 0) {
        for (let i = 0; i < Math.min(3, courses.length); i++) {
          const tc = new Record(trackCoursesCol)
          tc.set('track', track1.id)
          tc.set('course', courses[i].id)
          tc.set('order', i + 1)
          app.save(tc)
        }

        for (let i = Math.min(2, courses.length - 1); i < courses.length; i++) {
          const tc = new Record(trackCoursesCol)
          tc.set('track', track2.id)
          tc.set('course', courses[i].id)
          tc.set('order', i + 1)
          app.save(tc)
        }
      }
    }
  } catch (seedErr) {
    console.warn('[0272] Erro no seed de trilhas:', seedErr)
  }
})
