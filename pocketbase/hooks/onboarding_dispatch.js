// Hook de despacho unificado para Onboarding
// Suporta:
// - Avançar etapa da conta (advance=true)
// - Reenviar etapa atual / lembrete (advance=false)
// - Disparo nos 3 canais habilitados: WhatsApp (WATI com retry/backoff), E-mail (HTML) e Site (notificações in-app)
// - Registro auditável em onboarding_events com a versão exata do template usada e flag is_automated
routerAdd(
  'POST',
  '/backend/v1/onboarding/dispatch',
  (e) => {
    const authRecord = e.auth
    if (!authRecord || authRecord.getString('role') !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores.')
    }

    const body = e.requestInfo().body || {}
    const accountId = (body.account_id || '').toString().trim()
    const isAdvance = Boolean(body.advance)
    const isBatch = Boolean(body.batch)
    const isAutomated = Boolean(body.is_automated)

    if (!accountId && !isBatch) {
      return e.badRequestError('ID da conta é obrigatório.')
    }

    let accountsToProcess = []
    if (isBatch) {
      const accIds = Array.isArray(body.account_ids) ? body.account_ids : []
      if (accIds.length > 0) {
        for (const aid of accIds) {
          try {
            const a = $app.findRecordById('onboarding_accounts', aid)
            if (a.getBool('is_active') && a.getString('progress_status') !== 'concluido') {
              accountsToProcess.push(a)
            }
          } catch (_) {}
        }
      } else {
        try {
          accountsToProcess = $app.findRecordsByFilter(
            'onboarding_accounts',
            'is_active = true && progress_status != "concluido"',
            'created',
            50,
            0,
          )
        } catch (_) {}
      }
    } else {
      try {
        const a = $app.findRecordById('onboarding_accounts', accountId)
        accountsToProcess.push(a)
      } catch (_) {
        return e.notFoundError('Conta de onboarding não encontrada.')
      }
    }

    // Carregar todas as etapas
    let allSteps = []
    try {
      allSteps = $app.findRecordsByFilter('onboarding_steps', 'active = true', 'order', 50, 0)
    } catch (err) {
      return e.badRequestError('Nenhuma etapa de onboarding configurada: ' + String(err))
    }

    const stepsByOrder = {}
    for (const st of allSteps) {
      stepsByOrder[st.getInt('order')] = st
    }

    // WATI credentials
    let watiEndpoint = ($os.getenv('WATI_ENDPOINT') || '').trim()
    let watiToken = ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim()
    let senderPhone = ($os.getenv('WATI_SENDER_PHONE') || '+556992680811').trim()

    try {
      const watiConfigs = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 15, 0)
      for (const wc of watiConfigs) {
        const k = wc.getString('key')
        const v = wc.getString('value')
        if (k === 'endpoint' && !watiEndpoint) watiEndpoint = v.trim()
        if (k === 'access_token' && !watiToken) watiToken = v.trim()
        if (k === 'sender_phone') senderPhone = v.trim()
      }
    } catch (_) {}

    if (watiEndpoint.endsWith('/')) watiEndpoint = watiEndpoint.slice(0, -1)
    let rawToken = String(watiToken).trim()
    if (rawToken.toLowerCase().startsWith('bearer ')) {
      rawToken = rawToken.slice(7).trim()
    }
    let authHdr = 'Bearer ' + rawToken

    const eventsCol = $app.findCollectionByNameOrId('onboarding_events')
    const results = []

    for (const account of accountsToProcess) {
      let currentStepNum = account.getInt('current_step') || 1
      const totalStepsCount = allSteps.length || 8

      if (isAdvance) {
        if (currentStepNum < totalStepsCount) {
          currentStepNum = currentStepNum + 1
          account.set('current_step', currentStepNum)
          account.set('last_step_advanced_at', new Date().toISOString())
        } else {
          // Já na última etapa, avançar conclui
          account.set('progress_status', 'concluido')
          account.set('completed_at', new Date().toISOString())
          $app.save(account)
          results.push({
            account_id: account.id,
            account_name: account.getString('name'),
            status: 'concluido',
            message: 'Conta já completou todas as etapas.',
          })
          continue
        }
      }

      const step = stepsByOrder[currentStepNum]
      if (!step) {
        results.push({
          account_id: account.id,
          account_name: account.getString('name'),
          error: 'Etapa ' + currentStepNum + ' não encontrada.',
        })
        continue
      }

      const stepOrder = step.getInt('order')
      const stepTitle = step.getString('title')
      const stepVersion = step.getInt('current_version') || 1
      const rawTemplate = step.getString('message_template') || ''
      const contactName = account.getString('name') || 'Amigo(a)'
      const customizedMessage = rawTemplate.replace(/\{\{\s*name\s*\}\}/gi, contactName)

      const doWhatsapp = step.getBool('channel_whatsapp')
      const doEmail = step.getBool('channel_email')
      const doSite = step.getBool('channel_site')

      const accountEvents = []
      let accountNewFailures = 0

      // 1. CANAL WHATSAPP COM RETRY E BACKOFF (ATÉ 3 TENTATIVAS)
      if (doWhatsapp) {
        let phone = (account.getString('phone') || '').replace(/\D/g, '')
        if (phone.length === 10 || phone.length === 11) {
          phone = '55' + phone
        }

        const evWhatsapp = new Record(eventsCol)
        evWhatsapp.set('account', account.id)
        evWhatsapp.set('step_order', stepOrder)
        evWhatsapp.set('step_title', stepTitle)
        evWhatsapp.set('channel', 'whatsapp')
        evWhatsapp.set('version_used', stepVersion)
        evWhatsapp.set('dispatched_message', customizedMessage)
        evWhatsapp.set('recipient', phone ? '+' + phone : 'telefone_indefinido')
        evWhatsapp.set('is_automated', isAutomated)

        if (!phone || phone.length < 10) {
          evWhatsapp.set('status', 'falhou')
          evWhatsapp.set('attempts', 1)
          evWhatsapp.set('error_details', 'Telefone inválido ou ausente no cadastro.')
          accountNewFailures++
        } else if (!watiEndpoint || !watiToken) {
          evWhatsapp.set('status', 'falhou')
          evWhatsapp.set('attempts', 1)
          evWhatsapp.set('error_details', 'API WATI não configurada no servidor.')
          accountNewFailures++
        } else {
          // Envio com até 3 tentativas (backoff simulation)
          let sentOk = false
          let attemptsCount = 0
          let lastErr = ''

          for (let attempt = 1; attempt <= 3; attempt++) {
            attemptsCount = attempt
            try {
              const sendUrl =
                watiEndpoint +
                '/api/v1/sendSessionMessage/' +
                phone +
                '?messageText=' +
                encodeURIComponent(customizedMessage)

              const res = $http.send({
                url: sendUrl,
                method: 'POST',
                headers: {
                  Authorization: authHdr,
                  accept: '*/*',
                },
                timeout: 10,
              })

              if (res.statusCode >= 200 && res.statusCode < 300) {
                sentOk = true
                break
              } else {
                lastErr = 'HTTP ' + res.statusCode + ': ' + (res.body ? res.body.slice(0, 200) : '')
              }
            } catch (err) {
              lastErr = String(err).slice(0, 200)
            }

            // Backoff crescente: tentativa 1 -> 200ms, 2 -> 500ms
            if (!sentOk && attempt < 3) {
              $os.sleep(attempt * 200)
            }
          }

          evWhatsapp.set('attempts', attemptsCount)
          if (sentOk) {
            evWhatsapp.set('status', 'enviado')
          } else {
            evWhatsapp.set('status', 'falhou')
            evWhatsapp.set('error_details', 'Falha após 3 tentativas com backoff: ' + lastErr)
            accountNewFailures++
          }
        }
        $app.save(evWhatsapp)
        accountEvents.push({ channel: 'whatsapp', status: evWhatsapp.getString('status') })
      }

      // 2. CANAL E-MAIL
      if (doEmail) {
        const email = (account.getString('email') || '').trim()
        const evEmail = new Record(eventsCol)
        evEmail.set('account', account.id)
        evEmail.set('step_order', stepOrder)
        evEmail.set('step_title', stepTitle)
        evEmail.set('channel', 'email')
        evEmail.set('version_used', stepVersion)
        evEmail.set('dispatched_message', customizedMessage)
        evEmail.set('recipient', email || 'email_indefinido')
        evEmail.set('is_automated', isAutomated)

        if (!email || !email.includes('@')) {
          evEmail.set('status', 'falhou')
          evEmail.set('attempts', 1)
          evEmail.set('error_details', 'E-mail inválido ou ausente no cadastro.')
          accountNewFailures++
        } else {
          try {
            const mail = new MailerMessage()
            mail.from = {
              address: 'oi@mudarcurso.com.br',
              name: 'Donna Simpática — Portal MudarCurso.com.br',
            }
            mail.to = [{ address: email }]
            mail.subject = '🚀 Onboarding SERPRÓ: ' + stepTitle
            mail.html =
              '<div style="font-family: \'Nunito\', Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #ede9fe; border-radius: 20px; background: #ffffff;">' +
              '<div style="text-align: center; margin-bottom: 24px;">' +
              '<h1 style="color: #7c3aed; margin: 0; font-size: 24px; font-weight: 900;">Portal MudarCurso</h1>' +
              '<p style="color: #db2777; font-weight: 700; margin-top: 4px; font-size: 13px;">Onboarding de Sucesso · Etapa ' +
              stepOrder +
              ' de ' +
              totalStepsCount +
              '</p>' +
              '</div>' +
              '<div style="background: #faf5ff; border: 1px solid #f3e8ff; border-radius: 16px; padding: 20px; margin-bottom: 24px;">' +
              '<h2 style="color: #581c87; font-size: 18px; margin-top: 0;">' +
              stepTitle +
              '</h2>' +
              '<p style="color: #374151; font-size: 15px; line-height: 1.6; white-space: pre-line;">' +
              customizedMessage +
              '</p>' +
              '</div>' +
              '<div style="text-align: center; margin-top: 24px; border-top: 1px solid #f3e8ff; pt: 16px;">' +
              '<p style="color: #6b7280; font-size: 12px; margin: 0;">Mensagem automática do programa de Onboarding da Comunidade MudarCurso.</p>' +
              '<p style="color: #9ca3af; font-size: 11px; margin-top: 4px;">Dúvidas? Responda este contato ou fale com nossa equipe no WhatsApp oficial.</p>' +
              '</div>' +
              '</div>'

            $app.newMailClient().send(mail)
            evEmail.set('status', 'enviado')
            evEmail.set('attempts', 1)
          } catch (mailErr) {
            evEmail.set('status', 'falhou')
            evEmail.set('attempts', 1)
            evEmail.set(
              'error_details',
              'Falha no envio de e-mail: ' + String(mailErr).slice(0, 200),
            )
            accountNewFailures++
          }
        }
        $app.save(evEmail)
        accountEvents.push({ channel: 'email', status: evEmail.getString('status') })
      }

      // 3. CANAL SITE (NOTIFICAÇÃO IN-APP)
      if (doSite) {
        const evSite = new Record(eventsCol)
        evSite.set('account', account.id)
        evSite.set('step_order', stepOrder)
        evSite.set('step_title', stepTitle)
        evSite.set('channel', 'site')
        evSite.set('version_used', stepVersion)
        evSite.set('dispatched_message', customizedMessage)
        evSite.set('is_automated', isAutomated)

        let targetUserId = account.getString('user')
        if (!targetUserId) {
          targetUserId = authRecord ? authRecord.id : ''
          const userEmail = (account.getString('email') || '').trim()
          if (userEmail) {
            try {
              const u = $app.findAuthRecordByEmail('_pb_users_auth_', userEmail)
              if (u) targetUserId = u.id
            } catch (_) {}
          }
        }

        evSite.set('recipient', targetUserId || 'sistema')

        try {
          if (targetUserId) {
            const notifCol = $app.findCollectionByNameOrId('notifications')
            const nRec = new Record(notifCol)
            nRec.set('user', targetUserId)
            nRec.set('title', 'Onboarding: ' + stepTitle)
            nRec.set('body', customizedMessage)
            nRec.set('read', false)
            $app.save(nRec)
          }

          evSite.set('status', 'enviado')
          evSite.set('attempts', 1)
        } catch (siteErr) {
          evSite.set('status', 'falhou')
          evSite.set('attempts', 1)
          evSite.set(
            'error_details',
            'Falha ao criar notificação in-app: ' + String(siteErr).slice(0, 200),
          )
          accountNewFailures++
        }
        $app.save(evSite)
        accountEvents.push({ channel: 'site', status: evSite.getString('status') })
      }

      // Atualizar falhas da conta
      if (accountNewFailures > 0) {
        const curFailures = account.getInt('failures_count') || 0
        account.set('failures_count', curFailures + accountNewFailures)
      }

      // Se concluiu a etapa 8
      if (currentStepNum >= totalStepsCount && isAdvance) {
        account.set('progress_status', 'concluido')
        account.set('completed_at', new Date().toISOString())
      }

      $app.save(account)

      results.push({
        account_id: account.id,
        account_name: account.getString('name'),
        step_order: stepOrder,
        step_title: stepTitle,
        step_version: stepVersion,
        events: accountEvents,
        failures: accountNewFailures,
      })
    }

    return e.json(200, {
      success: true,
      processed_count: accountsToProcess.length,
      results: results,
    })
  },
  $apis.requireAuth(),
)
