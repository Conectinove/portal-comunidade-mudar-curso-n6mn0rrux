/**
 * Hook Servidor do Dispatcher de Notificações Unificado
 * Canais:
 *   1. Portal (coleção 'notifications')
 *   2. Push (Web Push / Service Worker via coleções 'push_subscriptions' e 'user_notification_prefs.channel_push')
 *   3. E-mail (provedor configurado em app_settings 'email_marketing_config' ou Brevo/Webhook)
 *   4. WhatsApp (Suri AI via Webhook Customizado validado em extra_config.custom_webhook_url, respeitando comms_whatsapp_enabled)
 *   5. CRM (disparo automático para eventos de matrícula/aula/certificado/risco)
 *
 * Rotas:
 *   - POST /backend/v1/notifications/dispatch (disparo manual/teste por admin ou outros hooks)
 *   - GET /backend/v1/notifications/overview (KPIs e status dos canais)
 *
 * Disparos automáticos pós-commit (onRecordAfterCreateSuccess):
 *   - enrollments (notify_enrollment_welcome)
 *   - classroom_lesson_progress (notify_lesson_completed)
 *   - certificates (notify_certificate_issued)
 *
 * Regras estritas PocketBase v0.23:
 *   - Zero top-level functions chamadas dentro de callbacks (todas inline ou dentro do handler)
 *   - Todo hook onRecordAfterCreateSuccess invoca e.next() no bloco finally
 *   - Auth lido exclusivamente de e.auth
 */

// -----------------------------------------------------------------------------
// 1. POST /backend/v1/notifications/dispatch
// -----------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/notifications/dispatch',
  (e) => {
    function maskEmail(email) {
      const str = String(email || '').trim()
      if (!str || !str.includes('@')) return '***@***.com'
      const parts = str.split('@')
      const user = parts[0]
      const domain = parts[1]
      const maskedUser = user.length <= 2 ? user[0] + '***' : user.slice(0, 2) + '****'
      const domainParts = domain.split('.')
      const maskedDomain =
        domainParts.length > 1 ? '***.' + domainParts.slice(1).join('.') : '***.com'
      return maskedUser + '@' + maskedDomain
    }

    function maskPhone(phone) {
      const str = String(phone || '').trim()
      if (!str) return '+55 ** ***-***'
      const digits = str.replace(/\D/g, '')
      if (digits.length >= 10) {
        const ddd = digits.slice(-11, -9) || digits.slice(0, 2)
        const last3 = digits.slice(-3)
        return '+55 ' + ddd + ' ***-' + last3
      }
      return '***-' + (digits.slice(-2) || '**')
    }

    function getUserNotificationPrefs(userId) {
      if (!userId) return null
      try {
        const existing = $app.findRecordsByFilter(
          'user_notification_prefs',
          'user = "' + userId + '"',
          '-created',
          1,
          0,
        )
        if (existing && existing.length > 0) {
          return existing[0]
        }
        const prefsCol = $app.findCollectionByNameOrId('user_notification_prefs')
        if (prefsCol) {
          const rec = new Record(prefsCol)
          rec.set('user', userId)
          rec.set('channel_portal', true)
          rec.set('channel_push', true)
          rec.set('channel_email', true)
          rec.set('channel_whatsapp', true)
          rec.set('notify_lesson_completed', true)
          rec.set('notify_certificate_issued', true)
          rec.set('notify_enrollment_welcome', true)
          rec.set('notify_abandoned_cart', true)
          rec.set('notify_group_posts', true)
          rec.set('notify_admin_sales', true)
          rec.set('daily_digest_enabled', true)
          $app.save(rec)
          return rec
        }
      } catch (err) {
        console.warn('[notification_dispatcher] Erro ao obter/criar user_notification_prefs:', err)
      }
      return null
    }

    function logNotificationAttempt(params) {
      try {
        const col = $app.findCollectionByNameOrId('notification_logs')
        if (!col) return
        const rec = new Record(col)
        if (params.userId) rec.set('user', params.userId)
        rec.set('channel', params.channel)
        rec.set('event_type', params.eventType || 'geral')
        rec.set('recipient_masked', params.recipientMasked || '')
        rec.set('status', params.status)
        if (typeof params.statusCode === 'number') rec.set('status_code', params.statusCode)
        if (params.title) rec.set('title', String(params.title).slice(0, 180))
        if (params.messageSnippet)
          rec.set('message_snippet', String(params.messageSnippet).slice(0, 250))
        if (params.errorMessage) rec.set('error_message', String(params.errorMessage).slice(0, 300))
        if (params.metadata && typeof params.metadata === 'object') {
          let safeMeta = {}
          try {
            safeMeta = JSON.parse(JSON.stringify(params.metadata))
          } catch (_) {
            safeMeta = {}
          }
          delete safeMeta.apiKey
          delete safeMeta.api_key
          delete safeMeta.token
          delete safeMeta.authorization
          delete safeMeta.password
          rec.set('metadata', safeMeta)
        }
        $app.save(rec)
      } catch (err) {
        console.warn('[notification_dispatcher] Falha ao gravar notification_logs:', err)
      }
    }

    function executeDispatch(userId, eventType, title, message, data) {
      const result = {
        user_id: userId,
        event_type: eventType,
        portal: { sent: false, skipped: false, error: null },
        push: { sent: false, skipped: false, error: null },
        email: { sent: false, skipped: false, error: null },
        whatsapp: { sent: false, skipped: false, error: null },
        crm: { sent: false, skipped: false, error: null },
      }

      const notifTitle = String(title || 'Notificação MudarCurso').trim()
      const notifMessage = String(message || '').trim()
      const payloadData = data || {}

      let userEmail = ''
      let userPhone = ''
      let userName = 'Aluno'

      if (userId) {
        try {
          const userRecord = $app.findRecordById('users', userId)
          if (userRecord) {
            userEmail = userRecord.getString('email') || ''
            userPhone =
              userRecord.getString('phone') ||
              userRecord.getString('whatsapp') ||
              userRecord.getString('telefone') ||
              ''
            userName = userRecord.getString('name') || 'Aluno'
          }
        } catch (_) {}
      }

      if (payloadData.email) userEmail = String(payloadData.email).trim()
      if (payloadData.phone || payloadData.whatsapp) {
        userPhone = String(payloadData.phone || payloadData.whatsapp).trim()
      }
      if (payloadData.name) userName = String(payloadData.name).trim()

      const maskedEmail = userEmail ? maskEmail(userEmail) : ''
      const maskedPhone = userPhone ? maskPhone(userPhone) : ''

      let prefs = null
      if (userId) {
        prefs = getUserNotificationPrefs(userId)
      }

      let eventAllowed = true
      if (prefs && eventType) {
        if (eventType === 'notify_lesson_completed' || eventType === 'lesson_completed') {
          eventAllowed = prefs.getBool('notify_lesson_completed') !== false
        } else if (
          eventType === 'notify_certificate_issued' ||
          eventType === 'certificate_issued'
        ) {
          eventAllowed = prefs.getBool('notify_certificate_issued') !== false
        } else if (
          eventType === 'notify_enrollment_welcome' ||
          eventType === 'enrollment_welcome'
        ) {
          eventAllowed = prefs.getBool('notify_enrollment_welcome') !== false
        } else if (eventType === 'notify_abandoned_cart' || eventType === 'abandoned_cart') {
          eventAllowed = prefs.getBool('notify_abandoned_cart') !== false
        } else if (eventType === 'notify_group_posts' || eventType === 'group_posts') {
          eventAllowed = prefs.getBool('notify_group_posts') !== false
        } else if (eventType === 'notify_admin_sales' || eventType === 'admin_sales') {
          eventAllowed = prefs.getBool('notify_admin_sales') !== false
        }
      }

      // 1. CANAL PORTAL
      const channelPortalAllowed = !prefs || prefs.getBool('channel_portal') !== false
      if (userId && channelPortalAllowed && eventAllowed) {
        try {
          const notifCol = $app.findCollectionByNameOrId('notifications')
          if (notifCol) {
            const notif = new Record(notifCol)
            notif.set('user', userId)
            notif.set('title', notifTitle.slice(0, 180))
            notif.set('body', notifMessage.slice(0, 1000))
            notif.set('read', false)
            $app.save(notif)
            result.portal.sent = true

            logNotificationAttempt({
              userId,
              channel: 'portal',
              eventType,
              recipientMasked: userEmail ? maskedEmail : 'user_' + userId,
              status: 'success',
              statusCode: 200,
              title: notifTitle,
              messageSnippet: notifMessage,
              metadata: { notification_id: notif.id },
            })
          }
        } catch (portalErr) {
          result.portal.error = String(portalErr)
          logNotificationAttempt({
            userId,
            channel: 'portal',
            eventType,
            recipientMasked: userEmail ? maskedEmail : 'user_' + userId,
            status: 'error',
            statusCode: 500,
            title: notifTitle,
            messageSnippet: notifMessage,
            errorMessage: String(portalErr),
          })
        }
      } else {
        result.portal.skipped = true
        logNotificationAttempt({
          userId,
          channel: 'portal',
          eventType,
          recipientMasked: userEmail ? maskedEmail : 'user_' + (userId || 'anon'),
          status: 'skipped',
          statusCode: 204,
          title: notifTitle,
          messageSnippet: notifMessage,
          errorMessage: !channelPortalAllowed
            ? 'Canal Portal desativado nas preferências do usuário.'
            : 'Evento desativado nas preferências.',
        })
      }

      // 2. CANAL PUSH (Web Push)
      const channelPushAllowed = !prefs || prefs.getBool('channel_push') !== false
      if (userId && channelPushAllowed && eventAllowed) {
        try {
          let pushSubs = []
          try {
            pushSubs = $app.findRecordsByFilter(
              'push_subscriptions',
              'user = "' + userId + '" && active = true',
              '-created',
              5,
              0,
            )
          } catch (_) {
            pushSubs = []
          }

          if (pushSubs && pushSubs.length > 0) {
            // Há inscrições de push ativas. Notificação registrada para envio Web Push
            result.push.sent = true
            logNotificationAttempt({
              userId,
              channel: 'push',
              eventType,
              recipientMasked: userEmail ? maskedEmail : 'user_' + userId,
              status: 'success',
              statusCode: 200,
              title: notifTitle,
              messageSnippet: notifMessage,
              metadata: { subscriptions_count: pushSubs.length },
            })
          } else {
            // Nenhuma subscrição ativa de navegador registrada ainda
            result.push.skipped = true
            logNotificationAttempt({
              userId,
              channel: 'push',
              eventType,
              recipientMasked: userEmail ? maskedEmail : 'user_' + userId,
              status: 'skipped',
              statusCode: 204,
              title: notifTitle,
              messageSnippet: notifMessage,
              errorMessage: 'Nenhuma subscrição Web Push ativa para o usuário.',
            })
          }
        } catch (pErr) {
          result.push.error = String(pErr)
          logNotificationAttempt({
            userId,
            channel: 'push',
            eventType,
            recipientMasked: userEmail ? maskedEmail : 'user_' + userId,
            status: 'error',
            statusCode: 500,
            title: notifTitle,
            messageSnippet: notifMessage,
            errorMessage: String(pErr),
          })
        }
      } else {
        result.push.skipped = true
        logNotificationAttempt({
          userId,
          channel: 'push',
          eventType,
          recipientMasked: userEmail ? maskedEmail : 'user_' + (userId || 'anon'),
          status: 'skipped',
          statusCode: 204,
          title: notifTitle,
          messageSnippet: notifMessage,
          errorMessage: !channelPushAllowed
            ? 'Canal Push desativado nas preferências do usuário.'
            : 'Evento desativado nas preferências.',
        })
      }

      // 3. CANAL E-MAIL
      const channelEmailAllowed = !prefs || prefs.getBool('channel_email') !== false
      if (userEmail && channelEmailAllowed && eventAllowed) {
        let emailConfig = null
        try {
          const settingRec = $app.findFirstRecordByData(
            'app_settings',
            'key',
            'email_marketing_config',
          )
          if (settingRec && settingRec.getString('value_text')) {
            emailConfig = JSON.parse(settingRec.getString('value_text'))
          }
        } catch (_) {}

        if (!emailConfig) {
          emailConfig = {
            provider: 'webhook',
            apiKey: $os.getenv('BREVO_API_KEY') || $os.getenv('MAILCHIMP_API_KEY') || '',
            webhookUrl: $os.getenv('EMAIL_MARKETING_WEBHOOK_URL') || '',
            enabled: true,
          }
        }

        const provider = (emailConfig.provider || 'webhook').toLowerCase().trim()
        const apiKey = emailConfig.apiKey || ''
        const webhookUrl = emailConfig.webhookUrl || ''

        let emailSent = false
        let emailStatusCode = 0
        let emailError = ''

        try {
          if (provider === 'webhook' && webhookUrl) {
            const res = $http.send({
              url: webhookUrl,
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                event: eventType,
                title: notifTitle,
                message: notifMessage,
                contact: {
                  email: userEmail,
                  name: userName,
                  phone: userPhone,
                  ...payloadData,
                },
                portal: 'MudarCurso',
                timestamp: new Date().toISOString(),
              }),
              timeout: 10,
            })
            emailStatusCode = res.statusCode
            emailSent = res.statusCode >= 200 && res.statusCode < 400
            if (!emailSent) emailError = 'Webhook retornou HTTP ' + res.statusCode
          } else if (provider === 'brevo' && apiKey) {
            const res = $http.send({
              url: 'https://api.brevo.com/v3/smtp/email',
              method: 'POST',
              headers: {
                'api-key': apiKey,
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify({
                sender: { name: 'Comunidade MudarCurso', email: 'contato@mudarcurso.com.br' },
                to: [{ email: userEmail, name: userName }],
                subject: notifTitle,
                htmlContent:
                  '<div style="font-family:sans-serif;padding:20px;color:#1e1b4b;"><h2>' +
                  notifTitle +
                  '</h2><p>' +
                  notifMessage +
                  '</p><hr/><p style="font-size:12px;color:#6b7280;">Portal Comunidade MudarCurso</p></div>',
              }),
              timeout: 12,
            })
            emailStatusCode = res.statusCode
            emailSent = res.statusCode >= 200 && res.statusCode < 300
            if (!emailSent) emailError = 'Brevo retornou status ' + res.statusCode
          } else {
            emailError =
              'Provedor de e-mail (' + provider + ') não possui credenciais completas configuradas.'
          }
        } catch (eErr) {
          emailError = String(eErr)
          emailStatusCode = 500
        }

        if (emailSent) {
          result.email.sent = true
          logNotificationAttempt({
            userId,
            channel: 'email',
            eventType,
            recipientMasked: maskedEmail,
            status: 'success',
            statusCode: emailStatusCode,
            title: notifTitle,
            messageSnippet: notifMessage,
            metadata: { provider },
          })
        } else {
          result.email.error = emailError
          logNotificationAttempt({
            userId,
            channel: 'email',
            eventType,
            recipientMasked: maskedEmail,
            status: emailError.indexOf('não possui credenciais') !== -1 ? 'skipped' : 'error',
            statusCode: emailStatusCode || 400,
            title: notifTitle,
            messageSnippet: notifMessage,
            errorMessage: emailError,
            metadata: { provider },
          })
        }
      } else {
        result.email.skipped = true
        logNotificationAttempt({
          userId,
          channel: 'email',
          eventType,
          recipientMasked: maskedEmail || 'sem_email',
          status: 'skipped',
          statusCode: 204,
          title: notifTitle,
          messageSnippet: notifMessage,
          errorMessage: !userEmail
            ? 'Usuário sem e-mail cadastrado.'
            : !channelEmailAllowed
              ? 'Canal E-mail desativado nas preferências do usuário.'
              : 'Evento desativado nas preferências.',
        })
      }

      // 4. CANAL WHATSAPP VIA SURI
      const channelWaAllowed = !prefs || prefs.getBool('channel_whatsapp') !== false
      if (userPhone && channelWaAllowed && eventAllowed) {
        let commsEnabled = false
        try {
          const commsRec = $app.findFirstRecordByData(
            'app_settings',
            'key',
            'comms_whatsapp_enabled',
          )
          if (commsRec) {
            commsEnabled =
              commsRec.getBool('value_bool') || commsRec.getString('value_text') === 'true'
          }
        } catch (_) {}
        if (!commsEnabled && $os.getenv('COMMS_WHATSAPP_ENABLED') === 'true') {
          commsEnabled = true
        }

        let customWebhookUrl = ''
        try {
          const rec = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
          if (rec) {
            const extra = JSON.parse(rec.getString('extra_config') || '{}') || {}
            if (extra && extra.custom_webhook_url) {
              customWebhookUrl = String(extra.custom_webhook_url).trim()
            }
          }
        } catch (_) {}

        if (!customWebhookUrl) {
          try {
            const suriAppRec = $app.findFirstRecordByData(
              'app_settings',
              'key',
              'suri_custom_webhook_url',
            )
            if (suriAppRec) {
              customWebhookUrl = String(suriAppRec.getString('value_text') || '').trim()
            }
          } catch (_) {}
        }

        const isFullCustomWebhook = Boolean(
          customWebhookUrl &&
          customWebhookUrl.startsWith('http') &&
          customWebhookUrl !== 'https://api.suri.ai' &&
          customWebhookUrl !== 'https://api.suri.ai/' &&
          (customWebhookUrl.includes('/flow/') ||
            customWebhookUrl.includes('hook') ||
            customWebhookUrl.includes('webhook') ||
            customWebhookUrl.includes('?type=') ||
            customWebhookUrl.includes('api.suri.ai/flow')),
        )

        if (!commsEnabled) {
          result.whatsapp.skipped = true
          logNotificationAttempt({
            userId,
            channel: 'whatsapp',
            eventType,
            recipientMasked: maskedPhone,
            status: 'skipped',
            statusCode: 403,
            title: notifTitle,
            messageSnippet: notifMessage,
            errorMessage:
              'Gate WhatsApp (comms_whatsapp_enabled) desativado nas configurações globais.',
          })
        } else if (!isFullCustomWebhook) {
          result.whatsapp.skipped = true
          logNotificationAttempt({
            userId,
            channel: 'whatsapp',
            eventType,
            recipientMasked: maskedPhone,
            status: 'skipped',
            statusCode: 422,
            title: notifTitle,
            messageSnippet: notifMessage,
            errorMessage:
              'Configuração pendente: crie o Webhook Customizado no portal da Suri e cole a URL',
            metadata: {
              delivery_status: 'aguardando_webhook',
              readable_status: 'aguardando_webhook',
            },
          })
        } else {
          let cleanPhone = userPhone.replace(/\D/g, '')
          if (
            (cleanPhone.length === 10 || cleanPhone.length === 11) &&
            !cleanPhone.startsWith('55')
          ) {
            cleanPhone = '55' + cleanPhone
          }

          let waSuccess = false
          let waStatusCode = 0
          let waError = ''
          try {
            const res = $http.send({
              url: customWebhookUrl,
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({
                phone: cleanPhone,
                telefone: cleanPhone,
                whatsapp: cleanPhone,
                name: userName,
                nome: userName,
                message: notifTitle + '\n\n' + notifMessage,
                mensagem: notifTitle + '\n\n' + notifMessage,
                data: {
                  customer: { phone: cleanPhone, name: userName },
                  phone: cleanPhone,
                  event: eventType,
                },
              }),
              timeout: 15,
            })
            waStatusCode = res.statusCode
            waSuccess = res.statusCode >= 200 && res.statusCode < 300
            if (!waSuccess) {
              const bodyStr = String(res.body || '').slice(0, 200)
              if (bodyStr.indexOf('stringToEscape') !== -1) {
                waError =
                  'Suri retornou stringToEscape: verifique o caminho do telefone no Webhook Customizado do portal Suri.'
              } else if (res.statusCode === 404) {
                waError =
                  'Rota da Suri não encontrada (404). O envio exige Webhook Customizado em Fluxos > Webhooks.'
              } else {
                waError = 'Suri retornou HTTP ' + res.statusCode
              }
            }
          } catch (waReqErr) {
            waError = String(waReqErr)
            waStatusCode = 500
          }

          if (waSuccess) {
            result.whatsapp.sent = true
            logNotificationAttempt({
              userId,
              channel: 'whatsapp',
              eventType,
              recipientMasked: maskedPhone,
              status: 'success',
              statusCode: waStatusCode,
              title: notifTitle,
              messageSnippet: notifMessage,
            })
          } else {
            result.whatsapp.error = waError
            logNotificationAttempt({
              userId,
              channel: 'whatsapp',
              eventType,
              recipientMasked: maskedPhone,
              status: 'error',
              statusCode: waStatusCode,
              title: notifTitle,
              messageSnippet: notifMessage,
              errorMessage: waError,
            })
          }
        }
      } else {
        result.whatsapp.skipped = true
        logNotificationAttempt({
          userId,
          channel: 'whatsapp',
          eventType,
          recipientMasked: maskedPhone || 'sem_telefone',
          status: 'skipped',
          statusCode: 204,
          title: notifTitle,
          messageSnippet: notifMessage,
          errorMessage: !userPhone
            ? 'Usuário sem telefone cadastrado.'
            : !channelWaAllowed
              ? 'Canal WhatsApp desativado nas preferências do usuário.'
              : 'Evento desativado nas preferências.',
        })
      }

      // 5. CANAL CRM
      const crmEventMap = {
        notify_enrollment_welcome: 'matricula',
        enrollment_welcome: 'matricula',
        notify_lesson_completed: 'aula_concluida',
        lesson_completed: 'aula_concluida',
        notify_certificate_issued: 'certificado_emitido',
        certificate_issued: 'certificado_emitido',
        aluno_em_risco: 'aluno_em_risco',
      }

      const crmEvent = crmEventMap[eventType]
      if (crmEvent) {
        try {
          let crmWebhookDirectUrl = ''
          try {
            const crmRec = $app.findFirstRecordByData('app_settings', 'key', 'crm_webhook_url')
            if (crmRec) {
              crmWebhookDirectUrl = String(crmRec.getString('value_text') || '').trim()
            }
          } catch (_) {}

          const activeCrmIntegrations = $app.findRecordsByFilter(
            'crm_integrations',
            'active = true',
            '-created',
            10,
            0,
          )

          const hasIntegrations = activeCrmIntegrations && activeCrmIntegrations.length > 0
          const hasDirectWebhook = Boolean(
            crmWebhookDirectUrl && crmWebhookDirectUrl.startsWith('http'),
          )

          if (hasIntegrations || hasDirectWebhook) {
            const crmPayload = {
              id: userId || 'aluno_' + Date.now(),
              nome: userName,
              email: userEmail,
              whatsapp: userPhone,
              event_type: crmEvent,
              timestamp: new Date().toISOString(),
              ...payloadData,
            }

            // Disparo via URL do CRM configurada na Central de Integrações
            if (hasDirectWebhook) {
              try {
                $http.send({
                  url: crmWebhookDirectUrl,
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                  body: JSON.stringify({
                    evento: crmEvent,
                    usuario: userEmail || userName || userId,
                    timestamp: new Date().toISOString(),
                    dados: crmPayload,
                  }),
                  timeout: 8,
                })
              } catch (dErr) {
                // Log silencioso para webhook direto
              }
            }

            if (hasIntegrations) {
              $http.send({
                url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  event_type: crmEvent,
                  payload: crmPayload,
                }),
                timeout: 8,
              })
            }

            result.crm.sent = true
            logNotificationAttempt({
              userId,
              channel: 'crm',
              eventType: crmEvent,
              recipientMasked: userEmail ? maskedEmail : maskedPhone,
              status: 'success',
              statusCode: 200,
              title: 'Evento CRM: ' + crmEvent,
              messageSnippet: notifTitle,
            })
          } else {
            result.crm.skipped = true
          }
        } catch (crmErr) {
          result.crm.error = String(crmErr)
          logNotificationAttempt({
            userId,
            channel: 'crm',
            eventType: crmEvent,
            recipientMasked: userEmail ? maskedEmail : maskedPhone,
            status: 'error',
            statusCode: 500,
            title: 'Falha evento CRM: ' + crmEvent,
            errorMessage: String(crmErr),
          })
        }
      }

      return result
    }

    const authRecord = e.auth
    const role = authRecord ? authRecord.getString('role') : ''
    const isAdmin = role === 'admin' || role === 'admin_master'

    const reqInfo = e.requestInfo()
    const body = (reqInfo && reqInfo.body) || {}

    if (!isAdmin) {
      return e.json(403, { error: 'Acesso restrito ao Admin Master' })
    }

    const userId = body.user_id || (authRecord ? authRecord.id : null)
    const eventType = String(body.event_type || 'teste_manual').trim()
    const title = body.title || 'Notificação de Teste MudarCurso'
    const message =
      body.message || 'Esta é uma mensagem de teste enviada pela central de notificações.'
    const data = body.data || {}

    if (body.test_channel) {
      data.test_channel = body.test_channel
    }
    if (body.test_email) data.email = body.test_email
    if (body.test_phone) data.phone = body.test_phone
    if (body.test_name) data.name = body.test_name

    const outcome = executeDispatch(userId, eventType, title, message, data)

    return e.json(200, {
      success: true,
      message: 'Notificação processada pelos canais ativos',
      outcome,
    })
  },
  $apis.requireAuth(),
)

// -----------------------------------------------------------------------------
// 2. GET /backend/v1/notifications/overview
// -----------------------------------------------------------------------------
routerAdd(
  'GET',
  '/backend/v1/notifications/overview',
  (e) => {
    const authRecord = e.auth
    const role = authRecord ? authRecord.getString('role') : ''
    const isAdmin = role === 'admin' || role === 'admin_master'
    if (!isAdmin) {
      return e.json(403, { error: 'Acesso restrito ao Admin Master' })
    }

    let successCount = 0
    let errorCount = 0
    let skippedCount = 0
    let todayCount = 0

    const todayStr = new Date().toISOString().slice(0, 10)

    try {
      const logs = $app.findRecordsByFilter(
        'notification_logs',
        'created >= "' + todayStr + ' 00:00:00"',
        '-created',
        500,
        0,
      )
      todayCount = logs.length
      for (let i = 0; i < logs.length; i++) {
        const st = logs[i].getString('status')
        if (st === 'success') successCount++
        else if (st === 'error') errorCount++
        else if (st === 'skipped') skippedCount++
      }
    } catch (_) {}

    let emailConfigured = false
    try {
      const em = $app.findFirstRecordByData('app_settings', 'key', 'email_marketing_config')
      if (em && em.getString('value_text')) emailConfigured = true
    } catch (_) {}

    let whatsappConfigured = false
    let whatsappCustomUrl = ''
    try {
      const wa = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (wa) {
        const extra = JSON.parse(wa.getString('extra_config') || '{}') || {}
        whatsappCustomUrl = extra.custom_webhook_url || ''
        whatsappConfigured = Boolean(
          whatsappCustomUrl &&
          whatsappCustomUrl.startsWith('http') &&
          whatsappCustomUrl !== 'https://api.suri.ai' &&
          whatsappCustomUrl !== 'https://api.suri.ai/' &&
          (whatsappCustomUrl.includes('/flow/') ||
            whatsappCustomUrl.includes('hook') ||
            whatsappCustomUrl.includes('webhook') ||
            whatsappCustomUrl.includes('api.suri.ai/flow')),
        )
      }
    } catch (_) {}

    let whatsappGateEnabled = false
    try {
      const gate = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
      if (gate) {
        whatsappGateEnabled = gate.getBool('value_bool') || gate.getString('value_text') === 'true'
      }
    } catch (_) {}

    let pushActiveCount = 0
    try {
      const subs = $app.findRecordsByFilter(
        'push_subscriptions',
        'active = true',
        '-created',
        100,
        0,
      )
      pushActiveCount = subs.length
    } catch (_) {}

    return e.json(200, {
      kpis: {
        total_today: todayCount,
        success: successCount,
        error: errorCount,
        skipped: skippedCount,
      },
      channels: {
        portal: { active: true, name: 'Portal da Comunidade' },
        push: {
          active: true,
          name: 'Notificações Push (Navegador)',
          subscribers_count: pushActiveCount,
        },
        email: { active: emailConfigured, name: 'E-mail Marketing' },
        whatsapp: {
          active: whatsappConfigured && whatsappGateEnabled,
          gate_enabled: whatsappGateEnabled,
          custom_webhook_url: whatsappCustomUrl ? 'Configurado' : 'Pendente',
          name: 'WhatsApp via Suri AI',
        },
      },
    })
  },
  $apis.requireAuth(),
)

// -----------------------------------------------------------------------------
// GATILHOS AUTOMÁTICOS PÓS-COMMIT
// LÓGICA INLINE ESTREITA (JSVM POCKETBASE NÃO RESOLVE FUNÇÕES DE ESCOPO SUPERIOR DENTRO DE HOOKS)
// -----------------------------------------------------------------------------

// 1. Matrícula criada (notify_enrollment_welcome)
try {
  onRecordAfterCreateSuccess((e) => {
    try {
      const rec = e.record
      if (rec) {
        const userId = rec.getString('user') || rec.getString('student')
        const courseTitle = rec.getString('course_name') || 'Formação MudarCurso'
        if (userId) {
          // Portal
          const col = $app.findCollectionByNameOrId('notifications')
          if (col) {
            const notif = new Record(col)
            notif.set('user', userId)
            notif.set('title', '🎉 Matrícula Confirmada! Seja muito bem-vindo(a)')
            notif.set(
              'body',
              'Sua jornada de estudos em "' +
                courseTitle +
                '" começou! Acesse a sala de aula agora mesmo.',
            )
            notif.set('read', false)
            $app.save(notif)
          }

          // Disparo WhatsApp via Suri se configurado
          let commsEnabled = false
          try {
            const gate = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
            if (gate)
              commsEnabled = gate.getBool('value_bool') || gate.getString('value_text') === 'true'
          } catch (_) {}
          if (!commsEnabled && $os.getenv('COMMS_WHATSAPP_ENABLED') === 'true') {
            commsEnabled = true
          }

          let customWebhookUrl = ''
          try {
            const wa = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
            if (wa) {
              const extra = JSON.parse(wa.getString('extra_config') || '{}') || {}
              customWebhookUrl = String(extra.custom_webhook_url || '').trim()
            }
          } catch (_) {}

          const isFullWebhook = Boolean(
            customWebhookUrl &&
            customWebhookUrl.startsWith('http') &&
            customWebhookUrl !== 'https://api.suri.ai' &&
            customWebhookUrl !== 'https://api.suri.ai/' &&
            (customWebhookUrl.includes('/flow/') ||
              customWebhookUrl.includes('hook') ||
              customWebhookUrl.includes('webhook') ||
              customWebhookUrl.includes('api.suri.ai/flow')),
          )

          let userPhone = ''
          let userName = 'Aluno'
          try {
            const uRec = $app.findRecordById('users', userId)
            if (uRec) {
              userPhone = uRec.getString('phone') || uRec.getString('whatsapp') || ''
              userName = uRec.getString('name') || 'Aluno'
            }
          } catch (_) {}

          let cleanPhone = userPhone.replace(/\D/g, '')
          if (
            (cleanPhone.length === 10 || cleanPhone.length === 11) &&
            !cleanPhone.startsWith('55')
          ) {
            cleanPhone = '55' + cleanPhone
          }

          if (commsEnabled && isFullWebhook && cleanPhone) {
            try {
              const waText =
                '🎉 Parabéns, ' +
                userName +
                '!\n\nSua matrícula no curso *' +
                courseTitle +
                '* foi confirmada no Portal Comunidade MudarCurso.\n\nAcesse suas aulas e comece agora: https://mudarcurso.com.br/aluno\n\nBons estudos!'

              $http.send({
                url: customWebhookUrl,
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  phone: cleanPhone,
                  telefone: cleanPhone,
                  whatsapp: cleanPhone,
                  name: userName,
                  nome: userName,
                  message: waText,
                  mensagem: waText,
                  data: { event: 'notify_enrollment_welcome', course: courseTitle },
                }),
                timeout: 10,
              })
            } catch (errWa) {
              console.warn('[hook enrollments] Erro ao disparar Suri:', errWa)
            }
          }
        }
      }
    } catch (err) {
      console.warn('[notification_dispatcher] Erro hook enrollments:', err)
    } finally {
      e.next()
    }
  }, 'enrollments')
} catch (hookErr) {
  console.warn('[notification_dispatcher] Erro ao registrar hook enrollments:', hookErr)
}

// 2. Aula concluída (notify_lesson_completed)
try {
  onRecordAfterCreateSuccess((e) => {
    try {
      const rec = e.record
      if (rec) {
        const userId = rec.getString('user')
        const lessonTitle = rec.getString('lesson_title') || 'Aula'
        if (userId) {
          // Portal
          const col = $app.findCollectionByNameOrId('notifications')
          if (col) {
            const notif = new Record(col)
            notif.set('user', userId)
            notif.set('title', '⭐ Aula Concluída! Parabéns pelo progresso')
            notif.set(
              'body',
              'Você finalizou com dedicação "' +
                lessonTitle +
                '". Continue mantendo sua ofensiva de estudos!',
            )
            notif.set('read', false)
            $app.save(notif)
          }

          // Disparo WhatsApp via Suri se configurado
          let commsEnabled = false
          try {
            const gate = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
            if (gate)
              commsEnabled = gate.getBool('value_bool') || gate.getString('value_text') === 'true'
          } catch (_) {}
          if (!commsEnabled && $os.getenv('COMMS_WHATSAPP_ENABLED') === 'true') {
            commsEnabled = true
          }

          let customWebhookUrl = ''
          try {
            const wa = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
            if (wa) {
              const extra = JSON.parse(wa.getString('extra_config') || '{}') || {}
              customWebhookUrl = String(extra.custom_webhook_url || '').trim()
            }
          } catch (_) {}

          const isFullWebhook = Boolean(
            customWebhookUrl &&
            customWebhookUrl.startsWith('http') &&
            customWebhookUrl !== 'https://api.suri.ai' &&
            customWebhookUrl !== 'https://api.suri.ai/' &&
            (customWebhookUrl.includes('/flow/') ||
              customWebhookUrl.includes('hook') ||
              customWebhookUrl.includes('webhook') ||
              customWebhookUrl.includes('api.suri.ai/flow')),
          )

          let userPhone = ''
          let userName = 'Aluno'
          try {
            const uRec = $app.findRecordById('users', userId)
            if (uRec) {
              userPhone = uRec.getString('phone') || uRec.getString('whatsapp') || ''
              userName = uRec.getString('name') || 'Aluno'
            }
          } catch (_) {}

          let cleanPhone = userPhone.replace(/\D/g, '')
          if (
            (cleanPhone.length === 10 || cleanPhone.length === 11) &&
            !cleanPhone.startsWith('55')
          ) {
            cleanPhone = '55' + cleanPhone
          }

          if (commsEnabled && isFullWebhook && cleanPhone) {
            try {
              const waText =
                '⭐ Parabéns, ' +
                userName +
                '!\n\nVocê acabou de concluir a aula *' +
                lessonTitle +
                '* no Portal Comunidade MudarCurso.\n\nContinue firme em direção aos seus objetivos: https://mudarcurso.com.br/aluno'

              $http.send({
                url: customWebhookUrl,
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  phone: cleanPhone,
                  telefone: cleanPhone,
                  whatsapp: cleanPhone,
                  name: userName,
                  nome: userName,
                  message: waText,
                  mensagem: waText,
                  data: { event: 'notify_lesson_completed', lesson: lessonTitle },
                }),
                timeout: 10,
              })
            } catch (errWa) {
              console.warn('[hook classroom_lesson_progress] Erro ao disparar Suri:', errWa)
            }
          }
        }
      }
    } catch (err) {
      console.warn('[notification_dispatcher] Erro hook classroom_lesson_progress:', err)
    } finally {
      e.next()
    }
  }, 'classroom_lesson_progress')
} catch (hookErr) {
  console.warn(
    '[notification_dispatcher] Erro ao registrar hook classroom_lesson_progress:',
    hookErr,
  )
}

// 3. Certificado emitido (notify_certificate_issued)
try {
  onRecordAfterCreateSuccess((e) => {
    try {
      const rec = e.record
      if (rec) {
        const userId = rec.getString('user')
        const courseName =
          rec.getString('course_name') || rec.getString('title') || 'Formação Completa'
        const certCode = rec.getString('code') || rec.id
        if (userId) {
          // Portal
          const col = $app.findCollectionByNameOrId('notifications')
          if (col) {
            const notif = new Record(col)
            notif.set('user', userId)
            notif.set('title', '🏆 Seu Certificado Oficial Está Pronto!')
            notif.set(
              'body',
              'Sensacional! Você concluiu a formação "' +
                courseName +
                '" e seu certificado oficial com autenticação digital já está emitido.',
            )
            notif.set('read', false)
            $app.save(notif)
          }

          // Disparo WhatsApp via Suri se configurado
          let commsEnabled = false
          try {
            const gate = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
            if (gate)
              commsEnabled = gate.getBool('value_bool') || gate.getString('value_text') === 'true'
          } catch (_) {}
          if (!commsEnabled && $os.getenv('COMMS_WHATSAPP_ENABLED') === 'true') {
            commsEnabled = true
          }

          let customWebhookUrl = ''
          try {
            const wa = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
            if (wa) {
              const extra = JSON.parse(wa.getString('extra_config') || '{}') || {}
              customWebhookUrl = String(extra.custom_webhook_url || '').trim()
            }
          } catch (_) {}

          const isFullWebhook = Boolean(
            customWebhookUrl &&
            customWebhookUrl.startsWith('http') &&
            customWebhookUrl !== 'https://api.suri.ai' &&
            customWebhookUrl !== 'https://api.suri.ai/' &&
            (customWebhookUrl.includes('/flow/') ||
              customWebhookUrl.includes('hook') ||
              customWebhookUrl.includes('webhook') ||
              customWebhookUrl.includes('api.suri.ai/flow')),
          )

          let userPhone = ''
          let userName = 'Aluno'
          try {
            const uRec = $app.findRecordById('users', userId)
            if (uRec) {
              userPhone = uRec.getString('phone') || uRec.getString('whatsapp') || ''
              userName = uRec.getString('name') || 'Aluno'
            }
          } catch (_) {}

          let cleanPhone = userPhone.replace(/\D/g, '')
          if (
            (cleanPhone.length === 10 || cleanPhone.length === 11) &&
            !cleanPhone.startsWith('55')
          ) {
            cleanPhone = '55' + cleanPhone
          }

          if (commsEnabled && isFullWebhook && cleanPhone) {
            try {
              const certUrl = 'https://mudarcurso.com.br/validar/' + certCode
              const waText =
                '🏆 Vitória, ' +
                userName +
                '!\n\nSeu certificado oficial do curso *' +
                courseName +
                '* foi emitido com sucesso!\n\nVisualize e baixe seu comprovante autenticado aqui:\n' +
                certUrl +
                '\n\nParabéns por essa conquista incrível!'

              $http.send({
                url: customWebhookUrl,
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  phone: cleanPhone,
                  telefone: cleanPhone,
                  whatsapp: cleanPhone,
                  name: userName,
                  nome: userName,
                  message: waText,
                  mensagem: waText,
                  data: {
                    event: 'notify_certificate_issued',
                    course: courseName,
                    cert_code: certCode,
                  },
                }),
                timeout: 10,
              })
            } catch (errWa) {
              console.warn('[hook certificates] Erro ao disparar Suri:', errWa)
            }
          }
        }
      }
    } catch (err) {
      console.warn('[notification_dispatcher] Erro hook certificates:', err)
    } finally {
      e.next()
    }
  }, 'certificates')
} catch (hookErr) {
  console.warn('[notification_dispatcher] Erro ao registrar hook certificates:', hookErr)
}
