// pocketbase/migrations/0202_create_serpro_turma_2.js
migrate(
  (app) => {
    // 1. Localiza a turma de origem "SERPRÓ — Turma 1"
    let turma1 = null
    try {
      turma1 = app.findFirstRecordByData('course_classes', 'name', 'SERPRÓ — Turma 1')
    } catch (_) {
      try {
        turma1 = app.findRecordById('course_classes', '1ymu9sb3cdvqqzq')
      } catch (_) {}
    }

    if (!turma1) {
      console.log('Turma 1 do SERPRÓ não encontrada; cancelando duplicação para Turma 2')
      return
    }

    // 2. Verifica se a "SERPRÓ — Turma 2" já existe
    let turma2 = null
    try {
      turma2 = app.findFirstRecordByData('course_classes', 'name', 'SERPRÓ — Turma 2')
    } catch (_) {}

    const courseClassesCol = app.findCollectionByNameOrId('course_classes')
    const classLessonsCol = app.findCollectionByNameOrId('class_lessons')

    if (!turma2) {
      turma2 = new Record(courseClassesCol)
      turma2.set('name', 'SERPRÓ — Turma 2')
      turma2.set('course', turma1.getString('course'))
      if (turma1.getString('teacher')) {
        turma2.set('teacher', turma1.getString('teacher'))
      }
      turma2.set('schedule_days', turma1.getString('schedule_days') || 'Segunda, Quarta e Sexta')
      turma2.set('schedule_start_time', turma1.getString('schedule_start_time') || '19:30')
      turma2.set('schedule_end_time', turma1.getString('schedule_end_time') || '21:30')
      turma2.set('status', 'planejada')
      turma2.set('is_live', false)
      app.save(turma2)
      console.log('SERPRÓ — Turma 2 criada com sucesso:', turma2.id)
    }

    // 3. Clona todas as aulas da grade (class_lessons) vinculadas à Turma 1
    const lessonsT1 = app.findRecordsByFilter(
      'class_lessons',
      `class = "${turma1.id}"`,
      'order',
      200,
      0,
    )

    console.log(`Encontradas ${lessonsT1.length} aula(s) na Turma 1 para clonagem na Turma 2`)

    for (const l1 of lessonsT1) {
      // Verifica se a aula com a mesma ordem já existe na Turma 2
      const existing = app.findRecordsByFilter(
        'class_lessons',
        `class = "${turma2.id}" && order = ${l1.getInt('order')}`,
        'order',
        1,
        0,
      )

      if (existing.length === 0) {
        const l2 = new Record(classLessonsCol)
        l2.set('class', turma2.id)
        l2.set('title', l1.getString('title'))
        l2.set('order', l1.getInt('order'))
        l2.set('duration_minutes', l1.getInt('duration_minutes') || 90)
        l2.set('summary', l1.getString('summary'))
        l2.set('material_url', l1.getString('material_url'))
        l2.set('recording_url', '')
        l2.set('status', 'agendada')
        l2.set('attendees_count', 0)
        // Não copia presença, sessões de gravação ou início de aula
        app.save(l2)
      }
    }
  },
  (app) => {
    try {
      const turma2 = app.findFirstRecordByData('course_classes', 'name', 'SERPRÓ — Turma 2')
      if (turma2) {
        const lessons = app.findRecordsByFilter(
          'class_lessons',
          `class = "${turma2.id}"`,
          'order',
          200,
          0,
        )
        for (const l of lessons) {
          app.delete(l)
        }
        app.delete(turma2)
      }
    } catch (_) {}
  },
)
