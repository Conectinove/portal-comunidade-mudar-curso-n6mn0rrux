routerAdd(
  'POST',
  '/backend/v1/events/attendance',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')
    if (!body.event_id) return e.badRequestError('Selecione um evento')

    const event = $app.findRecordById('events', body.event_id)
    const current = event.get('attendees') || []
    const attendees = Array.isArray(current) ? current.slice() : []
    const index = attendees.indexOf(userId)
    let attending = false
    if (index >= 0) {
      attendees.splice(index, 1)
    } else {
      attendees.push(userId)
      attending = true
    }
    event.set('attendees', attendees)
    $app.save(event)

    if (attending) {
      try {
        const user = $app.findRecordById('users', userId)
        const userEmail = user.getString('email')
        const userName = user.getString('name') || 'Membro'
        const eventTitle = event.getString('title')
        const eventDate = event.getString('date')
        const eventType = event.getString('type') || 'Evento'
        const eventDesc = event.getString('description') || ''
        const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'

        // Notificação in-app
        const notif = new Record($app.findCollectionByNameOrId('notifications'))
        notif.set('user', userId)
        notif.set('title', 'Participação confirmada! 🎟️')
        notif.set(
          'body',
          'Você confirmou presença no evento "' + eventTitle + '". Te esperamos lá!',
        )
        notif.set('read', false)
        $app.save(notif)

        // Envio de e-mail de confirmação via PocketBase mailer
        if (userEmail) {
          const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
          const senderName = $os.getenv('MAIL_FROM_NAME') || 'Comunidade MudarCurso'

          const htmlBody =
            '<!DOCTYPE html><html><head><meta charset="utf-8">' +
            '<style>' +
            'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
            '.card { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 30px rgba(139, 92, 246, 0.12); }' +
            '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 32px 24px; text-align: center; color: #ffffff; }' +
            '.header h1 { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; }' +
            '.header p { margin: 6px 0 0; opacity: 0.9; font-size: 13px; font-weight: 600; }' +
            '.content { padding: 28px 24px; font-size: 14px; line-height: 1.6; }' +
            '.event-box { background: #faf5ff; border: 1px solid #ede9fe; border-radius: 14px; padding: 18px; margin: 20px 0; }' +
            '.event-title { font-size: 16px; font-weight: 800; color: #6d28d9; margin: 0 0 8px; }' +
            '.badge { display: inline-block; background: #8b5cf6; color: white; padding: 3px 10px; border-radius: 99px; font-size: 11px; font-weight: 800; text-transform: uppercase; }' +
            '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 99px; font-weight: 800; font-size: 13px; margin: 20px 0 10px; }' +
            '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 20px 24px; border-top: 1px solid #f1edfb; }' +
            '</style></head><body>' +
            '<div class="card">' +
            '<div class="header">' +
            '<h1>Presença Confirmada! 🎟️</h1>' +
            '<p>Comunidade MudarCurso · Transforme sua rotina</p>' +
            '</div>' +
            '<div class="content">' +
            '<p>Olá, <strong>' +
            userName +
            '</strong>!</p>' +
            '<p>Sua participação no evento da Comunidade MudarCurso foi registrada com sucesso. Prepare seu material, seu bloco de notas e venha construir essa mudança com a gente!</p>' +
            '<div class="event-box">' +
            '<span class="badge">' +
            eventType +
            '</span>' +
            '<h3 class="event-title" style="margin-top: 8px;">' +
            eventTitle +
            '</h3>' +
            '<p style="margin: 4px 0; font-size: 13px; color: #5b5175;">📅 Data: ' +
            eventDate +
            '</p>' +
            (eventDesc
              ? '<p style="margin: 8px 0 0; font-size: 12px; color: #7c7295;">' + eventDesc + '</p>'
              : '') +
            '</div>' +
            '<div style="text-align: center;">' +
            '<a href="' +
            baseUrl +
            '/comunidade/eventos" class="btn">Acessar Área de Eventos</a>' +
            '</div>' +
            '</div>' +
            '<div class="footer">' +
            'Enviado com 💜 pela Comunidade MudarCurso · Foco, Rotina e Resultados · <a href="' +
            baseUrl +
            '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
            '</div>' +
            '</div></body></html>'

          const message = new MailerMessage()
          message.from = { address: senderAddr, name: senderName }
          message.to = [{ address: userEmail, name: userName }]
          message.subject = '🎟️ Inscrição confirmada: ' + eventTitle + ' — Comunidade MudarCurso'
          message.html = htmlBody

          $app.newMailClient().send(message)
        }
      } catch (mailErr) {
        console.error('Falha ao enviar e-mail de participação:', mailErr)
      }
    }

    return e.json(200, { attending: attending, attendees: attendees })
  },
  $apis.requireAuth(),
)
