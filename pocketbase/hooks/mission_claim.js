routerAdd(
  'POST',
  '/backend/v1/missions/claim',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')
    if (!body.mission_id) return e.badRequestError('Selecione uma missão')

    let result = null
    $app.runInTransaction((txApp) => {
      const mission = txApp.findRecordById('missions', body.mission_id)
      if (mission.getString('user') !== userId) {
        result = { forbidden: true }
        return
      }
      if (mission.getBool('done')) {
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
        reward = mission.getInt('xp_reward')
        const user = txApp.findRecordById('users', userId)
        user.set('xp_month', user.getInt('xp_month') + reward)
        user.set('xp_total', user.getInt('xp_total') + reward)
        txApp.save(user)
      }
      result = { done: done, progress: progress, xp_reward: reward }
    })
    if (result && result.forbidden) return e.forbiddenError('Esta missão não pertence a você')
    return e.json(200, result)
  },
  $apis.requireAuth(),
)
