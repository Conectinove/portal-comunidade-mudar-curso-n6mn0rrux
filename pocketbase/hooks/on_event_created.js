onRecordAfterCreateSuccess((e) => {
  const event = e.record
  try {
    const eventTitle = event.getString('title')
    const eventType = event.getString('type') || 'Evento'
    const eventDate = event.getString('date')
    const eventDesc = event.getString('description') || ''
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'

    // Obter membros ativos com notificação de evento ligada
    const members = $app.findRecordsByFilter('users', "id != ''", 'created', 100, 0)
    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Comunidade MudarCurso'

    for (const member of members) {
      const email = member.getString('email')
      if (!email) continue

      // Verificar configurações do usuário (se preferiu não receber)
      try {
        const settings = $app.findRecordsByFilter(
          'user_settings',
          'user = "' + member.id + '"',
          'created',
          1,
          0,
        )
        if (settings.length > 0 && settings[0].getBool('notify_events') === false) {
          continue
        }
      } catch (_) {}

      // Notificação in-app
      try {
        const notif = new Record($app.findCollectionByNameOrId('notifications'))
        notif.set('user', member.id)
        notif.set('title', 'Novo evento na comunidade: ' + eventTitle)
        notif.set(
          'body',
          'Um novo ' +
            eventType +
            ' foi agendado. Clique para ver os detalhes e garantir sua vaga!',
        )
        notif.set('read', false)
        $app.save(notif)
      } catch (_) {}

      // Envio de e-mail (com fallback silencioso em caso de falha de SMTP)
      try {
        const htmlBody =
          '<!DOCTYPE html><html><head><meta charset="utf-8">' +
          '<style>' +
          'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
          '.card { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 30px rgba(139, 92, 246, 0.12); }' +
          '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 32px 24px; text-align: center; color: #ffffff; }' +
          '.header h1 { margin: 0; font-size: 24px; font-weight: 900; }' +
          '.header p { margin: 6px 0 0; opacity: 0.9; font-size: 13px; }' +
          '.content { padding: 28px 24px; font-size: 14px; line-height: 1.6; }' +
          '.event-box { background: #faf5ff; border: 1px solid #ede9fe; border-radius: 14px; padding: 18px; margin: 20px 0; }' +
          '.event-title { font-size: 16px; font-weight: 800; color: #6d28d9; margin: 0 0 8px; }' +
          '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 99px; font-weight: 800; font-size: 13px; margin: 20px 0 10px; }' +
          '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 20px 24px; border-top: 1px solid #f1edfb; }' +
          '</style></head><body>' +
          '<div class="card">' +
          '<div class="header">' +
          '<h1>Novo Evento Agendado! 📅</h1>' +
          '<p>Comunidade MudarCurso</p>' +
          '</div>' +
          '<div class="content">' +
          '<p>Olá, <strong>' +
          (member.getString('name') || 'Membro') +
          '</strong>!</p>' +
          '<p>Tem encontro novo marcado na comunidade para acelerar sua jornada de estudos e tirar dúvidas ao vivo:</p>' +
          '<div class="event-box">' +
          '<span style="background: #8b5cf6; color: white; padding: 2px 8px; border-radius: 99px; font-size: 10px; font-weight: 800;">' +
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
          '/comunidade/eventos" class="btn">Ver Detalhes e Participar</a>' +
          '</div>' +
          '</div>' +
          '<div class="footer">' +
          'Você está recebendo este e-mail porque é membro ativo da Comunidade MudarCurso.<br>' +
          'MudarCurso · Foco, Rotina e Resultados · <a href="' +
          baseUrl +
          '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
          '</div>' +
          '</div></body></html>'

        const message = new MailerMessage()
        message.from = { address: senderAddr, name: senderName }
        message.to = [{ address: email, name: member.getString('name') || 'Membro' }]
        message.subject = '📅 Novo ' + eventType + ': ' + eventTitle + ' — Comunidade MudarCurso'
        message.html = htmlBody

        $app.newMailClient().send(message)
      } catch (err) {
        console.error('Falha ao enviar e-mail de novo evento para ' + email + ':', err)
      }
    }
  } catch (outerErr) {
    console.error('Erro geral no hook de novo evento:', outerErr)
  }
  e.next()
}, 'events')
