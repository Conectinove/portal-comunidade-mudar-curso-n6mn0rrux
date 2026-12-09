// Frente 1 — Notificação de comentários no Telegram.
// Sempre que um comentário é criado em post_comments, envia para o grupo/canal
// configurado em app_settings (key='telegram_config', value_text=JSON com
// token + chat_id — mesma chave usada por telegram_notify.js).
// Regras:
//   - Sem token configurado: sai silenciosamente (nenhum erro, nenhum envio).
//   - Qualquer falha de rede/API é absorvida: a criação do comentário NUNCA
//     deve falhar por causa da notificação.
// Regras JSVM v0.23+: nada de $apis.requestInfo aqui (hook de evento, não de
// rota); helpers do topo do arquivo não são visíveis dentro dos callbacks.

onRecordCreate((e) => {
  // Deixa o PocketBase concluir a criação do comentário normalmente.
  e.next()

  try {
    const comment = e.record
    const content = (comment.getString('content') || '').trim()
    if (!content) return

    // Autor do comentário (users não é legível publicamente; hook roda com
    // acesso total ao banco).
    let authorName = 'Aluno'
    try {
      const author = $app.findRecordById('users', comment.getString('author'))
      authorName = author.getString('name') || 'Aluno'
    } catch (_) {
      authorName = 'Aluno'
    }

    // Post comentado: título + autor do post (quem será citado na mensagem).
    let postTitle = 'um post'
    let postAuthorId = ''
    try {
      const post = $app.findRecordById('posts', comment.getString('post'))
      postTitle = post.getString('title') || 'um post'
      postAuthorId = post.getString('author') || ''
    } catch (_) {
      postTitle = 'um post'
    }

    // Config do Telegram (mesma chave de telegram_notify.js).
    let cfg = { token: '', chat_id: '' }
    try {
      const rec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
      let parsed = {}
      try {
        parsed = JSON.parse(rec.getString('value_text') || '{}')
      } catch (_) {
        parsed = {}
      }
      cfg = { token: parsed.token || '', chat_id: parsed.chat_id || parsed.chatId || '' }
    } catch (_) {
      cfg = { token: '', chat_id: '' }
    }
    if (!cfg.token || !cfg.chat_id) {
      console.log('comment_notify: Telegram não configurado — notificação ignorada.')
      return
    }

    // Trecho curto do comentário (uma linha, no máximo 120 caracteres).
    const snippet = content.replace(/\s+/g, ' ').slice(0, 120)
    const text = '💬 ' + authorName + ' comentou no post "' + postTitle + '": ' + snippet

    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
    })
    if (res.status < 200 || res.status >= 300) {
      console.log('comment_notify: Telegram respondeu ' + res.status)
    }
  } catch (err) {
    console.log('comment_notify error (comentário preservado): ' + err)
  }
}, 'post_comments')
