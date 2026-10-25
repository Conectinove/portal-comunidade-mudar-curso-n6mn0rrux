routerAdd(
  'POST',
  '/backend/v1/quizzes/submit',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')
    if (!body.quiz_id) return e.badRequestError('ID do simulado é obrigatório')
    if (!body.answers || typeof body.answers !== 'object') {
      return e.badRequestError('Respostas não enviadas ou em formato inválido')
    }

    let result = null

    $app.runInTransaction((txApp) => {
      const quiz = txApp.findRecordById('quizzes', body.quiz_id)
      const questions = txApp.findRecordsByFilter(
        'quiz_questions',
        'quiz = "' + quiz.id + '"',
        'order',
        100,
        0,
      )

      if (questions.length === 0) {
        throw new Error('Nenhuma questão cadastrada para este simulado')
      }

      let score = 0
      const totalQuestions = questions.length
      const detailedFeedback = []

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i]
        const chosen = body.answers[q.id] || null
        const correct = q.getString('correct_option')
        const isCorrect =
          chosen !== null && String(chosen).toLowerCase() === String(correct).toLowerCase()
        if (isCorrect) {
          score++
        }
        detailedFeedback.push({
          question_id: q.id,
          statement: q.getString('statement'),
          chosen_option: chosen,
          correct_option: correct,
          is_correct: isCorrect,
          explanation: q.getString('explanation'),
        })
      }

      const percentage = Math.round((score / totalQuestions) * 100)

      // Verificar se é primeira tentativa do usuário neste simulado
      const previousAttempts = txApp.findRecordsByFilter(
        'quiz_attempts',
        'user = "' + userId + '" && quiz = "' + quiz.id + '"',
        '-percentage',
        10,
        0,
      )

      const isFirstAttempt = previousAttempts.length === 0
      const xpPerQuestion = quiz.getInt('xp_per_question') || 10
      const bonusPerfect = quiz.getInt('bonus_perfect_xp') || 25

      // Verificar se é Desafio Semanal Ativo dentro da janela
      const isChallengeFlag = quiz.getBool('is_weekly_challenge')
      const startsAtStr = quiz.getString('challenge_starts_at')
      const endsAtStr = quiz.getString('challenge_ends_at')
      const nowMs = Date.now()
      let isChallengeActive = false

      if (isChallengeFlag) {
        const startsMs = startsAtStr ? new Date(startsAtStr).getTime() : 0
        const endsMs = endsAtStr ? new Date(endsAtStr).getTime() : Number.MAX_SAFE_INTEGER
        if (nowMs >= startsMs && nowMs <= endsMs) {
          isChallengeActive = true
        }
      }

      const challengeBonusXp = quiz.getInt('challenge_bonus_xp') || 50

      let calculatedXp = score * xpPerQuestion
      if (percentage === 100) {
        calculatedXp += bonusPerfect
      }

      // Prevenção de XP farm:
      // Se já realizou tentativas antes, ganha 25% do XP base (mínimo de 5 XP se acertou pelo menos 1)
      let finalXp = calculatedXp
      if (!isFirstAttempt) {
        finalXp = Math.max(score > 0 ? 5 : 0, Math.round(calculatedXp * 0.25))
      }

      // Se for Desafio Semanal dentro da janela e primeira conclusão com bom rendimento (>= 60%), soma o bônus do desafio
      let challengeBonusAwarded = 0
      if (isChallengeActive && isFirstAttempt && percentage >= 60) {
        challengeBonusAwarded = challengeBonusXp
        finalXp += challengeBonusAwarded
      }

      // Registrar a tentativa
      const attemptsCol = txApp.findCollectionByNameOrId('quiz_attempts')
      const attempt = new Record(attemptsCol)
      attempt.set('user', userId)
      attempt.set('quiz', quiz.id)
      attempt.set('score', score)
      attempt.set('total_questions', totalQuestions)
      attempt.set('percentage', percentage)
      attempt.set('xp_earned', finalXp)
      attempt.set('is_first_attempt', isFirstAttempt)
      attempt.set('answers', body.answers)
      txApp.save(attempt)

      // Atualizar XP do usuário
      if (finalXp > 0) {
        const user = txApp.findRecordById('users', userId)
        const currentMonthXp = user.getInt('xp_month')
        const currentTotalXp = user.getInt('xp_total')

        // Gravar histórico centralizado em xp_history
        try {
          const xpHistoryCol = txApp.findCollectionByNameOrId('xp_history')
          const xpHistoryRec = new Record(xpHistoryCol)
          xpHistoryRec.set('user', userId)
          xpHistoryRec.set('amount', finalXp)
          xpHistoryRec.set('type', 'simulado')
          xpHistoryRec.set(
            'description',
            'Simulado concluído: ' + quiz.getString('title') + ' (' + percentage + '% de acertos)',
          )
          xpHistoryRec.set('reference_id', quiz.id)
          xpHistoryRec.set('balance_before', currentTotalXp)
          xpHistoryRec.set('balance_after', currentTotalXp + finalXp)
          txApp.save(xpHistoryRec)
        } catch (xpHistErr) {
          console.warn('[quiz_submit] Aviso ao gravar xp_history:', xpHistErr)
        }

        user.set('xp_month', currentMonthXp + finalXp)
        user.set('xp_total', currentTotalXp + finalXp)

        const nextLevel = Math.max(1, Math.floor((currentTotalXp + finalXp) / 350) + 1)
        if (nextLevel > user.getInt('level')) {
          user.set('level', nextLevel)
        }
        txApp.save(user)

        // Criar notificação in-app celebrando o simulado
        const notificationsCol = txApp.findCollectionByNameOrId('notifications')
        const notif = new Record(notificationsCol)
        notif.set('user', userId)

        if (isChallengeActive && challengeBonusAwarded > 0) {
          notif.set('title', '🏆 Desafio Semanal Concluído! +' + finalXp + ' XP')
          notif.set(
            'body',
            'Incrível! Você concluiu o Desafio Semanal de ' +
              quiz.getString('track') +
              ' com ' +
              percentage +
              '% de acertos e garantiu +' +
              challengeBonusAwarded +
              ' XP de bônus especial!',
          )
        } else {
          notif.set(
            'title',
            percentage >= 70
              ? 'Mandou bem no Simulado! +' + finalXp + ' XP 🎯'
              : 'Simulado concluído! +' + finalXp + ' XP 📝',
          )
          notif.set(
            'body',
            'Você acertou ' +
              score +
              ' de ' +
              totalQuestions +
              ' questões (' +
              percentage +
              '%) no simulado de ' +
              quiz.getString('track') +
              '. ' +
              (isFirstAttempt ? 'Primeira tentativa concluída!' : 'Tentativa de revisão.'),
          )
        }
        notif.set('read', false)
        txApp.save(notif)
      }

      result = {
        attempt_id: attempt.id,
        quiz_id: quiz.id,
        track: quiz.getString('track'),
        score: score,
        total_questions: totalQuestions,
        percentage: percentage,
        xp_earned: finalXp,
        is_first_attempt: isFirstAttempt,
        is_weekly_challenge: isChallengeActive,
        challenge_bonus_awarded: challengeBonusAwarded,
        feedback: detailedFeedback,
      }
    })

    return e.json(200, result)
  },
  $apis.requireAuth(),
)
