// Frente 3 — Notificação Telegram quando o aluno conclui uma missão (meta) no Planner 360.
// Estende o fluxo existente de /backend/v1/missions/claim (mission_claim.js) sem duplicar
// a lógica de recompensa: a notificação é disparada AQUI, na rota pública de claim, apenas
// quando a missão passa a done nesta chamada.
//
// Padrão dos hooks de Telegram (group_message_notify etc.):
//   - config em app_settings (key='telegram_config', value_text=JSON)
//   - silencioso sem token/chat_id
//   - e.requestInfo() (NUNCA $apis.requestInfo, JSVM v0.23+)
//   - try/catch total: falha de notificação NUNCA derruba o claim
routerAdd(
  'POST',
  '/backend/v1/missions/claim',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')
    if (!body.mission_id) return e.badRequestError('Selecione uma missão')

    let result = null
    let goalTitle = ''
    let goalWasDone = false
    $app.runInTransaction((txApp) => {
      const mission = txApp.findRecordById('missions', body.mission_id)
      if (mission.getString('user') !== userId) {
        result = { forbidden: true }
        return
      }
      goalWasDone = mission.getBool('done')
      if (goalWasDone) {
        result = { done: true, progress: mission.getInt('progress'), xp_reward: 0 }
        return
      }

      const target = mission.getInt('target')
      const progress = Math.min(target, mission.getInt('progress') + 1)
      const done = progress >= target
      mission.set('progress', progress)
      mission.set('done', done)
      txApp.save(mission)

      let reward = 0
      if (done) {
        goalTitle = (mission.getString('title') || '').trim()
        reward = mission.getInt('xp_reward')
        const user = txApp.findRecordById('users', userId)
        const oldXp = user.getInt('xp_total')
        user.set('xp_month', user.getInt('xp_month') + reward)
        user.set('xp_total', oldXp + reward)
        txApp.save(user)

        try {
          const xpHistCol = txApp.findCollectionByNameOrId('xp_history')
          const xpHist = new Record(xpHistCol)
          xpHist.set('user', userId)
          xpHist.set('amount', reward)
          xpHist.set('type', 'mission')
          xpHist.set('description', 'Missão diária concluída: ' + goalTitle)
          xpHist.set('reference_id', mission.id)
          xpHist.set('balance_before', oldXp)
          xpHist.set('balance_after', oldXp + reward)
          txApp.save(xpHist)
        } catch (_) {}
      }
      result = { done: done, progress: progress, xp_reward: reward }
    })
    if (result && result.forbidden) return e.forbiddenError('Esta missão não pertence a você')

    // Notificação Telegram — apenas quando a meta ficou done NESTA chamada.
    if (result && result.done && result.xp_reward > 0 && !goalWasDone) {
      try {
        let cfg = { token: '', chat_id: '' }
        try {
          const rec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
          const parsed = JSON.parse(rec.getString('value_text') || '{}')
          cfg = { token: parsed.token || '', chat_id: parsed.chat_id || parsed.chatId || '' }
        } catch (_) {}
        if (cfg.token && cfg.chat_id) {
          let userName = ''
          try {
            const u = $app.findRecordById('users', userId)
            userName = (u.getString('name') || '').trim()
          } catch (_) {}
          let text =
            '🎯 Meta concluída: ' +
            (goalTitle || 'Meta do Planner') +
            (userName ? ' — parabéns ' + userName + '!' : ' — parabéns!')
          if (result.xp_reward > 0) text += '\n+' + result.xp_reward + ' XP'
          text += '\n\nContinue assim! Veja suas metas em /comunidade (Planner 360).'
          const res = $http.send({
            url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
          })
          if (res.status < 200 || res.status >= 300) {
            console.log(
              'mission_claim_telegram: Telegram recusou (' + res.status + '): ' + (res.raw || ''),
            )
          }
        }
      } catch (err) {
        console.log('mission_claim_telegram error: ' + err)
      }
    }

    return e.json(200, result)
  },
  $apis.requireAuth(),
)
