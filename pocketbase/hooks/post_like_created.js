onRecordAfterCreateSuccess((e) => {
  const postId = e.record.getString('post')
  const userId = e.record.getString('user')
  try {
    const post = $app.findRecordById('posts', postId)
    post.set('likes_count', post.getInt('likes_count') + 1)
    $app.save(post)
    const authorId = post.getString('author')
    if (authorId && authorId !== userId) {
      const liker = $app.findRecordById('users', userId)
      const notification = new Record($app.findCollectionByNameOrId('notifications'))
      notification.set('user', authorId)
      notification.set('title', 'Sua publicação recebeu uma curtida')
      notification.set('body', liker.getString('name') + ' curtiu sua publicação.')
      notification.set('read', false)
      $app.save(notification)
    }
  } catch (err) {
    console.error('Falha ao atualizar curtida:', err)
  }
  e.next()
}, 'post_likes')
