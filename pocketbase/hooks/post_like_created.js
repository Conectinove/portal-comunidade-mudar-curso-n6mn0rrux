onRecordAfterCreateSuccess((e) => {
  const postId = e.record.getString('post')
  const userId = e.record.getString('user')
  try {
    const post = $app.findRecordById('posts', postId)
    post.set('likes_count', post.getInt('likes_count') + 1)
    $app.save(post)
    const authorId = post.getString('author')
    const postType = post.getString('post_type') || 'regular'

    if (authorId && authorId !== userId) {
      const liker = $app.findRecordById('users', userId)
      const likerName = liker.getString('name') || 'Alguém'

      // Checar se o autor aceita notificações de curtidas em user_notification_prefs
      let allowLikes = true
      try {
        const prefsList = $app.findRecordsByFilter(
          'user_notification_prefs',
          'user = "' + authorId + '"',
          'created',
          1,
          0,
        )
        if (prefsList.length > 0) {
          const prefVal = prefsList[0].get('likes_on_my_posts')
          if (prefVal === false) {
            allowLikes = false
          }
        }
      } catch (prefErr) {
        // Ignora erro e mantém padrão true
      }

      if (allowLikes) {
        const notification = new Record($app.findCollectionByNameOrId('notifications'))
        notification.set('user', authorId)

        if (postType === 'certificate') {
          notification.set('title', 'Parabéns pelo certificado! 🎓')
          notification.set('body', likerName + ' curtiu seu card comemorativo de certificado.')
        } else {
          notification.set('title', 'Sua publicação recebeu uma curtida (+2 XP)')
          notification.set('body', likerName + ' curtiu sua publicação.')
        }
        notification.set('read', false)
        $app.save(notification)
      }

      // Credita 2 XP para o autor do post curtido
      try {
        const author = $app.findRecordById('users', authorId)
        const oldXp = author.getInt('xp_total')
        author.set('xp_month', author.getInt('xp_month') + 2)
        author.set('xp_total', oldXp + 2)
        $app.save(author)

        const xpHistCol = $app.findCollectionByNameOrId('xp_history')
        const xpHist = new Record(xpHistCol)
        xpHist.set('user', authorId)
        xpHist.set('amount', 2)
        xpHist.set('type', 'feed_like_received')
        xpHist.set('description', 'Curtida recebida de ' + likerName)
        xpHist.set('reference_id', postId)
        xpHist.set('balance_before', oldXp)
        xpHist.set('balance_after', oldXp + 2)
        $app.save(xpHist)
      } catch (authorXpErr) {
        console.warn('Aviso ao creditar XP de curtida:', authorXpErr)
      }
    }

    // Parabéns automáticos para cards comemorativos de certificado
    if (postType === 'certificate') {
      const commentsCol = $app.findCollectionByNameOrId('comments')
      // Verificar se este usuário já comentou neste post para não duplicar
      const existingUserComments = $app.findRecordsByFilter(
        'comments',
        'post = "' + postId + '" && author = "' + userId + '"',
        'created',
        1,
        0,
      )

      if (existingUserComments.length === 0) {
        const phrases = [
          'Parabéns pela conquista! Muito orgulho da sua dedicação! 🎉🎓',
          'Muito bem! Trilha concluída com mérito e foco no Planner 360! 👏✨',
          'Conquista merecida! Essa evolução inspira toda a comunidade! 🚀🏆',
        ]
        // Variação determinística ou pseudo-aleatória
        const phraseIndex = Math.floor(Math.random() * phrases.length)
        const chosenText = phrases[phraseIndex]

        const autoComment = new Record(commentsCol)
        autoComment.set('post', postId)
        autoComment.set('author', userId)
        autoComment.set('content', chosenText)
        $app.save(autoComment)
      }
    }
  } catch (err) {
    console.error('Falha ao atualizar curtida:', err)
  }
  e.next()
}, 'post_likes')
