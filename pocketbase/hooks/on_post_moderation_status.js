onRecordUpdate((e) => {
  const post = e.record
  try {
    const oldStatus = post.original().getString('status')
    const newStatus = post.getString('status')

    // Notificar o autor caso o post tenha sido aprovado ou reprovado
    if (oldStatus !== newStatus && (newStatus === 'publicado' || newStatus === 'reprovado')) {
      const authorId = post.getString('author')
      if (authorId) {
        const notif = new Record($app.findCollectionByNameOrId('notifications'))
        notif.set('user', authorId)
        if (newStatus === 'publicado') {
          notif.set('title', 'Sua publicação foi aprovada! 🎉')
          notif.set(
            'body',
            'Sua mensagem agora está visível para toda a Comunidade MudarCurso no Feed.',
          )
        } else {
          notif.set('title', 'Sua publicação não foi aprovada ⚠️')
          notif.set(
            'body',
            'Uma publicação recente foi reprovada pela moderação de acordo com as diretrizes da comunidade.',
          )
        }
        notif.set('read', false)
        $app.save(notif)
      }
    }
  } catch (err) {
    console.error('Falha no hook on_post_moderation_status:', err)
  }
  e.next()
}, 'posts')
