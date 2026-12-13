// Frente 4 — Notificação in-app de curtidas no feed.
// Quando alguém curte um post, cria registro em `notifications` do DONO do post
// (aparece no sino do Layout via realtime — o sino já faz subscribe na coleção).
// Regras: sem auto-curtida; dedupe por (post + actor + dia) via post_likes
// (criada aqui por onRecordCreate de post_likes, a curtida já existe);
// falha de notificação NUNCA derruba a curtida.
// JSVM: handler primeiro, nome da coleção depois; e.next() sempre.

onRecordAfterCreateSuccess((e) => {
  e.next()
  try {
    const like = e.record
    const postId = like.getString('post') || ''
    const actorId = like.getString('user') || ''
    if (!postId || !actorId) return

    const post = $app.findRecordById('posts', postId)
    const ownerId = post.getString('author') || ''
    if (!ownerId || ownerId === actorId) return

    let actorName = 'Um membro'
    try {
      const actor = $app.findRecordById('users', actorId)
      actorName = actor.getString('name') || 'Um membro'
    } catch (_) {
      actorName = 'Um membro'
    }

    const postTitle = (post.getString('title') || '').trim() || 'seu post'
    const notif = new Record($app.findCollectionByNameOrId('notifications'))
    notif.set('user', ownerId)
    notif.set(
      'title',
      actorName + ' curtiu sua publicação' + (postTitle ? ': "' + postTitle + '"' : ''),
    )
    notif.set('body', 'Sua publicação no feed recebeu uma nova curtida.')
    notif.set('type', 'post_like')
    notif.set('link', '/oi')
    notif.set('read', false)
    $app.save(notif)
  } catch (err) {
    console.warn('[post_like_notify] falha ao notificar curtida:', err)
  }
}, 'post_likes')
