// Hook PocketBase para Gamificação Integrada e Fórum de Discussão
// 1. Notificações e incremento de respostas em tópicos do fórum
onRecordAfterCreateSuccess((e) => {
  const reply = e.record
  try {
    const threadId = reply.getString('thread')
    const authorId = reply.getString('autor')
    const thread = $app.findRecordById('forum_threads', threadId)

    // Atualizar replies_count e last_reply_at no tópico
    const currentReplies = thread.getInt('replies_count') || 0
    thread.set('replies_count', currentReplies + 1)
    thread.set('last_reply_at', new Date().toISOString())
    $app.save(thread)

    // Notificar autor do tópico se for outra pessoa
    const threadAuthorId = thread.getString('autor')
    if (threadAuthorId && threadAuthorId !== authorId) {
      const replier = $app.findRecordById('users', authorId)
      const replierName = replier.getString('name') || 'Um colega'
      const notifCol = $app.findCollectionByNameOrId('notifications')
      const notif = new Record(notifCol)
      notif.set('user', threadAuthorId)
      notif.set('title', 'Nova resposta no seu tópico do Fórum! 💬')
      notif.set(
        'body',
        replierName + ' respondeu ao seu tópico "' + thread.getString('titulo') + '".',
      )
      notif.set('read', false)
      $app.save(notif)
    }

    // Se for resposta a outra resposta específica (em árvore), notificar o autor original da resposta
    const parentReplyId = reply.getString('resposta_a')
    if (parentReplyId) {
      try {
        const parentReply = $app.findRecordById('forum_replies', parentReplyId)
        const parentAuthorId = parentReply.getString('autor')
        if (parentAuthorId && parentAuthorId !== authorId && parentAuthorId !== threadAuthorId) {
          const replier = $app.findRecordById('users', authorId)
          const replierName = replier.getString('name') || 'Um colega'
          const notifCol = $app.findCollectionByNameOrId('notifications')
          const notif = new Record(notifCol)
          notif.set('user', parentAuthorId)
          notif.set('title', 'Responderam ao seu comentário no Fórum! 💬')
          notif.set(
            'body',
            replierName +
              ' respondeu ao seu comentário no tópico "' +
              thread.getString('titulo') +
              '".',
          )
          notif.set('read', false)
          $app.save(notif)
        }
      } catch (_) {}
    }
  } catch (err) {
    console.warn('[forum_notifications] Erro ao processar resposta no fórum:', err)
  }
  e.next()
}, 'forum_replies')

// 2. Endpoint unificado para conceder XP com regras idempotentes e sincronização de níveis
routerAdd(
  'POST',
  '/backend/v1/gamification/award',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')

    const actionKey = body.action_key
    if (!actionKey) return e.badRequestError('Chave da ação é obrigatória')
    const refId = body.reference_id ? String(body.reference_id) : ''
    const description = body.description || ''

    let result = null

    $app.runInTransaction((txApp) => {
      // Checagem de idempotência se reference_id fornecido
      if (refId) {
        const existingHistory = txApp.findRecordsByFilter(
          'xp_history',
          'user = "' + userId + '" && reference_id = "' + refId + '" && type = "' + actionKey + '"',
          'created',
          1,
          0,
        )
        if (existingHistory.length > 0) {
          result = {
            awarded: false,
            already_awarded: true,
            xp_points: 0,
            message: 'XP já concedido anteriormente para esta ação.',
          }
          return
        }
      }

      // Buscar pontos da regra cadastrada em gamification_rules ou fallback
      let points = 10
      let actionTitle = actionKey
      try {
        const rules = txApp.findRecordsByFilter(
          'gamification_rules',
          'action_key = "' + actionKey + '" && active = true',
          'created',
          1,
          0,
        )
        if (rules.length > 0) {
          points = rules[0].getInt('xp_points') || points
          actionTitle = rules[0].getString('nome') || actionTitle
        }
      } catch (_) {}

      if (
        body.points_override &&
        typeof body.points_override === 'number' &&
        body.points_override > 0
      ) {
        points = body.points_override
      }

      const user = txApp.findRecordById('users', userId)
      const oldTotal = user.getInt('xp_total') || 0
      const oldMonth = user.getInt('xp_month') || 0
      const newTotal = oldTotal + points
      const newMonth = oldMonth + points

      user.set('xp_total', newTotal)
      user.set('xp_month', newMonth)

      // Recalcular nível com base em gamification_levels
      let newLevel = 1
      try {
        const levels = txApp.findRecordsByFilter(
          'gamification_levels',
          'min_xp <= ' + newTotal,
          '-min_xp',
          1,
          0,
        )
        if (levels.length > 0) {
          newLevel = levels[0].getInt('level_number') || 1
        } else {
          newLevel = Math.max(1, Math.floor(newTotal / 350) + 1)
        }
      } catch (_) {
        newLevel = Math.max(1, Math.floor(newTotal / 350) + 1)
      }

      const currentLevel = user.getInt('level') || 1
      const levelUp = newLevel > currentLevel
      if (newLevel > currentLevel) {
        user.set('level', newLevel)
      }
      txApp.save(user)

      // Gravar histórico em xp_history
      try {
        const histCol = txApp.findCollectionByNameOrId('xp_history')
        const hist = new Record(histCol)
        hist.set('user', userId)
        hist.set('amount', points)
        hist.set('type', actionKey)
        hist.set('description', description || actionTitle)
        hist.set('reference_id', refId)
        hist.set('balance_before', oldTotal)
        hist.set('balance_after', newTotal)
        txApp.save(hist)
      } catch (hErr) {
        console.warn('[gamification] Falha ao gravar xp_history:', hErr)
      }

      // Notificação se subiu de nível
      if (levelUp) {
        try {
          const notifCol = txApp.findCollectionByNameOrId('notifications')
          const notif = new Record(notifCol)
          notif.set('user', userId)
          notif.set('title', '🎉 Parabéns! Você subiu para o Nível ' + newLevel + '!')
          notif.set(
            'body',
            'Sua dedicação na Comunidade MudarCurso rendeu frutos. Você agora é Nível ' +
              newLevel +
              '!',
          )
          notif.set('read', false)
          txApp.save(notif)
        } catch (_) {}
      }

      result = {
        awarded: true,
        already_awarded: false,
        xp_points: points,
        old_total: oldTotal,
        new_total: newTotal,
        level: Math.max(currentLevel, newLevel),
        level_up: levelUp,
      }
    })

    return e.json(200, result || { awarded: false })
  },
  $apis.requireAuth(),
)
