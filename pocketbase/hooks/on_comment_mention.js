onRecordAfterCreateSuccess((e) => {
  const comment = e.record
  try {
    const authorId = comment.getString('author')
    const content = comment.getString('content') || ''
    const postId = comment.getString('post')
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'

    // 1. Notificar autor do post sobre o novo comentário (incluindo card de certificado)
    try {
      const post = $app.findRecordById('posts', postId)
      const postAuthorId = post.getString('author')
      const postType = post.getString('post_type') || 'regular'

      if (postAuthorId && postAuthorId !== authorId) {
        let allowComments = true
        try {
          const prefsList = $app.findRecordsByFilter(
            'user_notification_prefs',
            'user = "' + postAuthorId + '"',
            'created',
            1,
            0,
          )
          if (prefsList.length > 0) {
            const prefRec = prefsList[0]
            const val = prefRec.get('comments_on_my_posts')
            if (val === false) {
              allowComments = false
            }

            // Checar se as notificações estão pausadas temporariamente
            const pausedUntilStr = prefRec.getString('comments_paused_until')
            if (pausedUntilStr) {
              const pauseDate = new Date(pausedUntilStr)
              if (pauseDate.getTime() > Date.now()) {
                allowComments = false
              }
            }

            // Checar se o post específico está silenciado
            const mutedPostsRaw = prefRec.get('muted_posts')
            let mutedList = []
            if (Array.isArray(mutedPostsRaw)) {
              mutedList = mutedPostsRaw
            } else if (typeof mutedPostsRaw === 'string' && mutedPostsRaw.trim()) {
              try {
                mutedList = JSON.parse(mutedPostsRaw)
              } catch (_) {}
            }
            if (mutedList.indexOf(postId) !== -1) {
              allowComments = false
            }
          }
        } catch (_) {}

        if (allowComments) {
          const commentAuthor = $app.findRecordById('users', authorId)
          const commentAuthorName = commentAuthor.getString('name') || 'Alguém'
          const notif = new Record($app.findCollectionByNameOrId('notifications'))
          notif.set('user', postAuthorId)

          if (postType === 'certificate') {
            notif.set('title', 'Comentaram no seu certificado! 🎓💬')
            notif.set(
              'body',
              commentAuthorName +
                ' comentou em comemoração ao seu certificado: "' +
                (content.length > 90 ? content.slice(0, 87) + '...' : content) +
                '"',
            )
          } else {
            notif.set('title', commentAuthorName + ' comentou na sua publicação 💬')
            notif.set(
              'body',
              '"' + (content.length > 100 ? content.slice(0, 97) + '...' : content) + '"',
            )
          }
          notif.set('read', false)
          $app.save(notif)
        }
      }
    } catch (postAuthorErr) {
      console.error('Falha ao notificar autor do post:', postAuthorErr)
    }

    // 2. Menções (@nome) em comentários
    const mentionRegex = /@([a-zA-Z0-9À-ÿ_.-]+)/g
    const matches = []
    let match
    while ((match = mentionRegex.exec(content)) !== null) {
      if (match[1]) matches.push(match[1].toLowerCase())
    }

    if (matches.length === 0) {
      e.next()
      return
    }

    const author = $app.findRecordById('users', authorId)
    const authorName = author.getString('name') || 'Alguém'
    const allUsers = $app.findRecordsByFilter('users', "id != ''", 'created', 200, 0)
    const notifiedIds = {}

    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Portal MudarCurso.com.br'

    for (const mention of matches) {
      for (const targetUser of allUsers) {
        if (targetUser.id === authorId) continue
        if (notifiedIds[targetUser.id]) continue

        const targetName = (targetUser.getString('name') || '').toLowerCase()
        const targetFirstName = targetName.split(' ')[0]
        const targetEmail = targetUser.getString('email')

        const matched =
          mention === targetFirstName ||
          mention === targetName.replace(/\s+/g, '') ||
          mention === targetName.replace(/\s+/g, '_') ||
          targetName.startsWith(mention)

        if (matched) {
          notifiedIds[targetUser.id] = true

          // Notificação in-app
          try {
            const notif = new Record($app.findCollectionByNameOrId('notifications'))
            notif.set('user', targetUser.id)
            notif.set('title', authorName + ' mencionou você em um comentário 💬')
            notif.set(
              'body',
              '"' + (content.length > 120 ? content.slice(0, 117) + '...' : content) + '"',
            )
            notif.set('read', false)
            $app.save(notif)
          } catch (notifErr) {
            console.error('Falha ao criar notificação in-app de menção em comentário:', notifErr)
          }

          // Envio de e-mail ao mencionado
          if (targetEmail) {
            try {
              const htmlBody =
                '<!DOCTYPE html><html><head><meta charset="utf-8">' +
                '<style>' +
                'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
                '.card { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 30px rgba(139, 92, 246, 0.12); }' +
                '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 32px 24px; text-align: center; color: #ffffff; }' +
                '.header h1 { margin: 0; font-size: 24px; font-weight: 900; }' +
                '.content { padding: 28px 24px; font-size: 14px; line-height: 1.6; }' +
                '.quote-box { background: #faf5ff; border-left: 4px solid #ec4899; border-radius: 0 14px 14px 0; padding: 16px; margin: 18px 0; font-style: italic; color: #4c1d95; }' +
                '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 99px; font-weight: 800; font-size: 13px; margin: 20px 0 10px; }' +
                '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 20px 24px; border-top: 1px solid #f1edfb; }' +
                '</style></head><body>' +
                '<div class="card">' +
                '<div class="header">' +
                '<h1>Nova menção em comentário! 💬</h1>' +
                '<p style="margin: 6px 0 0; opacity: 0.9; font-size: 13px;">Comunidade MudarCurso</p>' +
                '</div>' +
                '<div class="content">' +
                '<p>Olá, <strong>' +
                (targetUser.getString('name') || 'Membro') +
                '</strong>!</p>' +
                '<p><strong>' +
                authorName +
                '</strong> mencionou você em uma conversa no Feed:</p>' +
                '<div class="quote-box">“' +
                content +
                '”</div>' +
                '<div style="text-align: center;">' +
                '<a href="' +
                baseUrl +
                '/comunidade/feed" class="btn">Abrir Discussão no Feed</a>' +
                '</div>' +
                '</div>' +
                '<div class="footer">' +
                'Comunidade MudarCurso · Transforme sua rotina e mude seu rumo.<br>' +
                '<a href="' +
                baseUrl +
                '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
                '</div>' +
                '</div></body></html>'

              const message = new MailerMessage()
              message.from = { address: senderAddr, name: senderName }
              message.to = [
                { address: targetEmail, name: targetUser.getString('name') || 'Membro' },
              ]
              message.subject =
                authorName + ' mencionou você em um comentário — Comunidade MudarCurso'
              message.html = htmlBody

              $app.newMailClient().send(message)
            } catch (err) {
              console.error('Falha ao enviar e-mail de menção em comentário:', err)
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('Falha no hook de menção de comentário:', err)
  }
  e.next()
}, 'comments')
