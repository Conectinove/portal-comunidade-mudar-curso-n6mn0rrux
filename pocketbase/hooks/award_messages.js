/**
 * award_messages.js
 * Mensagens de comunicação de PREMIAÇÃO.
 *
 * Quando o membro desbloqueia uma conquista (`achievements`), um selo
 * (`badges`) ou um certificado (`certificates`), ele recebe:
 *   1. Parabéns in-app (coleção `notifications`);
 *   2. E-mail transacional de parabéns (PocketBase mailer);
 *   3. WhatsApp — SOMENTE com gate duplo ativo:
 *        - flag global  app_settings.comms_whatsapp_enabled = true
 *        - flag do usuário user_settings.notify_whatsapp = true
 *
 * Envio Suri direto não funciona (404/400); disparo somente via Webhook Customizado /flow/hook (extra_config.custom_webhook_url) e apenas com janela de 24h aberta — não implementar novo fluxo aqui.
 *
 * NOTA JSVM: toda a lógica fica INLINE nos callbacks — o PocketBase executa
 * os callbacks em um pool de VMs separado, onde declarações de top-level não
 * são acessíveis (causaria ReferenceError).
 */

// PocketBase v0.23+: onRecordAfterCreateRequest foi removido — usar onRecordAfterCreateSuccess (pós-commit).

// ------------------------------------------------------------------
// Conquistas (XP, marcos de rotina etc.)
// ------------------------------------------------------------------
onRecordAfterCreateSuccess((e) => {
  const rec = e.record
  try {
    const user = $app.findRecordById('users', rec.getString('user'))
    const label = rec.getString('label') || 'Nova Conquista'
    const xp = rec.getInt('xp_reward') || 0
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
    const userName = user.getString('name') || 'Membro'

    const title = 'Nova conquista desbloqueada! 🏆'
    const body =
      'Você desbloqueou "' +
      label +
      '"' +
      (xp > 0 ? ' e ganhou +' + xp + ' XP' : '') +
      '. Sua constância está te levando mais longe! 💜'

    // 1. Notificação in-app (mesmo padrão de onboarding_complete.js)
    try {
      const notif = new Record($app.findCollectionByNameOrId('notifications'))
      notif.set('user', user.id)
      notif.set('title', title)
      notif.set('body', body)
      notif.set('read', false)
      $app.save(notif)
    } catch (notifErr) {
      console.error('[award_messages] Falha ao criar notificação in-app:', notifErr)
    }

    // 2. E-mail transacional (mesmo padrão de event_attendance.js)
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
          '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 99px; font-weight: 800; font-size: 13px; margin: 20px 0 10px; }' +
          '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 20px 24px; border-top: 1px solid #f1edfb; }' +
          '</style></head><body>' +
          '<div class="card">' +
          '<div class="header">' +
          '<h1>🏆 Parabéns, ' +
          userName.split(' ')[0] +
          '!</h1>' +
          '<p>Comunidade MudarCurso · Transforme sua rotina</p>' +
          '</div>' +
          '<div class="content">' +
          '<p>Olá, <strong>' +
          userName +
          '</strong>!</p>' +
          '<p>' +
          body +
          '</p>' +
          '<div class="box"><strong style="color:#6d28d9;">' +
          title +
          '</strong><br><span style="font-size:13px;color:#5b5175;">Continue assim: cada conquista te deixa mais perto dos seus objetivos.</span></div>' +
          '<div style="text-align: center;">' +
          '<a href="' +
          baseUrl +
          '/comunidade/conquistas" class="btn">Ver minhas Conquistas</a>' +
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
        message.subject = '🏆 Nova conquista: ' + label + ' — Comunidade MudarCurso'
        message.html = htmlBody

        $app.newMailClient().send(message)
      } catch (mailErr) {
        console.error('[award_messages] Falha ao enviar e-mail de premiação:', mailErr)
      }
    }

    // 3. WhatsApp — gate duplo (flag global + opt-in do usuário).
    // Envio Suri direto não funciona (404/400); disparo somente via Webhook Customizado /flow/hook (extra_config.custom_webhook_url) e apenas com janela de 24h aberta — não implementar novo fluxo aqui.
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
      console.warn('[award_messages] Gate de WhatsApp indisponível:', gateErr)
    }

    if (waAllowed) {
      const waIntent = {
        to: (user.getString('phone') || '').trim(),
        name: userName,
        message: title + '\n' + body,
      }
      console.log(
        '[award_messages] Intenção de WhatsApp (via Webhook Customizado /flow/hook):',
        JSON.stringify(waIntent),
      )
    }
  } catch (err) {
    console.error('[award_messages] Erro no hook de achievements:', err)
  }
  e.next()
}, 'achievements')

// ------------------------------------------------------------------
// Selos/Badges
// ------------------------------------------------------------------
onRecordAfterCreateSuccess((e) => {
  const rec = e.record
  try {
    const userId = rec.getString('user')
    if (!userId) {
      e.next()
      return
    }
    const user = $app.findRecordById('users', userId)
    const label = rec.getString('label') || 'Novo Selo'
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
    const userName = user.getString('name') || 'Membro'

    // Creditar XP ao ganhar badge
    try {
      const oldXp = user.getInt('xp_total')
      const badgeXp = 40
      user.set('xp_month', user.getInt('xp_month') + badgeXp)
      user.set('xp_total', oldXp + badgeXp)
      $app.save(user)

      const xpHistCol = $app.findCollectionByNameOrId('xp_history')
      const xpHist = new Record(xpHistCol)
      xpHist.set('user', userId)
      xpHist.set('amount', badgeXp)
      xpHist.set('type', 'badge')
      xpHist.set('description', 'Selo conquistado: ' + label)
      xpHist.set('reference_id', rec.id)
      xpHist.set('balance_before', oldXp)
      xpHist.set('balance_after', oldXp + badgeXp)
      $app.save(xpHist)
    } catch (badgeXpErr) {
      console.warn('[award_messages] Aviso ao creditar XP de badge:', badgeXpErr)
    }

    const title = 'Você ganhou um novo selo! 🎖️'
    const body =
      'O selo "' + label + '" foi adicionado ao seu perfil. Que tal exibi-lo na comunidade? 💜'

    // 1. Notificação in-app
    try {
      const notif = new Record($app.findCollectionByNameOrId('notifications'))
      notif.set('user', user.id)
      notif.set('title', title)
      notif.set('body', body)
      notif.set('read', false)
      $app.save(notif)
    } catch (notifErr) {
      console.error('[award_messages] Falha ao criar notificação in-app (badge):', notifErr)
    }

    // 2. E-mail transacional
    const userEmail = (user.getString('email') || '').trim()
    if (userEmail) {
      try {
        const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
        const senderName = $os.getenv('MAIL_FROM_NAME') || 'Portal MudarCurso.com.br'

        const message = new MailerMessage()
        message.from = { address: senderAddr, name: senderName }
        message.to = [{ address: userEmail, name: userName }]
        message.subject = '🎖️ Novo selo: ' + label + ' — Comunidade MudarCurso'
        message.html =
          '<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(139,92,246,0.12);">' +
          '<div style="background:linear-gradient(135deg,#7c3aed,#ec4899);padding:32px 24px;text-align:center;color:#ffffff;">' +
          '<h1 style="margin:0;font-size:24px;font-weight:900;">🎖️ Novo selo desbloqueado!</h1>' +
          '<p style="margin:6px 0 0;opacity:0.9;font-size:13px;font-weight:600;">Comunidade MudarCurso</p></div>' +
          '<div style="padding:28px 24px;font-size:14px;line-height:1.6;color:#2d264b;">' +
          '<p>Olá, <strong>' +
          userName +
          '</strong>!</p>' +
          '<p>' +
          body +
          '</p>' +
          '<div style="background:#faf5ff;border:1px solid #ede9fe;border-radius:14px;padding:18px;margin:20px 0;"><strong style="color:#6d28d9;">' +
          label +
          '</strong></div>' +
          '<div style="text-align:center;"><a href="' +
          baseUrl +
          '/comunidade/conquistas" style="display:inline-block;background:linear-gradient(135deg,#7c3aed,#ec4899);color:#ffffff !important;text-decoration:none;padding:12px 28px;border-radius:99px;font-weight:800;font-size:13px;">Ver minhas Conquistas</a></div>' +
          '</div>' +
          '<div style="text-align:center;font-size:11px;color:#8c829e;padding:20px 24px;border-top:1px solid #f1edfb;">Enviado com 💜 pela Comunidade MudarCurso</div>' +
          '</div>'

        $app.newMailClient().send(message)
      } catch (mailErr) {
        console.error('[award_messages] Falha ao enviar e-mail de selo:', mailErr)
      }
    }

    // 3. WhatsApp — gate duplo (flag global + opt-in do usuário).
    // Envio Suri direto não funciona (404/400); disparo somente via Webhook Customizado /flow/hook (extra_config.custom_webhook_url) e apenas com janela de 24h aberta — não implementar novo fluxo aqui.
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
      console.warn('[award_messages] Gate de WhatsApp indisponível (badge):', gateErr)
    }

    if (waAllowed) {
      const waIntent = {
        to: (user.getString('phone') || '').trim(),
        name: userName,
        message: title + '\n' + body,
      }
      console.log(
        '[award_messages] Intenção de WhatsApp (via Webhook Customizado /flow/hook):',
        JSON.stringify(waIntent),
      )
    }
  } catch (err) {
    console.error('[award_messages] Erro no hook de badges:', err)
  }
  e.next()
}, 'badges')

// ------------------------------------------------------------------
// Certificados
// ------------------------------------------------------------------
onRecordAfterCreateSuccess((e) => {
  const rec = e.record
  try {
    const user = $app.findRecordById('users', rec.getString('user'))
    const track = rec.getString('track') || 'Trilha'
    const hours = rec.getInt('duration_hours') || 0
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
    const userName = user.getString('name') || 'Membro'

    const title = 'Certificado emitido! 🎓'
    const body =
      'Seu certificado de ' +
      track +
      (hours > 0 ? ' (' + hours + 'h)' : '') +
      ' está disponível! Baixe, comemore e compartilhe essa conquista com a comunidade. 💜'

    // 1. Notificação in-app
    try {
      const notif = new Record($app.findCollectionByNameOrId('notifications'))
      notif.set('user', user.id)
      notif.set('title', title)
      notif.set('body', body)
      notif.set('read', false)
      $app.save(notif)
    } catch (notifErr) {
      console.error('[award_messages] Falha ao criar notificação in-app (certificate):', notifErr)
    }

    // 2. E-mail transacional
    const userEmail = (user.getString('email') || '').trim()
    if (userEmail) {
      try {
        const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
        const senderName = $os.getenv('MAIL_FROM_NAME') || 'Portal MudarCurso.com.br'

        const message = new MailerMessage()
        message.from = { address: senderAddr, name: senderName }
        message.to = [{ address: userEmail, name: userName }]
        message.subject = '🎓 Certificado emitido: ' + track + ' — Comunidade MudarCurso'
        message.html =
          '<div style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:560px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(139,92,246,0.12);">' +
          '<div style="background:linear-gradient(135deg,#7c3aed,#ec4899);padding:32px 24px;text-align:center;color:#ffffff;">' +
          '<h1 style="margin:0;font-size:24px;font-weight:900;">🎓 Certificado emitido!</h1>' +
          '<p style="margin:6px 0 0;opacity:0.9;font-size:13px;font-weight:600;">Comunidade MudarCurso</p></div>' +
          '<div style="padding:28px 24px;font-size:14px;line-height:1.6;color:#2d264b;">' +
          '<p>Olá, <strong>' +
          userName +
          '</strong>!</p>' +
          '<p>' +
          body +
          '</p>' +
          '<div style="background:#faf5ff;border:1px solid #ede9fe;border-radius:14px;padding:18px;margin:20px 0;"><strong style="color:#6d28d9;">' +
          track +
          (hours > 0 ? ' · ' + hours + 'h' : '') +
          '</strong></div>' +
          '<div style="text-align:center;"><a href="' +
          baseUrl +
          '/comunidade/certificados" style="display:inline-block;background:linear-gradient(135deg,#7c3aed,#ec4899);color:#ffffff !important;text-decoration:none;padding:12px 28px;border-radius:99px;font-weight:800;font-size:13px;">Baixar meu Certificado</a></div>' +
          '</div>' +
          '<div style="text-align:center;font-size:11px;color:#8c829e;padding:20px 24px;border-top:1px solid #f1edfb;">Enviado com 💜 pela Comunidade MudarCurso</div>' +
          '</div>'

        $app.newMailClient().send(message)
      } catch (mailErr) {
        console.error('[award_messages] Falha ao enviar e-mail de certificado:', mailErr)
      }
    }

    // 3. WhatsApp — gate duplo (flag global + opt-in do usuário).
    // Envio Suri direto não funciona (404/400); disparo somente via Webhook Customizado /flow/hook (extra_config.custom_webhook_url) e apenas com janela de 24h aberta — não implementar novo fluxo aqui.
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
      console.warn('[award_messages] Gate de WhatsApp indisponível (certificate):', gateErr)
    }

    if (waAllowed) {
      const waIntent = {
        to: (user.getString('phone') || '').trim(),
        name: userName,
        message: title + '\n' + body,
      }
      console.log(
        '[award_messages] Intenção de WhatsApp (via Webhook Customizado /flow/hook):',
        JSON.stringify(waIntent),
      )
    }
  } catch (err) {
    console.error('[award_messages] Erro no hook de certificates:', err)
  }
  e.next()
}, 'certificates')
