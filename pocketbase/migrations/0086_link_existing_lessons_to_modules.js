migrate(
  (app) => {
    // Busca todos os módulos do curso de Informática ordenados
    const modules = app.findRecordsByFilter(
      'course_modules',
      'course = "rquat03qlyrt9pz"',
      'order',
      50,
      0,
    )
    if (!modules || modules.length === 0) return

    // Busca as aulas da trilha Informática ordenadas
    const lessons = app.findRecordsByFilter(
      'classroom_lessons',
      'track = "Informática"',
      'order',
      100,
      0,
    )
    if (!lessons || lessons.length === 0) return

    // Mapeia cada módulo para suas aulas
    // Módulos 1 a 10 têm 2 aulas cada (1..2, 3..4, ...)
    // Módulo 11 tem 4 aulas (21..24)
    // Módulos adicionais (12, 13...) têm aulas subsequentes se existirem
    for (const mod of modules) {
      const modOrder = mod.getInt('order')
      let matchedLessons = []

      if (modOrder <= 10) {
        const o1 = (modOrder - 1) * 2 + 1
        const o2 = o1 + 1
        matchedLessons = lessons.filter((l) => l.getInt('order') === o1 || l.getInt('order') === o2)
      } else if (modOrder === 11) {
        matchedLessons = lessons.filter((l) => {
          const o = l.getInt('order')
          return o >= 21 && o <= 24
        })
      } else {
        const o1 = 25 + (modOrder - 12) * 2
        const o2 = o1 + 1
        matchedLessons = lessons.filter((l) => l.getInt('order') === o1 || l.getInt('order') === o2)
      }

      for (const l of matchedLessons) {
        l.set('module_id', mod.id)
        app.save(l)
      }
    }

    // Para módulos que não possuam aula (ex: M12 e M13), cria aula padrão se não houver
    const colLessons = app.findCollectionByNameOrId('classroom_lessons')
    for (const mod of modules) {
      const modId = mod.id
      const existing = app.findRecordsByFilter(
        'classroom_lessons',
        `module_id = "${modId}"`,
        '-order',
        1,
        0,
      )
      if (!existing || existing.length === 0) {
        const allLessons = app.findRecordsByFilter(
          'classroom_lessons',
          'track = "Informática"',
          '-order',
          1,
          0,
        )
        const nextOrder =
          allLessons && allLessons.length > 0 ? allLessons[0].getInt('order') + 1 : 25

        const title =
          mod
            .getString('title')
            .replace(/^M\d+:\s*/, '')
            .trim() || 'Aula Prática'
        const desc = mod.getString('description') || 'Conteúdo do módulo estruturado.'

        const rec = new Record(colLessons)
        rec.set('title', title)
        rec.set('description', desc)
        rec.set('duration_minutes', 15)
        rec.set('track', 'Informática')
        rec.set('course_id', 'rquat03qlyrt9pz')
        rec.set('module_id', modId)
        rec.set('order', nextOrder)
        rec.set('published', true)
        rec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
        rec.set('video_url', '')
        app.save(rec)
      }
    }
  },
  (app) => {
    // down: limpa module_id das aulas
    const lessons = app.findRecordsByFilter(
      'classroom_lessons',
      'track = "Informática"',
      'order',
      100,
      0,
    )
    for (const l of lessons) {
      l.set('module_id', '')
      app.save(l)
    }
  },
)
