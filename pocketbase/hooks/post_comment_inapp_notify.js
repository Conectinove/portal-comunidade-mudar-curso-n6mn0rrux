// Frente 4 — Notificação in-app (sino) quando alguém comenta/responde no feed.
// Coleção notifications é ouvida em tempo real pelo sino do Layout (useRealtime),
// então basta criar o registro aqui no servidor — sem duplicar a notificação no
// cliente (RedditPostCard não cria mais notificações client-side).
// Regras: comentário 'pendente' (moderação) não notifica; autor não se notifica;
// respostas notificam o autor do comentário pai; comentários novos notificam o
// autor do post. Qualquer falha é absorvida (comentário nunca falha por causa
// disto). JSVM: Record direto com atribuição (Collection não tem .set()).
onRecordAfterCreateSuccess((e) => {
  try {
    const comment = e.record
    const content = (comment.getString('content') || '').trim()
    if (!content) return
    if ((comment.getString('status') || '') === 'pendente') return

    const commenterId = comment.getString('author') || ''
    const postId = comment.getString('post') || ''
    const parentId = comment.getString('parent') || ''
    if (!postId) return

    let commenterName = 'Alguém'
    try {
      commenterName = $app.findRecordById('users', commenterId).getString('name') || 'Alguém'
    } catch (_) {
      commenterName = 'Alguém'
    }

    let postTitle = 'sua publicação'
    try {
      const post = $app.findRecordById('posts', postId)
      postTitle = post.getString('title') || 'sua publicação'
    } catch (_) {
      postTitle = 'sua publicação'
    }

    // Alvo da notificação: autor do comentário pai (resposta) ou autor do post.
    let targetId = ''
    if (parentId) {
      try {
        targetId = $app.findRecordById('post_comments', parentId).getString('author') || ''
      } catch (_) {
        targetId = ''
      }
    }
    if (!targetId) {
      try {
        targetId = $app.findRecordById('posts', postId).getString('author') || ''
      } catch (_) {
        targetId = ''
      }
    }
    if (!targetId || targetId === commenterId) return

    // Respeita a preferência comments_on_my_posts do destinatário (se existir).
    try {
      const prefs = $app.findRecordsByFilter(
        'user_notification_prefs',
        'user = "' + targetId + '"',
        '',
        1,
        0,
      )
      if (prefs.length > 0 && prefs[0].get('comments_on_my_posts') === false) return
    } catch (_) {
      // sem prefs registradas: segue (não bloqueia a notificação)
    }

    const snippet = content.replace(/\s+/g, ' ').slice(0, 80)
    const notif = new Record($app.findCollectionByNameOrId('notifications'))
    notif.set('user', targetId)
    if (parentId) {
      notif.set('title', '↩️ ' + commenterName + ' respondeu seu comentário')
      notif.set('body', '"' + snippet + '" — em "' + postTitle + '".')
    } else {
      notif.set('title', '💬 ' + commenterName + ' comentou seu post')
      notif.set('body', '"' + snippet + '" — em "' + postTitle + '".')
    }
    notif.set('link', '/oi')
    notif.set('read', false)
    $app.save(notif)
  } catch (err) {
    console.warn('post_comment_inapp_notify falhou (comentário preservado): ' + err)
  } finally {
    e.next()
  }
}, 'post_comments')
