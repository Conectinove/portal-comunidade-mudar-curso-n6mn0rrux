onRecordAfterCreateSuccess((e) => {
  const invite = e.record
  try {
    const status = invite.getString('status')
    const groupId = invite.getString('group')
    const inviterId = invite.getString('inviter')
    const inviteeId = invite.getString('invitee')

    if (!groupId || !inviteeId) {
      e.next()
      return
    }

    if (status === 'pending') {
      let group
      let inviter
      let invitee
      try {
        group = $app.findRecordById('groups', groupId)
        invitee = $app.findRecordById('users', inviteeId)
        if (inviterId) {
          inviter = $app.findRecordById('users', inviterId)
        }
      } catch (_) {
        e.next()
        return
      }

      const inviterName = inviter ? inviter.getString('name') || 'Um colega' : 'Um colega'
      const groupName = group ? group.getString('name') : 'Grupo de Estudo'

      // 1. Notificação in-app
      const notifCol = $app.findCollectionByNameOrId('notifications')
      const notif = new Record(notifCol)
      notif.set('user', inviteeId)
      notif.set('title', '🔒 Convite para Grupo Privado')
      notif.set(
        'body',
        inviterName +
          ' convidou você para o grupo exclusivo "' +
          groupName +
          '". Acesse a página de Grupos para aceitar!',
      )
      notif.set('read', false)
      $app.save(notif)

      // 1.1 Enviar notificação WhatsApp via WATI (se o convidado tiver celular e opt-in ativo)
      try {
        let inviteePhone = invitee.getString('phone') || ''
        let notifyWhatsapp = false
        try {
          const userSettingsList = $app.findRecordsByFilter(
            'user_settings',
            'user = "' + inviteeId + '"',
            'created',
            1,
            0,
          )
          if (userSettingsList.length > 0) {
            notifyWhatsapp = userSettingsList[0].getBool('notify_whatsapp') === true
          }
        } catch (_) {}

        if (notifyWhatsapp && inviteePhone) {
          let cleanPhone = inviteePhone.replace(/\D/g, '')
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
              const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'

              const waText =
                '🔒 *Convite MudarCurso:* Olá, ' +
                (invitee.getString('name') || 'Membro') +
                '! ' +
                inviterName +
                ' convidou você para o grupo exclusivo "' +
                groupName +
                '". Acesse para aceitar: ' +
                baseUrl +
                '/comunidade/grupos'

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
        console.warn('Aviso: falha resiliente no envio de WhatsApp do convite de grupo:', waErr)
      }

      // 2. Disparo de e-mail ao convidado
      const inviteeEmail = invitee.getString('email')
      if (inviteeEmail) {
        try {
          const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
          const senderName = $os.getenv('MAIL_FROM_NAME') || 'Comunidade MudarCurso'
          const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'

          const htmlBody =
            '<!DOCTYPE html><html><head><meta charset="utf-8">' +
            '<style>' +
            'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
            '.card { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 30px rgba(139, 92, 246, 0.12); }' +
            '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 32px 24px; text-align: center; color: #ffffff; }' +
            '.header h1 { margin: 0; font-size: 24px; font-weight: 900; }' +
            '.content { padding: 28px 24px; font-size: 14px; line-height: 1.6; }' +
            '.group-box { background: #faf5ff; border: 1px solid #e9d5ff; border-radius: 14px; padding: 18px; margin: 18px 0; color: #4c1d95; }' +
            '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 12px 28px; border-radius: 99px; font-weight: 800; font-size: 13px; margin: 20px 0 10px; }' +
            '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 20px 24px; border-top: 1px solid #f1edfb; }' +
            '</style></head><body>' +
            '<div class="card">' +
            '<div class="header">' +
            '<h1>Convite para Grupo Privado 🔒</h1>' +
            '<p style="margin: 6px 0 0; opacity: 0.9; font-size: 13px;">Comunidade MudarCurso</p>' +
            '</div>' +
            '<div class="content">' +
            '<p>Olá, <strong>' +
            (invitee.getString('name') || 'Membro') +
            '</strong>!</p>' +
            '<p><strong>' +
            inviterName +
            '</strong> convidou você para participar do grupo de estudos privado:</p>' +
            '<div class="group-box">' +
            '<h3 style="margin: 0 0 8px 0; font-size: 16px; color: #7c3aed;">' +
            groupName +
            '</h3>' +
            '<p style="margin: 0; font-size: 13px; color: #6b21a8;">' +
            (group ? group.getString('description') || 'Grupo de estudos exclusivo.' : '') +
            '</p>' +
            '</div>' +
            '<div style="text-align: center;">' +
            '<a href="' +
            baseUrl +
            '/comunidade/grupos" class="btn">Visualizar e Aceitar Convite</a>' +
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
          message.to = [{ address: inviteeEmail, name: invitee.getString('name') || 'Membro' }]
          message.subject =
            inviterName +
            ' convidou você para o grupo privado "' +
            groupName +
            '" — Comunidade MudarCurso'
          message.html = htmlBody

          $app.newMailClient().send(message)
        } catch (mailErr) {
          console.error('Falha ao enviar e-mail de convite de grupo:', mailErr)
        }
      }
    }
  } catch (err) {
    console.error('Falha no hook de criação de group_invite:', err)
  }
  e.next()
}, 'group_invites')
