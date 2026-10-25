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

      result = {
        progress_id: progressRecord.id,
        lesson_id: lesson.id,
        status: targetStatus,
        xp_added: xpAdded,
        completed: isNowCompleted,
      }
    })

    return e.json(200, result)
  },
  $apis.requireAuth(),
)
