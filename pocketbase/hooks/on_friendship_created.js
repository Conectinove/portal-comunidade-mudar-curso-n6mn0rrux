onRecordAfterCreateSuccess((e) => {
  const friendship = e.record
  try {
    const status = friendship.getString('status')
    const requesterId = friendship.getString('requester')
    const targetId = friendship.getString('target')

    if (!requesterId || !targetId) {
      e.next()
      return
    }

    if (status === 'pending') {
      let requester
      try {
        requester = $app.findRecordById('users', requesterId)
      } catch (_) {
        e.next()
        return
      }

      const requesterName = requester.getString('name') || 'Um colega'
      const notifCol = $app.findCollectionByNameOrId('notifications')
      const notif = new Record(notifCol)
      notif.set('user', targetId)
      notif.set('title', '🤝 Novo Pedido de Conexão')
      notif.set(
        'body',
        requesterName +
          ' enviou uma solicitação de amizade! Acesse a aba Amigos & Duelo de XP para responder.',
      )
      notif.set('read', false)
      $app.save(notif)
    }
  } catch (err) {
    console.error('Falha no hook de criação de friendship:', err)
  }
  e.next()
}, 'friendships')
