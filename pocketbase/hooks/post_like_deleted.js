onRecordAfterDeleteSuccess((e) => {
  try {
    const post = $app.findRecordById('posts', e.record.getString('post'))
    post.set('likes_count', Math.max(0, post.getInt('likes_count') - 1))
    $app.save(post)
  } catch (err) {
    console.error('Falha ao remover curtida:', err)
  }
  e.next()
}, 'post_likes')
