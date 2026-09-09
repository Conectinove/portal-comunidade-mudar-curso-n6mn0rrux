onRecordAfterCreateSuccess((e) => {
  const friendship = e.record
  try {
    const status = friendship.getString('status')
    const requesterId = friendship.getString('requester')
    const targetId = friendship.getString('target')

    if (!requesterId || !targetId) {
      e.next()
      return
    }

    if (status === 'pending') {
      let requester
      try {
        requester = $app.findRecordById('users', requesterId)
      } catch (_) {
        e.next()
        return
      }

      const requesterName = requester.getString('name') || 'Um colega'
      const notifCol = $app.findCollectionByNameOrId('notifications')
      const notif = new Record(notifCol)
      notif.set('user', targetId)
      notif.set('title', '🤝 Novo Pedido de Conexão')
      notif.set(
        'body',
        requesterName +
          ' enviou uma solicitação de amizade! Acesse a aba Amigos & Duelo de XP para responder.',
      )
      notif.set('read', false)
      $app.save(notif)

      // Notificação via WhatsApp via WATI (se o destinatário tiver celular e opt-in ativo)
      try {
        let targetUser = null
        try {
          targetUser = $app.findRecordById('users', targetId)
        } catch (_) {}

        if (targetUser) {
          let targetPhone = targetUser.getString('phone') || ''
          let notifyWhatsapp = false
          try {
            const userSettingsList = $app.findRecordsByFilter(
              'user_settings',
              'user = "' + targetId + '"',
              'created',
              1,
              0,
            )
            if (userSettingsList.length > 0) {
              notifyWhatsapp = userSettingsList[0].getBool('notify_whatsapp') === true
            }
          } catch (_) {}

          if (notifyWhatsapp && targetPhone) {
            let cleanPhone = targetPhone.replace(/\D/g, '')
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
                  '🤝 *MudarCurso:* Olá, ' +
                  (targetUser.getString('name') || 'Membro') +
                  '! ' +
                  requesterName +
                  ' enviou um pedido de amizade e duelo de XP para você. Venha responder no portal: ' +
                  baseUrl +
                  '/comunidade/membros'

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
        }
      } catch (waErr) {
        console.warn('Aviso: falha resiliente no envio de WhatsApp de convite de amizade:', waErr)
      }
    }
  } catch (err) {
    console.error('Falha no hook de criação de friendship:', err)
  }
  e.next()
}, 'friendships')
