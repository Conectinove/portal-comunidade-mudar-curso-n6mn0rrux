// Frente 1 — Notificação in-app (sino) quando alguém segue um membro.
// Mesmo padrão de post_comment_inapp_notify.js: falha absorvida, e.next() no
// finally, respeita user_notification_prefs. Coleção notifications é ouvida em
// tempo real pelo sino do Layout (useRealtime) — basta criar o registro aqui.
onRecordAfterCreateSuccess((e) => {
  try {
    const follow = e.record
    const followerId = follow.getString('follower') || ''
    const followingId = follow.getString('following') || ''
    if (!followerId || !followingId || followerId === followingId) return

    let followerName = 'Alguém'
    try {
      followerName = $app.findRecordById('users', followerId).getString('name') || 'Alguém'
    } catch (_) {
      followerName = 'Alguém'
    }

    // Respeita a preferência new_followers do destinatário (se existir).
    try {
      const prefs = $app.findRecordsByFilter(
        'user_notification_prefs',
        'user = "' + followingId + '"',
        '',
        1,
        0,
      )
      if (prefs.length > 0 && prefs[0].get('new_followers') === false) return
    } catch (_) {
      // sem prefs registradas: segue (não bloqueia a notificação)
    }

    const notif = new Record($app.findCollectionByNameOrId('notifications'))
    notif.set('user', followingId)
    notif.set('title', '👤 ' + followerName + ' começou a seguir você')
    notif.set('body', 'Veja o perfil e siga de volta no feed /oi.')
    notif.set('link', '/membro/' + followerId)
    notif.set('read', false)
    $app.save(notif)
  } catch (err) {
    console.warn('user_follow_inapp_notify falhou (follow preservado): ' + err)
  } finally {
    e.next()
  }
}, 'user_follows')
