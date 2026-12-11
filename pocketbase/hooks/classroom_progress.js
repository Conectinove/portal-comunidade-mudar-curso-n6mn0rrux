routerAdd(
  'POST',
  '/backend/v1/classroom/progress',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')
    if (!body.lesson_id) return e.badRequestError('ID da aula é obrigatório')
    const targetStatus = body.status
    if (
      targetStatus !== 'nao_iniciada' &&
      targetStatus !== 'em_andamento' &&
      targetStatus !== 'concluida'
    ) {
      return e.badRequestError('Status inválido')
    }

    let result = null
    $app.runInTransaction((txApp) => {
      const lesson = txApp.findRecordById('classroom_lessons', body.lesson_id)
      const lessonProgressCol = txApp.findCollectionByNameOrId('lesson_progress')
      const progressRecords = txApp.findRecordsByFilter(
        'lesson_progress',
        'user = "' + userId + '" && lesson = "' + lesson.id + '"',
        'created',
        1,
        0,
      )

      let progressRecord = null
      let wasCompleted = false
      if (progressRecords.length > 0) {
        progressRecord = progressRecords[0]
        wasCompleted = progressRecord.getString('status') === 'concluida'
      } else {
        progressRecord = new Record(lessonProgressCol)
        progressRecord.set('user', userId)
        progressRecord.set('lesson', lesson.id)
      }

      const isNowCompleted = targetStatus === 'concluida'
      progressRecord.set('status', targetStatus)
      if (isNowCompleted && !wasCompleted) {
        progressRecord.set('completed_at', new Date().toISOString())
      }
      txApp.save(progressRecord)

      let xpAdded = 0
      if (isNowCompleted && !wasCompleted) {
        xpAdded = 20
        const user = txApp.findRecordById('users', userId)
        const oldTotal = user.getInt('xp_total')

        // Gravar histórico de XP
        try {
          const xpHistoryCol = txApp.findCollectionByNameOrId('xp_history')
          const xpHistoryRec = new Record(xpHistoryCol)
          xpHistoryRec.set('user', userId)
          xpHistoryRec.set('amount', xpAdded)
          xpHistoryRec.set('type', 'lesson_complete')
          xpHistoryRec.set('description', 'Conclusão de aula: ' + lesson.getString('title'))
          xpHistoryRec.set('reference_id', lesson.id)
          xpHistoryRec.set('balance_before', oldTotal)
          xpHistoryRec.set('balance_after', oldTotal + xpAdded)
          txApp.save(xpHistoryRec)
        } catch (xpHistErr) {
          console.warn('[classroom_progress] Aviso ao gravar xp_history:', xpHistErr)
        }

        user.set('xp_month', user.getInt('xp_month') + xpAdded)
        user.set('xp_total', oldTotal + xpAdded)

        // cálculo de nível simples: a cada 350 XP sobe um nível
        const nextLevel = Math.max(1, Math.floor(user.getInt('xp_total') / 350) + 1)
        if (nextLevel > user.getInt('level')) {
          user.set('level', nextLevel)
        }
        txApp.save(user)

        // Notificação in-app
        const notification = new Record(txApp.findCollectionByNameOrId('notifications'))
        notification.set('user', userId)
        notification.set('title', 'Parabéns! Aula concluída +20 XP 🎉')
        notification.set(
          'body',
          'Você concluiu "' +
            lesson.getString('title') +
            '" na Sala de Aula e acumulou mais 20 XP para seu nível e ranking!',
        )
        notification.set('read', false)
        txApp.save(notification)
      }

      // 8. Checagem de Conclusão de 100% do Curso para Emissão Automática de Certificado
      let certificateIssued = null
      if (isNowCompleted && !wasCompleted) {
        try {
          const courseId = lesson.getString('course_id')
          if (courseId) {
            // Buscar todas as aulas publicadas deste curso
            const courseLessons = txApp.findRecordsByFilter(
              'classroom_lessons',
              'published = true && course_id = "' + courseId + '"',
              'order',
              0,
              0,
            )

            if (courseLessons.length > 0) {
              const allLessonIds = courseLessons.map((l) => l.id)
              // Contar quantas aulas estão concluídas para o aluno
              let completedLessonsCount = 0
              for (let i = 0; i < allLessonIds.length; i++) {
                const prog = txApp.findRecordsByFilter(
                  'lesson_progress',
                  'user = "' +
                    userId +
                    '" && lesson = "' +
                    allLessonIds[i] +
                    '" && status = "concluida"',
                  'created',
                  1,
                  0,
                )
                if (prog.length > 0) {
                  completedLessonsCount++
                }
              }

              // Se 100% das aulas foram concluídas
              if (completedLessonsCount >= courseLessons.length) {
                // Respeita o modo de envio configurado no curso ('auto' padrão | 'manual').
                // Em 'manual' NADA é emitido aqui — o admin emite via /backend/v1/certificates/send.
                let deliveryMode = 'auto'
                try {
                  const courseForMode = txApp.findRecordById('courses', courseId)
                  deliveryMode = courseForMode.getString('certificate_delivery') || 'auto'
                } catch (_) {}

                // Verificar se já tem certificado emitido
                const existingCert = txApp.findRecordsByFilter(
                  'certificates',
                  'user = "' +
                    userId +
                    '" && (course_id = "' +
                    courseId +
                    '" || code ~ "' +
                    courseId +
                    '")',
                  'created',
                  1,
                  0,
                )

                if (existingCert.length === 0 && deliveryMode !== 'manual') {
                  // Obter dados do curso e usuário
                  let courseTitle = 'Curso Oficial'
                  let courseWorkload = 20
                  try {
                    const courseRec = txApp.findRecordById('courses', courseId)
                    courseTitle = courseRec.getString('title') || courseTitle
                  } catch (_) {
                    courseTitle = lesson.getString('track') || 'Curso Oficial'
                  }

                  const userRec = txApp.findRecordById('users', userId)
                  const studentName = userRec.getString('name') || 'Estudante'

                  // Gerar código único e amigável: MUDAR-XXXX-XXXX
                  const rand1 = $security.randomString(4).toUpperCase()
                  const rand2 = $security.randomString(4).toUpperCase()
                  const certCode = 'MUDAR-' + rand1 + '-' + rand2

                  const certCol = txApp.findCollectionByNameOrId('certificates')
                  const newCert = new Record(certCol)
                  newCert.set('user', userId)
                  newCert.set('track', lesson.getString('track') || 'Informática')
                  newCert.set('user_name', studentName)
                  newCert.set('student_name', studentName)
                  newCert.set('course_title', courseTitle)
                  newCert.set('course_id', courseId)
                  newCert.set('duration_hours', courseWorkload)
                  newCert.set('lessons_count', courseLessons.length)
                  newCert.set('issued_at', new Date().toISOString())
                  newCert.set('code', certCode)
                  newCert.set('grade_percent', 100)
                  txApp.save(newCert)

                  // Notificação do sininho
                  const certNotif = new Record(txApp.findCollectionByNameOrId('notifications'))
                  certNotif.set('user', userId)
                  certNotif.set('title', '🏆 Certificado desbloqueado!')
                  certNotif.set(
                    'body',
                    'Parabéns! Você concluiu 100% do curso "' +
                      courseTitle +
                      '". Seu certificado oficial (' +
                      certCode +
                      ') foi emitido e está disponível em Meus Certificados!',
                  )
                  certNotif.set('read', false)
                  txApp.save(certNotif)

                  certificateIssued = {
                    id: newCert.id,
                    code: certCode,
                    course_title: courseTitle,
                    student_name: studentName,
                  }
                }
              }
            }
          }
        } catch (certErr) {
          console.warn('[classroom_progress] Erro ao verificar ou emitir certificado:', certErr)
        }
      }

      result = {
        progress_id: progressRecord.id,
        lesson_id: lesson.id,
        status: targetStatus,
        xp_added: xpAdded,
        completed: isNowCompleted,
        certificate_issued: certificateIssued,
      }
    })

    return e.json(200, result)
  },
  $apis.requireAuth(),
)
