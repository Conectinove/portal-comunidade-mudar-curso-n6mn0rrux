onRecordAfterCreateSuccess((e) => {
  const event = e.record
  try {
    const eventId = event.id
    const eventTitle = event.getString('title')
    const eventType = event.getString('type') || 'Evento'
    const eventDate = event.getString('date')
    const eventDesc = event.getString('description') || ''
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Comunidade MudarCurso'

    // Formatar data para exibição amigável
    let dateFormatted = eventDate
    try {
      const d = new Date(eventDate)
      dateFormatted = d.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch (_) {}

    // 1. Identificar quem já participou de eventos anteriores (attendees em outros eventos)
    // Buscamos eventos já existentes excluindo o atual
    const pastEvents = $app.findRecordsByFilter('events', 'id != "' + eventId + '"', '-date', 50, 0)
    const priorAttendeeSet = {}
    for (const pastEv of pastEvents) {
      const attendees = pastEv.getStringSlice('attendees') || []
      for (const attId of attendees) {
        if (attId) {
          priorAttendeeSet[attId] = true
        }
      }
    }

    // 2. Obter usuários ativos da plataforma
    const allUsers = $app.findRecordsByFilter('users', "id != ''", 'created', 500, 0)
    const notifiedEmails = {}

    for (const user of allUsers) {
      const email = user.getString('email')
      if (!email) continue
      // Respeitar usuários desativados
      if (user.getBool('disabled') === true) continue

      // Verificar configurações do usuário
      let canReceiveEventNotif = true
      let canReceiveBroadcast = true

      try {
        const settings = $app.findRecordsByFilter(
          'user_settings',
          'user = "' + user.id + '"',
          'created',
          1,
          0,
        )
        if (settings.length > 0) {
          const userSetting = settings[0]
          // notify_events controla alertas gerais de eventos
          if (userSetting.getBool('notify_events') === false) {
            canReceiveEventNotif = false
          }
          // notify_event_broadcast é o toggle específico de divulgação para quem participou
          // Se o campo existir e for explicitamente false, não recebe divulgação
          if (userSetting.getBool('notify_event_broadcast') === false) {
            canReceiveBroadcast = false
          }
        }
      } catch (_) {}

      // Notificação in-app (se canReceiveEventNotif estiver ativo)
      if (canReceiveEventNotif) {
        try {
          const notif = new Record($app.findCollectionByNameOrId('notifications'))
          notif.set('user', user.id)
          notif.set('title', 'Novo evento na comunidade: ' + eventTitle)
          notif.set(
            'body',
            'Um novo ' +
              eventType +
              ' foi agendado para ' +
              (dateFormatted || eventDate) +
              '. Clique para ver detalhes e participar!',
          )
          notif.set('read', false)
          $app.save(notif)
        } catch (_) {}
      }

      // Envio de e-mail de divulgação automática:
      // Critério: usuário participou de pelo menos 1 evento anterior,
      // não deu opt-out em canReceiveBroadcast e canReceiveEventNotif,
      // e não recebeu e-mail duplicado nesta execução.
      const hasAttendedPast = Boolean(priorAttendeeSet[user.id])

      if (
        hasAttendedPast &&
        canReceiveBroadcast &&
        canReceiveEventNotif &&
        !notifiedEmails[email]
      ) {
        notifiedEmails[email] = true

        try {
          const userName = user.getString('name') || 'Estudante'
          const htmlBody =
            '<!DOCTYPE html><html><head><meta charset="utf-8">' +
            '<style>' +
            'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
            '.card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 34px rgba(139, 92, 246, 0.12); }' +
            '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 36px 24px; text-align: center; color: #ffffff; }' +
            '.header h1 { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; }' +
            '.header p { margin: 8px 0 0; opacity: 0.95; font-size: 13px; font-weight: 600; }' +
            '.content { padding: 30px 24px; font-size: 14px; line-height: 1.6; }' +
            '.badge-invited { display: inline-block; background: #ede9fe; color: #6d28d9; padding: 4px 12px; border-radius: 99px; font-size: 11px; font-weight: 800; margin-bottom: 16px; }' +
            '.event-box { background: linear-gradient(135deg, #faf5ff, #fdf2f8); border: 1px solid #ede9fe; border-radius: 18px; padding: 22px; margin: 20px 0; }' +
            '.event-title { font-size: 18px; font-weight: 900; color: #5b21b6; margin: 8px 0; }' +
            '.event-type { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: white; padding: 3px 10px; border-radius: 99px; font-size: 11px; font-weight: 800; }' +
            '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 99px; font-weight: 800; font-size: 14px; margin: 20px 0 10px; box-shadow: 0 4px 16px rgba(124,58,237,0.3); }' +
            '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 24px; border-top: 1px solid #f1edfb; line-height: 1.6; }' +
            '</style></head><body>' +
            '<div class="card">' +
            '<div class="header">' +
            '<h1>Novo Evento Exclusivo para Você! 📅✨</h1>' +
            '<p>Comunidade MudarCurso · Encontros que transformam sua preparação</p>' +
            '</div>' +
            '<div class="content">' +
            '<span class="badge-invited">🎯 Convite VIP para Participantes Anteriores</span>' +
            '<p>Olá, <strong>' +
            userName +
            '</strong>!</p>' +
            '<p>Como você já participou dos nossos encontros anteriores e sabe o valor de estar junto com a comunidade, preparamos uma nova oportunidade imperdível para tirar dúvidas ao vivo e acelerar seu ritmo:</p>' +
            '<div class="event-box">' +
            '<span class="event-type">' +
            eventType +
            '</span>' +
            '<h3 class="event-title">' +
            eventTitle +
            '</h3>' +
            '<p style="margin: 6px 0; font-size: 14px; color: #4c1d95;"><strong>🗓 Quando:</strong> ' +
            (dateFormatted || eventDate) +
            '</p>' +
            (eventDesc
              ? '<p style="margin: 10px 0 0; font-size: 13px; color: #6b5d84; line-height: 1.5;">' +
                eventDesc +
                '</p>'
              : '') +
            '</div>' +
            '<p>Garanta sua presença antes que as vagas para a sala ao vivo se esgotem:</p>' +
            '<div style="text-align: center;">' +
            '<a href="' +
            baseUrl +
            '/comunidade/eventos" class="btn">Confirmar Presença no Evento</a>' +
            '</div>' +
            '</div>' +
            '<div class="footer">' +
            'Você está recebendo esta divulgação porque confirmou presença em eventos anteriores da Comunidade MudarCurso.<br>' +
            'Para ajustar suas preferências de e-mail, visite <a href="' +
            baseUrl +
            '/comunidade/configuracoes#preferencias" style="color:#7c3aed;text-decoration:none;">Configurações &gt; Preferências</a>.<br><br>' +
            'Comunidade MudarCurso · Foco, Rotina e Resultados · <a href="' +
            baseUrl +
            '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
            '</div>' +
            '</div></body></html>'

          const message = new MailerMessage()
          message.from = { address: senderAddr, name: senderName }
          message.to = [{ address: email, name: userName }]
          message.subject =
            '📅 Convite: ' + eventType + ' — ' + eventTitle + ' (Comunidade MudarCurso)'
          message.html = htmlBody

          $app.newMailClient().send(message)
        } catch (mailErr) {
          console.error(
            'Falha ao enviar divulgação de evento para participante ' + email + ':',
            mailErr,
          )
        }
      }
    }
  } catch (outerErr) {
    console.error('Erro geral no hook de divulgação de evento:', outerErr)
  }
  e.next()
}, 'events')
