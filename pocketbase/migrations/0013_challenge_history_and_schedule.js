migrate(
  (app) => {
    // 1. Garantir que Ronaldo (conta demo) seja admin para conseguir gerenciar e testar o painel admin
    try {
      const ronaldo = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
      ronaldo.set('role', 'admin')
      app.save(ronaldo)
    } catch (_) {}

    // 2. Criar coleção 'quiz_schedules' para o agendamento automático recorrente de desafio semanal
    let schedulesCol
    try {
      schedulesCol = app.findCollectionByNameOrId('quiz_schedules')
    } catch (_) {
      const quizzesCol = app.findCollectionByNameOrId('quizzes')
      schedulesCol = new Collection({
        name: 'quiz_schedules',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
        fields: [
          {
            name: 'quiz',
            type: 'relation',
            required: true,
            collectionId: quizzesCol.id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'active', type: 'bool' },
          { name: 'day_of_week', type: 'number', onlyInt: true, min: 0, max: 6 }, // 1 = Segunda-feira
          { name: 'time_utc', type: 'text', max: 10 }, // Formato "HH:mm", default "11:00" (08:00 BRT)
          { name: 'bonus_xp', type: 'number', onlyInt: true, min: 0, max: 1000 },
          { name: 'duration_days', type: 'number', onlyInt: true, min: 1, max: 30 },
          { name: 'last_published_at', type: 'date' },
          { name: 'last_challenge_ends_at', type: 'date' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_quiz_schedules_active ON quiz_schedules (active)'],
      })
      app.save(schedulesCol)
    }

    // 3. Cadastrar uma configuração inicial de agendamento automático vinculada a um simulado existente
    try {
      const existingSchedule = app.findRecordsByFilter(
        'quiz_schedules',
        "id != ''",
        'created',
        1,
        0,
      )
      if (existingSchedule.length === 0) {
        const quizzes = app.findRecordsByFilter('quizzes', 'published = true', 'created', 5, 0)
        if (quizzes.length > 0) {
          const defaultQuiz = quizzes[0]
          const schedRecord = new Record(schedulesCol)
          schedRecord.set('quiz', defaultQuiz.id)
          schedRecord.set('active', true)
          schedRecord.set('day_of_week', 1) // Segunda-feira
          schedRecord.set('time_utc', '11:00') // 08:00 BRT (UTC-3)
          schedRecord.set('bonus_xp', 50)
          schedRecord.set('duration_days', 7)
          app.save(schedRecord)
        }
      }
    } catch (schedErr) {
      console.log('Aviso ao criar agendamento padrão:', schedErr)
    }

    // 4. Criar um Desafio Semanal Passado demonstrativo para compor o histórico inicial
    try {
      let pastQuiz
      try {
        pastQuiz = app.findFirstRecordByData(
          'quizzes',
          'title',
          'Desafio Semanal: Maratona Gramatical & Interpretação Avançada',
        )
      } catch (_) {
        const quizzesCol = app.findCollectionByNameOrId('quizzes')
        pastQuiz = new Record(quizzesCol)
        pastQuiz.set('title', 'Desafio Semanal: Maratona Gramatical & Interpretação Avançada')
        pastQuiz.set(
          'description',
          'Primeira edição do Desafio Semanal da Comunidade MudarCurso. Foco em questões desafiadoras de sintaxe e coesão.',
        )
        pastQuiz.set('track', 'Português')
        pastQuiz.set('difficulty', 'Avançado')
        pastQuiz.set('duration_minutes', 25)
        pastQuiz.set('xp_per_question', 15)
        pastQuiz.set('bonus_perfect_xp', 50)
        pastQuiz.set('published', true)
        pastQuiz.set('is_weekly_challenge', true)
        // Janela no passado: de 14 dias atrás até 7 dias atrás
        const start = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
        const end = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
        pastQuiz.set('challenge_starts_at', start)
        pastQuiz.set('challenge_ends_at', end)
        pastQuiz.set('challenge_bonus_xp', 60)
        app.save(pastQuiz)

        // Criar questões para o quiz passado
        const questionsCol = app.findCollectionByNameOrId('quiz_questions')
        const qData = [
          {
            statement:
              'Na frase "Trata-se de um plano de estudos inovador", a partícula "se" funciona como:',
            options: [
              { id: 'a', text: 'Índice de indeterminação do sujeito' },
              { id: 'b', text: 'Pronome apassivador' },
              { id: 'c', text: 'Parte integrante do verbo' },
              { id: 'd', text: 'Conjunção subordinativa condicional' },
            ],
            correct_option: 'a',
            explanation:
              'Com verbo transitivo indireto ("tratar de"), o "se" funciona como índice de indeterminação do sujeito (sujeito indeterminado).',
            order: 1,
          },
          {
            statement: 'Assinale a oração subordinada adjetiva restritiva:',
            options: [
              { id: 'a', text: 'Os alunos, que estudaram com constância, foram aprovados.' },
              { id: 'b', text: 'Os alunos que estudaram com constância foram aprovados.' },
              { id: 'c', text: 'Os alunos estudaram com dedicação, portanto venceram.' },
              { id: 'd', text: 'Embora houvesse cansaço, os alunos estudaram.' },
            ],
            correct_option: 'b',
            explanation:
              'A oração adjetiva restritiva delimita o sentido do termo antecedente e não é separada por vírgulas.',
            order: 2,
          },
          {
            statement: 'Em qual das sentenças a concordância nominal está inteiramente correta?',
            options: [
              { id: 'a', text: 'É necessário a dedicação de todos no Planner 360.' },
              { id: 'b', text: 'É necessária a dedicação de todos no Planner 360.' },
              { id: 'c', text: 'Ela mesma disse: "estou meia cansada hoje".' },
              { id: 'd', text: 'Seguem anexo as tabelas de horários semanais.' },
            ],
            correct_option: 'b',
            explanation:
              'Havendo artigo definido determinando o sujeito ("a dedicação"), a expressão concorda no feminino: "É necessária a dedicação".',
            order: 3,
          },
        ]

        for (const item of qData) {
          const qRec = new Record(questionsCol)
          qRec.set('quiz', pastQuiz.id)
          qRec.set('statement', item.statement)
          qRec.set('options', item.options)
          qRec.set('correct_option', item.correct_option)
          qRec.set('explanation', item.explanation)
          qRec.set('order', item.order)
          app.save(qRec)
        }

        // Criar tentativas desse desafio passado para ter vencedores no 1º, 2º e 3º lugares
        const attemptsCol = app.findCollectionByNameOrId('quiz_attempts')
        const ana = app.findAuthRecordByEmail('users', 'ana.seed@mudarcurso.com.br')
        const carlos = app.findAuthRecordByEmail('users', 'carlos.seed@mudarcurso.com.br')
        const italo = app.findAuthRecordByEmail('users', 'italo.seed@mudarcurso.com.br')

        const createPastAttempt = (u, score, pct, xp, dateOffsetDays) => {
          const att = new Record(attemptsCol)
          att.set('user', u.id)
          att.set('quiz', pastQuiz.id)
          att.set('score', score)
          att.set('total_questions', 3)
          att.set('percentage', pct)
          att.set('xp_earned', xp)
          att.set('is_first_attempt', true)
          att.set('answers', { q1: 'a', q2: 'b', q3: 'b' })
          app.save(att)

          // Ajustar created date da tentativa para dentro da janela do desafio passado
          const attDate = new Date(Date.now() - dateOffsetDays * 24 * 60 * 60 * 1000).toISOString()
          app
            .db()
            .newQuery('UPDATE quiz_attempts SET created = {:d}, updated = {:d} WHERE id = {:id}')
            .bind({ d: attDate, id: att.id })
            .execute()
        }

        if (ana) createPastAttempt(ana, 3, 100, 105, 10) // 1º lugar: 3 acertos (100%)
        if (carlos) createPastAttempt(carlos, 2, 67, 70, 9) // 2º lugar: 2 acertos (67%)
        if (italo) createPastAttempt(italo, 1, 33, 35, 8) // 3º lugar: 1 acerto (33%)
      }
    } catch (pastErr) {
      console.log('Aviso ao criar desafio semanal passado demonstrativo:', pastErr)
    }

    // 5. Semear também algumas tentativas nos simulados normais para a métrica de "Média da Comunidade"
    try {
      const attemptsCol = app.findCollectionByNameOrId('quiz_attempts')
      const quizzes = app.findRecordsByFilter(
        'quizzes',
        'published = true && is_weekly_challenge != true',
        'created',
        3,
        0,
      )
      const testUsers = [
        app.findAuthRecordByEmail('users', 'carlos.seed@mudarcurso.com.br'),
        app.findAuthRecordByEmail('users', 'italo.seed@mudarcurso.com.br'),
        app.findAuthRecordByEmail('users', 'luciane.seed@mudarcurso.com.br'),
      ].filter(Boolean)

      for (const q of quizzes) {
        const existingAtts = app.findRecordsByFilter(
          'quiz_attempts',
          `quiz = "${q.id}"`,
          'created',
          1,
          0,
        )
        if (existingAtts.length === 0) {
          const samplePercentages = [60, 80, 100]
          testUsers.forEach((u, i) => {
            const pct = samplePercentages[i % samplePercentages.length]
            const att = new Record(attemptsCol)
            att.set('user', u.id)
            att.set('quiz', q.id)
            att.set('score', Math.round((pct / 100) * 5))
            att.set('total_questions', 5)
            att.set('percentage', pct)
            att.set('xp_earned', 30 + i * 10)
            att.set('is_first_attempt', true)
            app.save(att)
          })
        }
      }
    } catch (seedAttErr) {
      console.log('Aviso ao semear tentativas para média comunitária:', seedAttErr)
    }
  },
  (app) => {
    try {
      const schedulesCol = app.findCollectionByNameOrId('quiz_schedules')
      app.delete(schedulesCol)
    } catch (_) {}
  },
)
