routerAdd(
  'POST',
  '/backend/v1/onboarding/complete',
  (e) => {
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')

    const body = e.requestInfo().body || {}
    const completedSteps = body.completed_steps || []

    let result = null

    try {
      $app.runInTransaction((txApp) => {
        const onboardingCol = txApp.findCollectionByNameOrId('user_onboarding')
        const existingRecords = txApp.findRecordsByFilter(
          'user_onboarding',
          'user = "' + userId + '"',
          'created',
          1,
          0,
        )

        let record = null
        if (existingRecords.length > 0) {
          record = existingRecords[0]
        } else {
          record = new Record(onboardingCol)
          record.set('user', userId)
          record.set('completed', false)
          record.set('reward_claimed', false)
          record.set('dismissed', false)
        }

        const alreadyClaimed = record.getBool('reward_claimed')
        record.set('completed', true)
        record.set('completed_at', new Date().toISOString())
        record.set('completed_steps', completedSteps)

        let xpAwarded = 0
        if (!alreadyClaimed) {
          xpAwarded = 50
          record.set('reward_claimed', true)

          // Conceder +50 XP ao usuário
          const userRecord = txApp.findRecordById('users', userId)
          const currentXpMonth = userRecord.getInt('xp_month') || 0
          const currentXpTotal = userRecord.getInt('xp_total') || 0
          userRecord.set('xp_month', currentXpMonth + xpAwarded)
          userRecord.set('xp_total', currentXpTotal + xpAwarded)

          const nextLevel = Math.max(1, Math.floor((currentXpTotal + xpAwarded) / 350) + 1)
          if (nextLevel > userRecord.getInt('level')) {
            userRecord.set('level', nextLevel)
          }
          txApp.save(userRecord)

          // Notificação in-app comemorativa
          const notificationsCol = txApp.findCollectionByNameOrId('notifications')
          const notification = new Record(notificationsCol)
          notification.set('user', userId)
          notification.set('title', 'Boas-vindas concluídas! +50 XP 🚀')
          notification.set(
            'body',
            'Parabéns por completar sua Trilha de Onboarding na Comunidade MudarCurso! Seu bônus de 50 XP foi creditado com sucesso.',
          )
          notification.set('read', false)
          txApp.save(notification)
        }

        txApp.save(record)

        result = {
          success: true,
          reward_claimed: record.getBool('reward_claimed'),
          xp_awarded: xpAwarded,
          completed: true,
          onboarding_id: record.id,
        }
      })
    } catch (err) {
      console.error('Erro ao concluir onboarding:', err)
      return e.badRequestError('Não foi possível registrar a conclusão do onboarding.')
    }

    return e.json(200, result)
  },
  $apis.requireAuth(),
)
