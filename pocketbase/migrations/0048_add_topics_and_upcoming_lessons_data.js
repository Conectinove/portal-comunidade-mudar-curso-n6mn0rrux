migrate(
  (app) => {
    // 1. Adicionar campo 'topics' (json) na coleção users caso não exista
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
    if (!usersCol.fields.getByName('topics')) {
      usersCol.fields.add(
        new JSONField({
          name: 'topics',
          required: false,
          maxSize: 20000,
        }),
      )
      app.save(usersCol)
    }

    // 2. Definir datas nas aulas da Turma 1 do SERPRÓ para alimentar o widget de próximas aulas ao vivo
    // Turma SERPRÓ — Turma 1: 1ymu9sb3cdvqqzq
    try {
      const serproClass = app.findFirstRecordByData('course_classes', 'name', 'SERPRÓ — Turma 1')
      if (serproClass) {
        // Encontrar as aulas
        const lessons = app.findRecordsByFilter(
          'class_lessons',
          'class = "' + serproClass.id + '"',
          'order',
          10,
          0,
        )

        const now = new Date()

        for (const l of lessons) {
          const order = l.getInt('order')
          if (order === 1) {
            // Aula 1 concluída no passado
            if (!l.getString('scheduled_date')) {
              const d1 = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
              d1.setHours(19, 30, 0, 0)
              l.set('scheduled_date', d1.toISOString())
              app.save(l)
            }
          } else if (order === 2) {
            // Aula 2: Hoje / em andamento / daqui a 2 horas (ao vivo hoje à noite)
            const d2 = new Date(now.getTime() + 2 * 60 * 60 * 1000)
            l.set('scheduled_date', d2.toISOString())
            if (l.getString('status') !== 'em_andamento') {
              l.set('status', 'em_andamento')
            }
            app.save(l)
          } else if (order === 3) {
            // Aula 3: Amanhã às 19:30
            const d3 = new Date(now.getTime() + 26 * 60 * 60 * 1000)
            d3.setHours(19, 30, 0, 0)
            l.set('scheduled_date', d3.toISOString())
            l.set('status', 'agendada')
            app.save(l)
          } else if (order === 4) {
            // Aula 4: Em 3 dias às 19:30
            const d4 = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
            d4.setHours(19, 30, 0, 0)
            l.set('scheduled_date', d4.toISOString())
            l.set('status', 'agendada')
            app.save(l)
          }
        }
      }
    } catch (e) {
      console.log('Aviso ao ajustar datas de class_lessons:', e)
    }

    // 3. Garantir dados de progresso e tópicos para Carlos Silva Teste
    try {
      const carlos = app.findAuthRecordByEmail(
        '_pb_users_auth_',
        'carlos.teste.serpro@mudarcurso.com.br',
      )
      if (carlos) {
        // Tópicos iniciais padrão
        if (
          !carlos.get('topics') ||
          (Array.isArray(carlos.get('topics')) && carlos.get('topics').length === 0)
        ) {
          carlos.set('topics', [
            'Português & Interpretação',
            'Informática para Concursos',
            'Metodologia Planner 360',
            'Simulados & Desafios',
            'Carreira Pública',
          ])
        }
        if (!carlos.getString('bio')) {
          carlos.set(
            'bio',
            'Aluno matriculado no preparatório SERPRÓ 2026. Focado em TI, infraestrutura e alta performance.',
          )
        }
        // Atribuir nível e XP condizente com aluno ativo
        if (carlos.getInt('xp_total') === 0) {
          carlos.set('xp_total', 140)
          carlos.set('xp_month', 140)
          carlos.set('level', 2)
          carlos.set('streak', 3)
        }
        app.save(carlos)

        // Criar progresso de aula para a trilha Português e Informática do Carlos para as trilhas não ficarem 0%
        const lessonProgressCol = app.findCollectionByNameOrId('lesson_progress')
        const classroomLessonsCol = app.findCollectionByNameOrId('classroom_lessons')

        // Pegar primeira aula de Português
        try {
          const p1 = app.findFirstRecordByData(
            'classroom_lessons',
            'title',
            'Interpretação de Texto: Identificando a Ideia Central',
          )
          if (p1) {
            let prog = null
            try {
              prog = app.findRecordsByFilter(
                'lesson_progress',
                'user = "' + carlos.id + '" && lesson = "' + p1.id + '"',
                'created',
                1,
                0,
              )
            } catch (_) {}
            if (!prog || prog.length === 0) {
              const r = new Record(lessonProgressCol)
              r.set('user', carlos.id)
              r.set('lesson', p1.id)
              r.set('status', 'concluida')
              r.set('completed_at', new Date().toISOString())
              app.save(r)
            }
          }
        } catch (_) {}

        // Pegar segunda aula de Português como em andamento
        try {
          const p2 = app.findFirstRecordByData(
            'classroom_lessons',
            'title',
            'Crase e Regência Sem Segredos',
          )
          if (p2) {
            let prog2 = null
            try {
              prog2 = app.findRecordsByFilter(
                'lesson_progress',
                'user = "' + carlos.id + '" && lesson = "' + p2.id + '"',
                'created',
                1,
                0,
              )
            } catch (_) {}
            if (!prog2 || prog2.length === 0) {
              const r2 = new Record(lessonProgressCol)
              r2.set('user', carlos.id)
              r2.set('lesson', p2.id)
              r2.set('status', 'em_andamento')
              app.save(r2)
            }
          }
        } catch (_) {}

        // Pegar primeira aula de Informática
        try {
          const info1 = app.findFirstRecordByData(
            'classroom_lessons',
            'title',
            'Segurança da Informação e Golpes Digitais',
          )
          if (info1) {
            let progInfo = null
            try {
              progInfo = app.findRecordsByFilter(
                'lesson_progress',
                'user = "' + carlos.id + '" && lesson = "' + info1.id + '"',
                'created',
                1,
                0,
              )
            } catch (_) {}
            if (!progInfo || progInfo.length === 0) {
              const r3 = new Record(lessonProgressCol)
              r3.set('user', carlos.id)
              r3.set('lesson', info1.id)
              r3.set('status', 'concluida')
              r3.set('completed_at', new Date().toISOString())
              app.save(r3)
            }
          }
        } catch (_) {}

        // Garantir que exista user_settings para Carlos
        const settingsCol = app.findCollectionByNameOrId('user_settings')
        let carlosSettings = null
        try {
          const sList = app.findRecordsByFilter(
            'user_settings',
            'user = "' + carlos.id + '"',
            'created',
            1,
            0,
          )
          if (sList.length > 0) carlosSettings = sList[0]
        } catch (_) {}

        if (!carlosSettings) {
          const sRec = new Record(settingsCol)
          sRec.set('user', carlos.id)
          sRec.set('notify_feed', true)
          sRec.set('notify_events', true)
          sRec.set('notify_weekly_report', true)
          sRec.set('notify_event_broadcast', true)
          sRec.set('notify_event_reminder_24h', true)
          sRec.set('notify_whatsapp', true)
          sRec.set('accent', 'violeta')
          app.save(sRec)
        }
      }
    } catch (e) {
      console.log('Aviso ao semear progresso do Carlos:', e)
    }
  },
  (app) => {
    try {
      const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
      if (usersCol.fields.getByName('topics')) {
        usersCol.fields.removeByName('topics')
        app.save(usersCol)
      }
    } catch (_) {}
  },
)
