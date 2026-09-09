// Cron job periódico (a cada 30 minutos) para enviar lembrete de eventos
// que acontecem nas próximas ~24h para os participantes que confirmaram presença.
// Deduplicado via coleção 'event_reminders' e respeitando 'notify_event_reminder_24h' e contas desativadas.
cronAdd('community-event-24h-reminder', '*/30 * * * *', () => {
  try {
    const now = new Date()
    const nowMs = now.getTime()
    // Janela de busca: eventos entre agora e as próximas 26h (cobre folga caso o evento comece daqui a 24h)
    const minDateIso = now.toISOString()
    const maxDateIso = new Date(nowMs + 26 * 60 * 60 * 1000).toISOString()

    const upcomingEvents = $app.findRecordsByFilter(
      'events',
      'date >= "' + minDateIso + '" && date <= "' + maxDateIso + '"',
      'date',
      100,
      0,
    )

    if (upcomingEvents.length === 0) {
      return
    }

    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Comunidade MudarCurso'
    const remindersCol = $app.findCollectionByNameOrId('event_reminders')
    const notifCol = $app.findCollectionByNameOrId('notifications')

    for (const ev of upcomingEvents) {
      const eventDateStr = ev.getString('date')
      if (!eventDateStr) continue

      const eventTimeMs = new Date(eventDateStr).getTime()
      const diffHours = (eventTimeMs - nowMs) / (1000 * 60 * 60)

      // Queremos avisar quando faltam entre 0 e 25 horas para o evento começar
      if (diffHours < 0 || diffHours > 25) {
        continue
      }

      const attendees = ev.getStringSlice('attendees') || []
      if (attendees.length === 0) continue

      const eventTitle = ev.getString('title')
      const eventType = ev.getString('type') || 'Evento'
      const eventDesc = ev.getString('description') || ''

      // Formatar data em português do Brasil e fuso de Brasília
      let dateFormatted = eventDateStr
      try {
        const d = new Date(eventDateStr)
        dateFormatted = d.toLocaleDateString('pt-BR', {
          timeZone: 'America/Sao_Paulo',
          weekday: 'long',
          day: '2-digit',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      } catch (_) {}

      // Para cada participante confirmado
      for (const userId of attendees) {
        if (!userId) continue

        // 1. Verificar se lembrete já foi enviado para este evento e usuário (Deduplicação garantida)
        try {
          const existingReminders = $app.findRecordsByFilter(
            'event_reminders',
            'event = "' + ev.id + '" && user = "' + userId + '"',
            'created',
            1,
            0,
          )
          if (existingReminders.length > 0) {
            continue // Já enviado anteriormente
          }
        } catch (_) {}

        // 2. Buscar usuário
        let user = null
        try {
          user = $app.findRecordById('users', userId)
        } catch (_) {
          continue
        }

        if (!user) continue
        if (user.getBool('disabled') === true) continue

        const email = user.getString('email')
        if (!email) continue

        // 3. Verificar preferências do usuário (notify_event_reminder_24h e notify_events)
        let canReceiveReminder = true
        try {
          const settings = $app.findRecordsByFilter(
            'user_settings',
            'user = "' + userId + '"',
            'created',
            1,
            0,
          )
          if (settings.length > 0) {
            const s = settings[0]
            if (s.getBool('notify_events') === false) {
              canReceiveReminder = false
            }
            if (s.getBool('notify_event_reminder_24h') === false) {
              canReceiveReminder = false
            }
          }
        } catch (_) {}

        if (!canReceiveReminder) continue

        const userName = user.getString('name') || 'Estudante'

        // 4. Gravar registro em 'event_reminders' para evitar qualquer duplicidade futura
        try {
          const reminderRec = new Record(remindersCol)
          reminderRec.set('event', ev.id)
          reminderRec.set('user', userId)
          reminderRec.set('sent_at', new Date().toISOString())
          reminderRec.set('channel', 'email')
          $app.save(reminderRec)
        } catch (saveRecErr) {
          console.warn('Registro de reminder duplicado ou impedido:', saveRecErr)
          continue
        }

        // 5. In-App Notification
        try {
          const notif = new Record(notifCol)
          notif.set('user', userId)
          notif.set('title', '⏰ Lembrete: Seu evento começa em breve!')
          notif.set(
            'body',
            'O evento "' +
              eventTitle +
              '" está marcado para ' +
              dateFormatted +
              '. Sua vaga está confirmada!',
          )
          notif.set('read', false)
          $app.save(notif)
        } catch (_) {}

        // 5.1 Enviar notificação WhatsApp via WATI (se o usuário tiver celular e opt-in ativo)
        try {
          let userPhone = user.getString('phone') || ''
          let notifyWhatsapp = false
          try {
            const userSettingsList = $app.findRecordsByFilter(
              'user_settings',
              'user = "' + userId + '"',
              'created',
              1,
              0,
            )
            if (userSettingsList.length > 0) {
              notifyWhatsapp = userSettingsList[0].getBool('notify_whatsapp') === true
            }
          } catch (_) {}

          if (notifyWhatsapp && userPhone) {
            let cleanPhone = userPhone.replace(/\D/g, '')
            if (cleanPhone.length === 10 || cleanPhone.length === 11) {
              cleanPhone = '55' + cleanPhone
            }

            if (cleanPhone.length >= 12) {
              let watiEndpoint = ($os.getenv('WATI_ENDPOINT') || '').trim()
              let watiToken = (
                $os.getenv('WATI_ACCESS_TOKEN') ||
                $os.getenv('WHATSAPP_TOKEN') ||
                ''
              ).trim()

              try {
                const watiConfigs = $app.findRecordsByFilter(
                  'whatsapp_config',
                  "id != ''",
                  'key',
                  10,
                  0,
                )
                for (const wc of watiConfigs) {
                  const k = wc.getString('key')
                  const v = wc.getString('value')
                  if (k === 'endpoint' && !watiEndpoint) watiEndpoint = v.trim()
                  if (k === 'access_token' && !watiToken) watiToken = v.trim()
                }
              } catch (_) {}

              if (watiEndpoint && watiToken) {
                if (watiEndpoint.endsWith('/')) watiEndpoint = watiEndpoint.slice(0, -1)
                let rawToken = String(watiToken).trim()
                if (rawToken.toLowerCase().startsWith('bearer ')) {
                  rawToken = rawToken.slice(7).trim()
                }
                const authHdr = 'Bearer ' + rawToken

                const waText =
                  '⏰ *Lembrete MudarCurso:* Olá, ' +
                  userName +
                  '! O evento "' +
                  eventTitle +
                  '" começa nas próximas 24h (' +
                  dateFormatted +
                  '). Prepare suas anotações e participe: ' +
                  baseUrl +
                  '/comunidade/eventos'

                $http.send({
                  url:
                    watiEndpoint +
                    '/api/v1/sendSessionMessage/' +
                    cleanPhone +
                    '?messageText=' +
                    encodeURIComponent(waText),
                  method: 'POST',
                  headers: {
                    Authorization: authHdr,
                    accept: '*/*',
                  },
                  timeout: 10,
                })
              }
            }
          }
        } catch (waErr) {
          console.warn('Aviso: falha resiliente no envio de WhatsApp do lembrete de evento:', waErr)
        }

        // 6. Enviar e-mail com branding oficial Planner 360
        try {
          const htmlBody =
            '<!DOCTYPE html><html><head><meta charset="utf-8">' +
            '<style>' +
            'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
            '.card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 34px rgba(139, 92, 246, 0.14); }' +
            '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 36px 24px; text-align: center; color: #ffffff; }' +
            '.header-badge { display: inline-block; background: rgba(255, 255, 255, 0.22); color: #ffffff; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; padding: 4px 14px; border-radius: 99px; margin-bottom: 10px; }' +
            '.header h1 { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; }' +
            '.header p { margin: 8px 0 0; opacity: 0.95; font-size: 13px; font-weight: 600; }' +
            '.content { padding: 30px 24px; font-size: 14px; line-height: 1.6; }' +
            '.event-box { background: linear-gradient(135deg, #faf5ff, #fdf2f8); border: 1px solid #ede9fe; border-radius: 20px; padding: 22px; margin: 20px 0; }' +
            '.event-tag { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: white; padding: 4px 12px; border-radius: 99px; font-size: 11px; font-weight: 800; }' +
            '.event-title { font-size: 19px; font-weight: 900; color: #4c1d95; margin: 10px 0 6px; }' +
            '.event-date { font-size: 14px; font-weight: 800; color: #7c3aed; margin: 6px 0; }' +
            '.event-desc { font-size: 13px; color: #6b5d84; line-height: 1.5; margin: 10px 0 0; }' +
            '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 99px; font-weight: 800; font-size: 14px; margin: 16px 0 10px; box-shadow: 0 4px 16px rgba(124,58,237,0.3); }' +
            '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 24px; border-top: 1px solid #f1edfb; line-height: 1.6; }' +
            '</style></head><body>' +
            '<div class="card">' +
            '<div class="header">' +
            '<span class="header-badge">⏰ Lembrete de 24 Horas</span>' +
            '<h1>Seu evento começa em breve! 📅✨</h1>' +
            '<p>Comunidade MudarCurso · Foco, Rotina e Resultados</p>' +
            '</div>' +
            '<div class="content">' +
            '<p>Olá, <strong>' +
            userName +
            '</strong>!</p>' +
            '<p>Passando para lembrar que você confirmou presença e o seu evento acontece nas <strong>próximas 24 horas</strong>. Prepare suas dúvidas, seu caderno de estudos e confira os detalhes:</p>' +
            '<div class="event-box">' +
            '<span class="event-tag">' +
            eventType +
            '</span>' +
            '<h3 class="event-title">' +
            eventTitle +
            '</h3>' +
            '<p class="event-date">🗓 Quando: ' +
            dateFormatted +
            ' (Horário de Brasília)</p>' +
            (eventDesc ? '<p class="event-desc">' + eventDesc + '</p>' : '') +
            '</div>' +
            '<p>Acesse a página de Eventos para verificar a sala ao vivo, links de transmissão e interagir com outros participantes:</p>' +
            '<div style="text-align: center;">' +
            '<a href="' +
            baseUrl +
            '/comunidade/eventos" class="btn">Acessar Página de Eventos</a>' +
            '</div>' +
            '</div>' +
            '<div class="footer">' +
            'Você está recebendo este lembrete porque confirmou presença no evento "' +
            eventTitle +
            '".<br>' +
            'Para ajustar preferências de notificações e lembretes de eventos, acesse <a href="' +
            baseUrl +
            '/comunidade/configuracoes#preferencias" style="color:#7c3aed;text-decoration:none;">Configurações &gt; Preferências</a>.<br><br>' +
            'Comunidade MudarCurso · Transforme sua preparação · <a href="' +
            baseUrl +
            '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
            '</div>' +
            '</div></body></html>'

          const mailMsg = new MailerMessage()
          mailMsg.from = { address: senderAddr, name: senderName }
          mailMsg.to = [{ address: email, name: userName }]
          mailMsg.subject =
            '⏰ Lembrete: ' + eventTitle + ' acontece nas próximas 24h! (Comunidade MudarCurso)'
          mailMsg.html = htmlBody

          $app.newMailClient().send(mailMsg)
        } catch (emailErr) {
          console.error(
            'Falha ao enviar e-mail de lembrete de 24h do evento para ' + email + ':',
            emailErr,
          )
        }
      }
    }
  } catch (outerErr) {
    console.error('Erro geral no cron community-event-24h-reminder:', outerErr)
  }
})
