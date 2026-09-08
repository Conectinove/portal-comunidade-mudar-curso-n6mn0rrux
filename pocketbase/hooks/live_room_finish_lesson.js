routerAdd(
  'POST',
  '/backend/v1/live-room/finish-lesson',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const user = $app.findRecordById('users', authId)
    const isAdmin = user.getString('role') === 'admin'
    // Permissão: professor da turma ou admin

    const body = e.requestInfo().body || {}
    const classId = body.class_id
    const lessonId = body.lesson_id

    if (!classId || !lessonId) {
      return e.badRequestError('class_id e lesson_id são obrigatórios')
    }

    const courseClass = $app.findRecordById('course_classes', classId)
    const teacherId = courseClass.getString('teacher')
    if (!isAdmin && teacherId !== authId) {
      return e.forbiddenError('Apenas o professor da turma ou admin pode encerrar a aula')
    }

    const lesson = $app.findRecordById('class_lessons', lessonId)

    // Alunos ativos na sala no momento
    const activeMembers = $app.findRecordsByFilter(
      'live_room_events',
      'class = "' + classId + '" && active = true',
      'updated',
      200,
      0,
    )

    const attendeesCount = activeMembers.length

    // 1. Atualizar aula para 'concluida'
    lesson.set('status', 'concluida')
    lesson.set('ended_at', new Date().toISOString())
    lesson.set('attendees_count', attendeesCount)
    $app.save(lesson)

    // 2. Atualizar turma
    courseClass.set('is_live', false)
    courseClass.set('current_lesson_id', '')
    $app.save(courseClass)

    // 3. Registrar mensagem de encerramento no chat da turma
    const liveChatCol = $app.findCollectionByNameOrId('live_room_messages')
    const sysMsg = new Record(liveChatCol)
    sysMsg.set('class', classId)
    sysMsg.set('author', null)
    sysMsg.set('type', 'system')
    sysMsg.set(
      'content',
      '🏁 Aula "' +
        lesson.getString('title') +
        '" foi encerrada pelo professor. Presença de ' +
        attendeesCount +
        ' alunos registrada com sucesso!',
    )
    $app.save(sysMsg)

    // 4. Distribuir XP de presença aos alunos conectados
    const notificationsCol = $app.findCollectionByNameOrId('notifications')
    for (const evt of activeMembers) {
      const studentId = evt.getString('user')
      try {
        const sUser = $app.findRecordById('users', studentId)
        sUser.set('xp_month', sUser.getInt('xp_month') + 50)
        sUser.set('xp_total', sUser.getInt('xp_total') + 50)
        $app.save(sUser)

        const notif = new Record(notificationsCol)
        notif.set('user', studentId)
        notif.set('title', 'Presença Confirmada na Aula Ao Vivo (+50 XP)! 🎓')
        notif.set(
          'body',
          'Você participou da aula "' +
            lesson.getString('title') +
            '" na turma ' +
            courseClass.getString('name') +
            '. Parabéns!',
        )
        notif.set('read', false)
        $app.save(notif)
      } catch (_) {}
    }

    return e.json(200, {
      success: true,
      class_id: classId,
      lesson_id: lesson.id,
      lesson_status: 'concluida',
      attendees_count: attendeesCount,
    })
  },
  $apis.requireAuth(),
)
