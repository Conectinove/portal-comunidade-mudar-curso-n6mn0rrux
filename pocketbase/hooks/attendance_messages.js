/**
 * attendance_messages.js
 * Mensagens de comunicação de CHAMADA/PRESENÇA.
 *
 * Sempre que um registro em `attendance_records` for criado com status
 * `absent` (falta) ou `late` (atraso), o membro recebe:
 *   1. Notificação in-app (coleção `notifications`);
 *   2. E-mail transacional (PocketBase mailer — mesmo padrão do event_attendance.js);
 *   3. WhatsApp — SOMENTE com gate duplo ativo:
 *        - flag global  app_settings.comms_whatsapp_enabled = true
 *        - flag do usuário user_settings.notify_whatsapp = true
 *
 * Envio Suri direto não funciona (404/400); disparo somente via Webhook Customizado /flow/hook (extra_config.custom_webhook_url) e apenas com janela de 24h aberta — não implementar novo fluxo aqui.
 *
 * Este hook NÃO envia WhatsApp por conta própria: apenas registra a intenção
 * no console para auditoria quando o gate duplo está aberto.
 *
 * NOTA JSVM: toda a lógica fica INLINE no callback — o PocketBase executa os
 * callbacks em um pool de VMs separado, onde declarações de top-level não
 * são acessíveis (causaria ReferenceError).
 */

// PocketBase v0.23+: onRecordAfterCreateRequest foi removido — usar onRecordAfterCreateSuccess (pós-commit).
onRecordAfterCreateSuccess((e) => {
  const record = e.record
  const status = record.getString('status')
  if (status !== 'absent' && status !== 'late') {
    e.next()
    return
  }

  try {
    const user = $app.findRecordById('users', record.getString('user'))
    const classId = record.getString('class')
    let className = 'sua turma'
    try {
      const classRec = $app.findRecordById('course_classes', classId)
      className = classRec.getString('name') || className
    } catch (_) {}

    const dateRaw = record.getString('date') || ''
    const dateLabel = dateRaw ? dateRaw.slice(0, 10).split('-').reverse().join('/') : ''
    const note = record.getString('note') || ''
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
    const firstName = (user.getString('name') || 'Membro').split(' ')[0]

    const isLate = status === 'late'
    const inAppTitle = isLate ? 'Registro de atraso ⏰' : 'Falta registrada na chamada 📋'
    const inAppBody = isLate
      ? 'Olá ' +
        firstName +
        '! Registramos um atraso na turma ' +
        className +
        (dateLabel ? ' em ' + dateLabel : '') +
        '. Sua presença importa: conte com a gente para recuperar o conteúdo. 💜'
      : 'Olá ' +
        firstName +
        '! Registramos sua falta na turma ' +
        className +
        (dateLabel ? ' em ' + dateLabel : '') +
        '. Vamos recuperar o conteúdo juntos? Sua evolução é o que nos move. 💜'

    // ------------------------------------------------------------------
    // 1. Notificação in-app (mesmo padrão de onboarding_complete.js)
    // ------------------------------------------------------------------
    try {
      const notif = new Record($app.findCollectionByNameOrId('notifications'))
      notif.set('user', user.id)
      notif.set('title', inAppTitle)
      notif.set('body', inAppBody + (note ? ' Obs.: ' + note : ''))
      notif.set('read', false)
      $app.save(notif)
    } catch (notifErr) {
      console.error('[attendance_messages] Falha ao criar notificação in-app:', notifErr)
    }

    // ------------------------------------------------------------------
    // 2. E-mail transacional (mesmo padrão de event_attendance.js ~103-109)
    // ------------------------------------------------------------------
    const userEmail = (user.getString('email') || '').trim()
    if (userEmail) {
      try {
        const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
        const senderName = $os.getenv('MAIL_FROM_NAME') || 'Portal MudarCurso.com.br'

        const htmlBody =
          '<!DOCTYPE html><html><head><meta charset="utf-8">' +
          '<style>' +
          'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
          '.card { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 30px rgba(139, 92, 246, 0.12); }' +
          '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 32px 24px; text-align: center; color: #ffffff; }' +
          '.header h1 { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; }' +
          '.header p { margin: 6px 0 0; opacity: 0.9; font-size: 13px; font-weight: 600; }' +
          '.content { padding: 28px 24px; font-size: 14px; line-height: 1.6; }' +
          '.box { background: #faf5ff; border: 1px solid #ede9fe; border-radius: 14px; padding: 18px; margin: 20px 0; }' +
          '.box-title { font-size: 16px; font-weight: 800; color: #6d28d9; margin: 0 0 8px; }' +
          '.badge { display: inline-block; background: #8b5cf6; color: white; padding: 3px 10px; border-radius: 99px; font-size: 11px; font-weight: 800; text-transform: uppercase; }' +
          '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 99px; font-weight: 800; font-size: 13px; margin: 20px 0 10px; }' +
          '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 20px 24px; border-top: 1px solid #f1edfb; }' +
          '</style></head><body>' +
          '<div class="card">' +
          '<div class="header">' +
          '<h1>' +
          (isLate ? 'Registro de atraso ⏰' : 'Falta registrada 📋') +
          '</h1>' +
          '<p>Comunidade MudarCurso · Transforme sua rotina</p>' +
          '</div>' +
          '<div class="content">' +
          '<p>Olá, <strong>' +
          (user.getString('name') || 'Membro') +
          '</strong>!</p>' +
          '<p>' +
          inAppBody +
          '</p>' +
          '<div class="box">' +
          '<span class="badge">' +
          (isLate ? 'Atraso' : 'Falta') +
          '</span>' +
          '<h3 class="box-title" style="margin-top: 8px;">' +
          className +
          '</h3>' +
          (dateLabel
            ? '<p style="margin: 4px 0; font-size: 13px; color: #5b5175;">📅 Data: ' +
              dateLabel +
              '</p>'
            : '') +
          (note
            ? '<p style="margin: 8px 0 0; font-size: 12px; color: #7c7295;">Observação: ' +
              note +
              '</p>'
            : '') +
          '</div>' +
          '<div style="text-align: center;">' +
          '<a href="' +
          baseUrl +
          '/dashboard" class="btn">Acessar minha Central do Aluno</a>' +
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
        message.to = [{ address: userEmail, name: user.getString('name') || 'Membro' }]
        message.subject = isLate
          ? '⏰ Registro de atraso — ' + className + ' · Comunidade MudarCurso'
          : '📋 Falta registrada — ' + className + ' · Comunidade MudarCurso'
        message.html = htmlBody

        $app.newMailClient().send(message)
      } catch (mailErr) {
        console.error('[attendance_messages] Falha ao enviar e-mail de presença:', mailErr)
      }
    }

    // ------------------------------------------------------------------
    // 3. WhatsApp — gate duplo (flag global + opt-in do usuário).
    // Envio Suri direto não funciona (404/400); disparo somente via Webhook Customizado /flow/hook (extra_config.custom_webhook_url) e apenas com janela de 24h aberta — não implementar novo fluxo aqui.
    // ------------------------------------------------------------------
    let waAllowed = false
    try {
      const flag = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
      const globalEnabled = flag ? flag.getBool('value_bool') : false
      let userOptin = false
      try {
        const settings = $app.findFirstRecordByFilter('user_settings', 'user = "{:uid}"', {
          uid: user.id,
        })
        if (settings) {
          userOptin = settings.getBool('notify_whatsapp')
        }
      } catch (_) {}
      waAllowed = globalEnabled && userOptin
    } catch (gateErr) {
      console.warn('[attendance_messages] Gate de WhatsApp indisponível:', gateErr)
    }

    if (waAllowed) {
      const waIntent = {
        to: (user.getString('phone') || '').trim(),
        name: user.getString('name') || 'Membro',
        message: inAppTitle + '\n' + inAppBody,
      }
      console.log(
        '[attendance_messages] Intenção de WhatsApp (via Webhook Customizado /flow/hook):',
        JSON.stringify(waIntent),
      )
    }
  } catch (err) {
    console.error('[attendance_messages] Erro no hook de presença:', err)
  }

  e.next()
}, 'attendance_records')
