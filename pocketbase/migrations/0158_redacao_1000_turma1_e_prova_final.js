migrate(
  (app) => {
    const coursesCol = app.findCollectionByNameOrId('courses')
    const modulesCol = app.findCollectionByNameOrId('course_modules')
    const classroomLessonsCol = app.findCollectionByNameOrId('classroom_lessons')
    const courseClassesCol = app.findCollectionByNameOrId('course_classes')
    const classLessonsCol = app.findCollectionByNameOrId('class_lessons')

    if (!coursesCol || !modulesCol || !classroomLessonsCol || !courseClassesCol) {
      console.log('Migração 0158: Coleções essenciais não encontradas.')
      return
    }

    const courseId = '6n4wg8xsbbsgb4j'
    let course = null
    try {
      course = app.findRecordById('courses', courseId)
    } catch (_) {
      try {
        course = app.findFirstRecordByData('courses', 'slug', 'redacao-1000')
      } catch (_) {}
    }

    if (!course) {
      console.log('Migração 0158: Curso Redação 1000 não localizado.')
      return
    }

    const effectiveCourseId = course.id

    // -----------------------------------------------------------------
    // 1) TURMA: "Redação 1000 — Turma 1" em course_classes
    //    - terças e quintas, 19:00 às 20:30
    //    - status: ativa
    //    - teacher: vazio (definido pelo admin)
    //    - sem alterar turmas existentes (SERPRÓ — Turma 1 etc.)
    // -----------------------------------------------------------------
    let turma1Rec = null
    try {
      const existingTurma = app.findRecordsByFilter(
        'course_classes',
        'course = {:cid} && name = {:name}',
        '-created',
        1,
        0,
        { cid: effectiveCourseId, name: 'Redação 1000 — Turma 1' },
      )
      if (existingTurma && existingTurma.length > 0) {
        turma1Rec = existingTurma[0]
      }
    } catch (_) {}

    if (!turma1Rec) {
      turma1Rec = new Record(courseClassesCol)
      turma1Rec.set('course', effectiveCourseId)
      turma1Rec.set('name', 'Redação 1000 — Turma 1')
      turma1Rec.set('schedule_days', 'Terças e Quintas')
      turma1Rec.set('schedule_start_time', '19:00')
      turma1Rec.set('schedule_end_time', '20:30')
      turma1Rec.set('status', 'ativa')
      turma1Rec.set('is_live', false)
      app.save(turma1Rec)
      console.log('Migração 0158: Turma 1 criada com ID:', turma1Rec.id)
    } else {
      turma1Rec.set('schedule_days', 'Terças e Quintas')
      turma1Rec.set('schedule_start_time', '19:00')
      turma1Rec.set('schedule_end_time', '20:30')
      turma1Rec.set('status', 'ativa')
      app.save(turma1Rec)
      console.log('Migração 0158: Turma 1 atualizada com ID:', turma1Rec.id)
    }

    // -----------------------------------------------------------------
    // 2) MÓDULO DE PROVA FINAL em course_modules
    //    - title: "Prova Final: Sua Redação Nota 1000"
    //    - icon: "🎓"
    //    - order: seguinte ao Módulo 5 (order 6)
    //    - status: "publicado"
    //    - unlock_all_lessons: true
    //    - highlight_color: "#f59e0b"
    //    - badge_label: "Avaliação Final · Prova"
    //    - técnica / mercado / portfólio Método Conectinove coerentes
    // -----------------------------------------------------------------
    let finalModuleRec = null
    const finalModuleSlug = 'm6-prova-final-redacao-nota-1000'
    const finalModuleTitle = 'Prova Final: Sua Redação Nota 1000'

    try {
      const existingModules = app.findRecordsByFilter(
        'course_modules',
        'course = {:cid} && (slug = {:slug} || title = {:title})',
        '-created',
        1,
        0,
        { cid: effectiveCourseId, slug: finalModuleSlug, title: finalModuleTitle },
      )
      if (existingModules && existingModules.length > 0) {
        finalModuleRec = existingModules[0]
      }
    } catch (_) {}

    // Descobrir maior order atual caso haja outros módulos
    let nextOrder = 6
    try {
      const allMods = app.findRecordsByFilter(
        'course_modules',
        'course = {:cid}',
        '-order',
        10,
        0,
        { cid: effectiveCourseId },
      )
      if (allMods && allMods.length > 0) {
        const highestOrder = Number(allMods[0].get('order')) || 5
        if (highestOrder >= 5) {
          nextOrder =
            highestOrder >= 6 && finalModuleRec
              ? Number(finalModuleRec.get('order'))
              : Math.max(6, highestOrder + 1)
        }
      }
    } catch (_) {}

    if (!finalModuleRec) {
      finalModuleRec = new Record(modulesCol)
      finalModuleRec.set('course', effectiveCourseId)
      finalModuleRec.set('title', finalModuleTitle)
      finalModuleRec.set('slug', finalModuleSlug)
      finalModuleRec.set(
        'description',
        'A avaliação final do curso: você escreve sua redação completa, cronometrada, e recebe correção comentada nota a nota.',
      )
      finalModuleRec.set('order', nextOrder)
      finalModuleRec.set('icon', '🎓')
      finalModuleRec.set('badge_label', 'Avaliação Final · Prova')
      finalModuleRec.set(
        'tecnica_text',
        'Produção textual cronometrada em 60 minutos sem consulta, simulação real de banca avaliadora.',
      )
      finalModuleRec.set(
        'mercado_text',
        'Certificação de prontidão para exames oficiais, vestibulares de alta concorrência e concursos públicos.',
      )
      finalModuleRec.set(
        'portfolio_text',
        'Redação definitiva nota 1000 submetida, avaliada com espelho oficial e integrada ao portfólio profissional.',
      )
      finalModuleRec.set('unlock_all_lessons', true)
      finalModuleRec.set('status', 'publicado')
      finalModuleRec.set('highlight_color', '#f59e0b')
      app.save(finalModuleRec)
      console.log('Migração 0158: Módulo de Prova Final criado com ID:', finalModuleRec.id)
    } else {
      finalModuleRec.set('title', finalModuleTitle)
      finalModuleRec.set('slug', finalModuleSlug)
      finalModuleRec.set(
        'description',
        'A avaliação final do curso: você escreve sua redação completa, cronometrada, e recebe correção comentada nota a nota.',
      )
      finalModuleRec.set('icon', '🎓')
      finalModuleRec.set('badge_label', 'Avaliação Final · Prova')
      finalModuleRec.set(
        'tecnica_text',
        'Produção textual cronometrada em 60 minutos sem consulta, simulação real de banca avaliadora.',
      )
      finalModuleRec.set(
        'mercado_text',
        'Certificação de prontidão para exames oficiais, vestibulares de alta concorrência e concursos públicos.',
      )
      finalModuleRec.set(
        'portfolio_text',
        'Redação definitiva nota 1000 submetida, avaliada com espelho oficial e integrada ao portfólio profissional.',
      )
      finalModuleRec.set('unlock_all_lessons', true)
      finalModuleRec.set('status', 'publicado')
      finalModuleRec.set('highlight_color', '#f59e0b')
      app.save(finalModuleRec)
      console.log('Migração 0158: Módulo de Prova Final atualizado com ID:', finalModuleRec.id)
    }

    // -----------------------------------------------------------------
    // 3) AULA DE PROVA FINAL em classroom_lessons
    //    - title: "Prova Final — Redação Cronometrada"
    //    - order: 1 (dentro do módulo de prova final)
    //    - duration_minutes: 60
    //    - published: true
    //    - tipo prova/quiz: quiz_config populado habilitado
    //    - descrição: "Escreva sua redação completa em até 60 minutos, sem consultar material. Ao enviar, ela entra na fila de correção comentada."
    //    - espelhar em class_lessons para turmas ativas do curso
    // -----------------------------------------------------------------
    const lessonTitle = 'Prova Final — Redação Cronometrada'
    const lessonDesc =
      'Escreva sua redação completa em até 60 minutos, sem consultar material. Ao enviar, ela entra na fila de correção comentada.'

    let lessonRec = null
    try {
      const existingLessons = app.findRecordsByFilter(
        'classroom_lessons',
        'course_id = {:cid} && title = {:title}',
        '-created',
        1,
        0,
        { cid: effectiveCourseId, title: lessonTitle },
      )
      if (existingLessons && existingLessons.length > 0) {
        lessonRec = existingLessons[0]
      }
    } catch (_) {}

    // Determinar próxima posição global no curso
    let nextPosicao = 21
    try {
      const maxPosLessons = app.findRecordsByFilter(
        'classroom_lessons',
        'course_id = {:cid}',
        '-posicao',
        1,
        0,
        { cid: effectiveCourseId },
      )
      if (maxPosLessons && maxPosLessons.length > 0) {
        const curMax = Number(maxPosLessons[0].get('posicao')) || 20
        nextPosicao = lessonRec ? Number(lessonRec.get('posicao')) || 21 : curMax + 1
      }
    } catch (_) {}

    const quizConfigData = {
      enabled: true,
      passing_score_percent: 70,
      tipo: 'prova',
      is_exam: true,
      time_limit_minutes: 60,
      instructions:
        'Escreva sua redação completa em até 60 minutos, sem consultar material. Ao enviar, ela entra na fila de correção comentada.',
      questions: [
        {
          id: 'q-redacao-final-01',
          statement:
            'Tema Oficial da Avaliação Final: "Os desafios da garantia de direitos e dignidade humana na era digital contemporânea". Produza um texto dissertativo-argumentativo em norma padrão, entre 20 e 30 linhas, com proposta de intervenção completa.',
          options: [
            {
              id: 'opt-envio-1',
              text: 'Redação redigida no editor e enviada para banca examinadora',
            },
            { id: 'opt-envio-2', text: 'Texto rascunhado para revisão complementar' },
          ],
          correct_option: 'opt-envio-1',
          explanation:
            'A prova final avalia as 5 competências essenciais: norma padrão, compreensão temática, organização argumentativa, mecanismos de coesão e proposta de intervenção.',
          points: 100,
        },
      ],
    }

    const lessonContent = `<h2>Prova Final — Redação Cronometrada</h2>
<p><strong>Prova Final: Sua Redação Nota 1000 (Avaliação Final · Prova)</strong></p>
<p><strong>Instruções da Prova Final:</strong></p>
<ul>
  <li><strong>Tempo limite:</strong> 60 minutos cronometrados.</li>
  <li><strong>Extensão recomendada:</strong> 4 parágrafos canônicos (Introdução, 2 Desenvolvimentos e Conclusão com Proposta de Intervenção completa).</li>
  <li><strong>Norma:</strong> Padrão culto da língua portuguesa, sem consulta a materiais externos durante a execução.</li>
  <li><strong>Correção:</strong> Ao submeter sua redação, ela será direcionada para a fila de correção comentada nota a nota segundo as 5 competências oficiais.</li>
</ul>
<p>Escreva sua redação completa em até 60 minutos, sem consultar material. Ao enviar, ela entra na fila de correção comentada.</p>`

    if (!lessonRec) {
      lessonRec = new Record(classroomLessonsCol)
      lessonRec.set('course_id', effectiveCourseId)
      lessonRec.set('module_id', finalModuleRec.id)
      lessonRec.set('title', lessonTitle)
      lessonRec.set('description', lessonDesc)
      lessonRec.set('order', 1)
      lessonRec.set('posicao', nextPosicao)
      lessonRec.set('id_da_aula', 'R1000-' + nextPosicao)
      lessonRec.set('duration_minutes', 60)
      lessonRec.set('track', 'Redação')
      lessonRec.set('published', true)
      lessonRec.set('material_url', 'https://www.mudarcurso.com.br/planner-360.html?v=0')
      lessonRec.set('tags', ['Redação 1000', 'Redação', 'Prova Final', 'Avaliação', 'Simulado'])
      lessonRec.set('quiz_config', quizConfigData)
      lessonRec.set('content', lessonContent)
      app.save(lessonRec)
      console.log(
        'Migração 0158: Aula de Prova Final criada em classroom_lessons com ID:',
        lessonRec.id,
      )
    } else {
      lessonRec.set('course_id', effectiveCourseId)
      lessonRec.set('module_id', finalModuleRec.id)
      lessonRec.set('title', lessonTitle)
      lessonRec.set('description', lessonDesc)
      lessonRec.set('order', 1)
      lessonRec.set('posicao', nextPosicao)
      lessonRec.set('duration_minutes', 60)
      lessonRec.set('track', 'Redação')
      lessonRec.set('published', true)
      lessonRec.set('quiz_config', quizConfigData)
      lessonRec.set('content', lessonContent)
      app.save(lessonRec)
      console.log(
        'Migração 0158: Aula de Prova Final atualizada em classroom_lessons com ID:',
        lessonRec.id,
      )
    }

    // -----------------------------------------------------------------
    // 4) Espelhar em class_lessons para turmas do curso (Turma 1 e Turma Oficial se existirem)
    // -----------------------------------------------------------------
    if (classLessonsCol) {
      const classesToSync = []
      if (turma1Rec) classesToSync.push(turma1Rec)

      try {
        const oficialClasses = app.findRecordsByFilter(
          'course_classes',
          'course = {:cid} && name = {:name}',
          '-created',
          1,
          0,
          { cid: effectiveCourseId, name: 'Redação 1000 — Turma Oficial' },
        )
        if (oficialClasses && oficialClasses.length > 0) {
          classesToSync.push(oficialClasses[0])
        }
      } catch (_) {}

      for (const targetClass of classesToSync) {
        let classLessonRec = null
        try {
          const foundClassLessons = app.findRecordsByFilter(
            'class_lessons',
            'class = {:cls} && title = {:title}',
            '-created',
            1,
            0,
            { cls: targetClass.id, title: lessonTitle },
          )
          if (foundClassLessons && foundClassLessons.length > 0) {
            classLessonRec = foundClassLessons[0]
          }
        } catch (_) {}

        if (!classLessonRec) {
          try {
            classLessonRec = new Record(classLessonsCol)
            classLessonRec.set('class', targetClass.id)
            classLessonRec.set('title', lessonTitle)
            classLessonRec.set('order', nextPosicao)
            classLessonRec.set('duration_minutes', 60)
            classLessonRec.set('summary', lessonDesc)
            classLessonRec.set('status', 'agendada')
            app.save(classLessonRec)
            console.log(
              `Migração 0158: Aula espelhada em class_lessons para a turma ${targetClass.get('name')} com ID: ${classLessonRec.id}`,
            )
          } catch (err) {
            console.log('Migração 0158: Aviso ao espelhar class_lessons:', err)
          }
        } else {
          classLessonRec.set('summary', lessonDesc)
          classLessonRec.set('duration_minutes', 60)
          classLessonRec.set('order', nextPosicao)
          app.save(classLessonRec)
        }
      }
    }

    console.log('Migração 0158 concluída com sucesso.')
  },
  (app) => {
    try {
      const courseId = '6n4wg8xsbbsgb4j'

      // Excluir aula de Prova Final de classroom_lessons
      const lessons = app.findRecordsByFilter(
        'classroom_lessons',
        'course_id = {:cid} && title = {:title}',
        '-created',
        5,
        0,
        { cid: courseId, title: 'Prova Final — Redação Cronometrada' },
      )
      for (const l of lessons) {
        try {
          app.delete(l)
        } catch (_) {}
      }

      // Excluir módulo de Prova Final de course_modules
      const modules = app.findRecordsByFilter(
        'course_modules',
        'course = {:cid} && title = {:title}',
        '-created',
        5,
        0,
        { cid: courseId, title: 'Prova Final: Sua Redação Nota 1000' },
      )
      for (const m of modules) {
        try {
          app.delete(m)
        } catch (_) {}
      }

      // Excluir Turma 1 de course_classes
      const turmas = app.findRecordsByFilter(
        'course_classes',
        'course = {:cid} && name = {:name}',
        '-created',
        5,
        0,
        { cid: courseId, name: 'Redação 1000 — Turma 1' },
      )
      for (const t of turmas) {
        // Excluir aulas vinculadas em class_lessons antes de excluir a turma
        try {
          const clsLessons = app.findRecordsByFilter(
            'class_lessons',
            'class = {:cls}',
            '-created',
            50,
            0,
            { cls: t.id },
          )
          for (const cl of clsLessons) {
            try {
              app.delete(cl)
            } catch (_) {}
          }
          app.delete(t)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
