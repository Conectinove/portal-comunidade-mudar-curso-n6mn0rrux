onRecordAfterCreateSuccess((e) => {
  const message = e.record
  try {
    const groupId = message.getString('group')
    const authorId = message.getString('author')
    const content = message.getString('content') || ''
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'

    if (!groupId || !authorId || !content) {
      e.next()
      return
    }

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

    const group = $app.findRecordById('groups', groupId)
    const groupName = group ? group.getString('name') : 'Grupo de Estudo'
    const author = $app.findRecordById('users', authorId)
    const authorName = author ? author.getString('name') || 'Alguém' : 'Alguém'

    const members = group.get('members') || []
    const memberIds = Array.isArray(members) ? members : []
    const notifiedIds = {}

    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Comunidade MudarCurso'

    for (const memberId of memberIds) {
      if (memberId === authorId) continue
      if (notifiedIds[memberId]) continue

      let memberUser
      try {
        memberUser = $app.findRecordById('users', memberId)
      } catch (_) {
        continue
      }
      if (!memberUser) continue

      const targetName = (memberUser.getString('name') || '').toLowerCase()
      const targetFirstName = targetName.split(' ')[0]
      const targetEmail = memberUser.getString('email')

      for (const mention of matches) {
        const matched =
          mention === targetFirstName ||
          mention === targetName.replace(/\s+/g, '') ||
          mention === targetName.replace(/\s+/g, '_') ||
          targetName.startsWith(mention)

        if (matched && !notifiedIds[memberId]) {
          notifiedIds[memberId] = true

          // 1. Notificação in-app
          try {
            const notifCol = $app.findCollectionByNameOrId('notifications')
            const notif = new Record(notifCol)
            notif.set('user', memberId)
            notif.set('title', authorName + ' mencionou você no chat do grupo 💬')
            notif.set(
              'body',
              '[' +
                groupName +
                '] "' +
                (content.length > 110 ? content.slice(0, 107) + '...' : content) +
                '"',
            )
            notif.set('read', false)
            $app.save(notif)
          } catch (notifErr) {
            console.error('Falha ao criar notificação de menção no chat do grupo:', notifErr)
          }

          // 2. Envio de e-mail ao mencionado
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
                '.group-badge { display: inline-block; background: #f3e8ff; color: #7e22ce; padding: 4px 12px; border-radius: 99px; font-size: 11px; font-weight: 800; text-transform: uppercase; margin-bottom: 12px; }' +
                '.quote-box { background: #faf5ff; border-left: 4px solid #ec4899; border-radius: 0 14px 14px 0; padding: 16px; margin: 18px 0; font-style: italic; color: #4c1d95; }' +
                '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 99px; font-weight: 800; font-size: 13px; margin: 20px 0 10px; }' +
                '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 20px 24px; border-top: 1px solid #f1edfb; }' +
                '</style></head><body>' +
                '<div class="card">' +
                '<div class="header">' +
                '<h1>Você foi mencionado no grupo! 💬</h1>' +
                '<p style="margin: 6px 0 0; opacity: 0.9; font-size: 13px;">Comunidade MudarCurso</p>' +
                '</div>' +
                '<div class="content">' +
                '<span class="group-badge">Grupo: ' +
                groupName +
                '</span>' +
                '<p>Olá, <strong>' +
                (memberUser.getString('name') || 'Membro') +
                '</strong>!</p>' +
                '<p><strong>' +
                authorName +
                '</strong> mencionou você no chat interno do grupo <strong>' +
                groupName +
                '</strong>:</p>' +
                '<div class="quote-box">“' +
                content +
                '”</div>' +
                '<div style="text-align: center;">' +
                '<a href="' +
                baseUrl +
                '/comunidade/grupos?grupo=' +
                groupId +
                '" class="btn">Abrir Chat do Grupo</a>' +
                '</div>' +
                '</div>' +
                '<div class="footer">' +
                'Comunidade MudarCurso · Apoio mútuo e constância nos estudos.<br>' +
                '<a href="' +
                baseUrl +
                '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
                '</div>' +
                '</div></body></html>'

              const mail = new MailerMessage()
              mail.from = { address: senderAddr, name: senderName }
              mail.to = [{ address: targetEmail, name: memberUser.getString('name') || 'Membro' }]
              mail.subject =
                authorName + ' mencionou você no grupo "' + groupName + '" — Comunidade MudarCurso'
              mail.html = htmlBody

              $app.newMailClient().send(mail)
            } catch (mailErr) {
              console.error('Falha ao enviar e-mail de menção no grupo:', mailErr)
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('Falha no hook on_group_message_mention:', err)
  }
  e.next()
}, 'group_messages')
