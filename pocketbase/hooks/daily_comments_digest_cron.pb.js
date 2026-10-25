/**
 * Cron diário para envio de resumo por e-mail de comentários do dia
 * para usuários que ativaram daily_digest_enabled em user_notification_prefs.
 * Executa todos os dias às 19:00 UTC (16:00 Brasília).
 */
cronAdd('daily_comments_digest_email', '0 19 * * *', () => {
  try {
    const prefsList = $app.findRecordsByFilter(
      'user_notification_prefs',
      'daily_digest_enabled = true',
      'created',
      500,
      0,
    )

    if (prefsList.length === 0) return

    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Portal MudarCurso'

    // Janela das últimas 24 horas
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()

    for (const pref of prefsList) {
      const userId = pref.getString('user')
      if (!userId) continue

      let user
      try {
        user = $app.findRecordById('users', userId)
      } catch (_) {
        continue
      }

      const email = user.getString('email')
      if (!email) continue
      const userName = user.getString('name') || 'Membro'

      // Buscar posts do usuário
      let userPosts = []
      try {
        userPosts = $app.findRecordsByFilter(
          'posts',
          'author = "' + userId + '"',
          '-created',
          50,
          0,
        )
      } catch (_) {}

      if (userPosts.length === 0) continue

      const postIds = userPosts.map((p) => p.id)
      const postTitles = {}
      userPosts.forEach((p) => {
        postTitles[p.id] = p.getString('title') || 'Publicação'
      })

      // Buscar novos comentários nas últimas 24h
      let comments = []
      try {
        comments = $app.findRecordsByFilter(
          'comments',
          'created >= "' + oneDayAgo + '"',
          '-created',
          200,
          0,
        )
      } catch (_) {}

      const digestComments = comments.filter((c) => {
        const pId = c.getString('post')
        const authorId = c.getString('author')
        return postIds.indexOf(pId) !== -1 && authorId !== userId
      })

      if (digestComments.length === 0) continue

      // Montar HTML do e-mail de resumo diário
      let itemsHtml = ''
      digestComments.slice(0, 10).forEach((c) => {
        const pId = c.getString('post')
        const pTitle = postTitles[pId] || 'Sua publicação'
        const cContent = c.getString('content') || ''
        let commentAuthorName = 'Alguém'
        try {
          const cAuthor = $app.findRecordById('users', c.getString('author'))
          commentAuthorName = cAuthor.getString('name') || 'Alguém'
        } catch (_) {}

        itemsHtml +=
          '<div style="background:#faf5ff;border-left:4px solid #7c3aed;border-radius:0 12px 12px 0;padding:12px 16px;margin:12px 0;">' +
          '<div style="font-size:12px;color:#7c3aed;font-weight:bold;margin-bottom:4px;">No post: ' +
          pTitle +
          '</div>' +
          '<div style="font-size:13px;color:#2d264b;font-weight:600;"><strong>' +
          commentAuthorName +
          ':</strong> “' +
          (cContent.length > 120 ? cContent.slice(0, 117) + '...' : cContent) +
          '”</div>' +
          '</div>'
      })

      const htmlBody =
        '<!DOCTYPE html><html><head><meta charset="utf-8">' +
        '<style>body{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;background-color:#f6f3fb;margin:0;padding:24px;color:#2d264b;}' +
        '.card{max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(139,92,246,0.12);}' +
        '.header{background:linear-gradient(135deg,#7c3aed,#ec4899);padding:30px 24px;text-align:center;color:#ffffff;}' +
        '.header h1{margin:0;font-size:22px;font-weight:900;}' +
        '.content{padding:24px;font-size:14px;line-height:1.6;}' +
        '.btn{display:inline-block;background:linear-gradient(135deg,#7c3aed,#ec4899);color:#ffffff!important;text-decoration:none;padding:12px 28px;border-radius:99px;font-weight:800;font-size:13px;margin:20px 0 10px;}' +
        '.footer{text-align:center;font-size:11px;color:#8c829e;padding:18px 24px;border-top:1px solid #f1edfb;}' +
        '</style></head><body>' +
        '<div class="card">' +
        '<div class="header">' +
        '<h1>Resumo Diário de Comentários 💬</h1>' +
        '<p style="margin:4px 0 0;opacity:0.9;font-size:13px;">Comunidade MudarCurso</p>' +
        '</div>' +
        '<div class="content">' +
        '<p>Olá, <strong>' +
        userName +
        '</strong>!</p>' +
        '<p>Aqui está o resumo das novas interações e comentários recebidos nas suas publicações nas últimas 24 horas (total de <strong>' +
        digestComments.length +
        '</strong> novo(s) comentário(s)):</p>' +
        itemsHtml +
        '<div style="text-align:center;">' +
        '<a href="' +
        baseUrl +
        '/comunidade/feed" class="btn">Abrir Feed da Comunidade</a>' +
        '</div>' +
        '</div>' +
        '<div class="footer">' +
        'Você está recebendo este resumo diário conforme suas preferências em /comunidade/configuracoes.<br>' +
        'Comunidade MudarCurso · Transforme sua rotina e mude seu rumo.' +
        '</div>' +
        '</div></body></html>'

      try {
        const message = new MailerMessage()
        message.from = { address: senderAddr, name: senderName }
        message.to = [{ address: email, name: userName }]
        message.subject =
          'Resumo do dia: ' +
          digestComments.length +
          ' novo(s) comentário(s) nas suas publicações — MudarCurso'
        message.html = htmlBody

        $app.newMailClient().send(message)
      } catch (sendErr) {
        console.error(
          '[daily_comments_digest_email] Erro ao enviar resumo para ' + email + ':',
          sendErr,
        )
      }
    }
  } catch (err) {
    console.error('[daily_comments_digest_email] Erro geral na cron:', err)
  }
})
