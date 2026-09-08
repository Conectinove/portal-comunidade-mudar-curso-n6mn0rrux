routerAdd(
  'POST',
  '/backend/v1/live-room/presence',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const body = e.requestInfo().body || {}
    const classId = body.class_id
    const action = body.action || 'enter' // enter | leave | heartbeat
    const lessonTitle = body.lesson_title || ''

    if (!classId) return e.badRequestError('class_id é obrigatório')

    const courseClass = $app.findRecordById('course_classes', classId)
    const user = $app.findRecordById('users', authId)
    const userName = user.getString('name') || 'Aluno'

    const liveEventsCol = $app.findCollectionByNameOrId('live_room_events')
    const liveChatCol = $app.findCollectionByNameOrId('live_room_messages')

    // Atualizar registro de presença do usuário
    const existingEvents = $app.findRecordsByFilter(
      'live_room_events',
      'class = "' + classId + '" && user = "' + authId + '"',
      '-updated',
      1,
      0,
    )

    let eventRec = null
    if (existingEvents.length > 0) {
      eventRec = existingEvents[0]
    } else {
      eventRec = new Record(liveEventsCol)
      eventRec.set('class', classId)
      eventRec.set('user', authId)
    }

    eventRec.set('event_type', action)
    eventRec.set('active', action === 'enter' || action === 'heartbeat')
    eventRec.set('last_seen_at', new Date().toISOString())
    if (lessonTitle) eventRec.set('current_lesson_title', lessonTitle)
    $app.save(eventRec)

    // Se entrou ou saiu, registrar mensagem de sistema no chat da sala ao vivo
    if (action === 'enter' || action === 'leave') {
      const sysMsg = new Record(liveChatCol)
      sysMsg.set('class', classId)
      sysMsg.set('author', null)
      sysMsg.set('type', 'system')
      if (action === 'enter') {
        sysMsg.set('content', '👋 ' + userName + ' entrou na sala de aula ao vivo.')
      } else {
        sysMsg.set('content', '🚪 ' + userName + ' saiu da sala de aula.')
      }
      $app.save(sysMsg)
    }

    // Contar alunos atualmente conectados (ativos)
    const activeMembers = $app.findRecordsByFilter(
      'live_room_events',
      'class = "' + classId + '" && active = true',
      'updated',
      100,
      0,
    )

    return e.json(200, {
      success: true,
      action: action,
      class_id: classId,
      active_count: activeMembers.length,
    })
  },
  $apis.requireAuth(),
)
