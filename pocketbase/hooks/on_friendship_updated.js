onRecordAfterUpdateSuccess((e) => {
  const friendship = e.record
  try {
    const status = friendship.getString('status')
    const originalStatus = friendship.original().getString('status')
    const requesterId = friendship.getString('requester')
    const targetId = friendship.getString('target')

    if (originalStatus === 'pending' && status === 'accepted') {
      let targetUser
      try {
        targetUser = $app.findRecordById('users', targetId)
      } catch (_) {
        e.next()
        return
      }

      const targetName = targetUser.getString('name') || 'Seu amigo'
      const notifCol = $app.findCollectionByNameOrId('notifications')
      const notif = new Record(notifCol)
      notif.set('user', requesterId)
      notif.set('title', '🎉 Amizade Aceita!')
      notif.set(
        'body',
        targetName +
          ' aceitou sua solicitação de amizade! O Duelo de XP semanal entre vocês já começou.',
      )
      notif.set('read', false)
      $app.save(notif)
    }
  } catch (err) {
    console.error('Falha no hook de atualização de friendship:', err)
  }
  e.next()
}, 'friendships')
