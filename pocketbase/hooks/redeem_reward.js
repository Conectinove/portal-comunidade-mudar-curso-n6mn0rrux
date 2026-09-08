routerAdd(
  'POST',
  '/backend/v1/rewards/redeem',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')
    if (!body.reward_id) return e.badRequestError('Selecione uma recompensa')

    let result = null
    let insufficient = false
    $app.runInTransaction((txApp) => {
      const reward = txApp.findRecordById('rewards', body.reward_id)
      const user = txApp.findRecordById('users', userId)
      const cost = reward.getInt('xp_cost')
      const balance = user.getInt('xp_total')
      if (balance < cost) {
        insufficient = true
        return
      }

      user.set('xp_total', balance - cost)
      user.set('xp_month', Math.max(0, user.getInt('xp_month') - cost))
      txApp.save(user)

      const redemption = new Record(txApp.findCollectionByNameOrId('redemptions'))
      redemption.set('user', userId)
      redemption.set('reward', reward.id)
      txApp.save(redemption)

      const notification = new Record(txApp.findCollectionByNameOrId('notifications'))
      notification.set('user', userId)
      notification.set('title', 'Recompensa resgatada!')
      notification.set('body', reward.getString('name') + ' foi adicionada aos seus resgates.')
      notification.set('read', false)
      txApp.save(notification)

      result = {
        redemption_id: redemption.id,
        xp_total: balance - cost,
        reward: reward.getString('name'),
      }
    })

    if (insufficient) {
      return e.json(400, {
        message: 'XP insuficiente',
        data: { reward_id: { message: 'XP insuficiente' } },
      })
    }
    return e.json(200, result)
  },
  $apis.requireAuth(),
)
