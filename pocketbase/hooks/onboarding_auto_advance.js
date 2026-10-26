// Cron diário para auto-avanço das contas de onboarding após X dias de inatividade
// Executa diariamente às 11:00 UTC (08:00 Horário de Brasília)
cronAdd('onboarding-auto-advance', '0 11 * * *', () => {
  console.log('[Onboarding Auto-Advance] Iniciando verificação de inatividade de contas...')

  // 1. Obter parâmetro de dias de inatividade configurado em app_settings (padrão 3 dias)
  let autoAdvanceDays = 3
  try {
    const settingRec = $app.findFirstRecordByData(
      'app_settings',
      'key',
      'onboarding_auto_advance_days',
    )
    if (settingRec) {
      const val = parseInt(settingRec.getString('value_text'), 10)
      if (!isNaN(val) && val > 0) {
        autoAdvanceDays = val
      }
    }
  } catch (_) {}

  const now = new Date()
  const todayDateStr = now.toISOString().slice(0, 10)
  const thresholdMs = autoAdvanceDays * 24 * 60 * 60 * 1000

  // 2. Buscar contas de onboarding ativas e não concluídas
  let activeAccounts = []
  try {
    activeAccounts = $app.findRecordsByFilter(
      'onboarding_accounts',
      'is_active = true && progress_status != "concluido"',
      'created',
      200,
      0,
    )
  } catch (err) {
    console.warn('[Onboarding Auto-Advance] Erro ao listar contas:', err)
    return
  }

  if (activeAccounts.length === 0) {
    console.log('[Onboarding Auto-Advance] Nenhuma conta ativa elegível encontrada.')
    return
  }

  // 3. Buscar todas as etapas ativas
  let allSteps = []
  try {
    allSteps = $app.findRecordsByFilter('onboarding_steps', 'active = true', 'order', 50, 0)
  } catch (err) {
    console.warn('[Onboarding Auto-Advance] Erro ao carregar etapas:', err)
    return
  }

  const stepsByOrder = {}
  for (const st of allSteps) {
    stepsByOrder[st.getInt('order')] = st
  }
  const totalStepsCount = allSteps.length || 8

  // 4. Credenciais WATI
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
  let autoAdvancedCount = 0

  for (const account of activeAccounts) {
    // Regra de segurança: respeitar pausa de automação por conta
    if (account.getBool('pause_automation')) {
      continue
    }

    // Regra de segurança: nunca avançar além da etapa 8
    const curStep = account.getInt('current_step') || 1
    if (curStep >= totalStepsCount) {
      account.set('progress_status', 'concluido')
      account.set('completed_at', now.toISOString())
      $app.save(account)
      continue
    }

    // Anti-duplicação: não disparar duas vezes no mesmo dia para a mesma conta
    let eventsToday = []
    try {
      eventsToday = $app.findRecordsByFilter(
        'onboarding_events',
        'account = "' + account.id + '" && created >= "' + todayDateStr + ' 00:00:00.000Z"',
        '-created',
        1,
        0,
      )
    } catch (_) {}

    if (eventsToday.length > 0) {
      continue // Já houve evento hoje para esta conta
    }

    // Verificar tempo desde último evento ou última movimentação
    let lastActivityTime = 0

    // Verificar data do último evento
    try {
      const lastEvents = $app.findRecordsByFilter(
        'onboarding_events',
        'account = "' + account.id + '"',
        '-created',
        1,
        0,
      )
      if (lastEvents.length > 0) {
        const evDate = new Date(lastEvents[0].getString('created'))
        if (!isNaN(evDate.getTime())) {
          lastActivityTime = evDate.getTime()
        }
      }
    } catch (_) {}

    if (!lastActivityTime) {
      const lastStepDateStr = account.getString('last_step_advanced_at')
      if (lastStepDateStr) {
        const d = new Date(lastStepDateStr)
        if (!isNaN(d.getTime())) lastActivityTime = d.getTime()
      }
    }

    if (!lastActivityTime) {
      const createdDateStr = account.getString('created')
      if (createdDateStr) {
        const d = new Date(createdDateStr)
        if (!isNaN(d.getTime())) lastActivityTime = d.getTime()
      }
    }

    // Se ainda não atingiu o threshold de dias de inatividade, pula
    if (lastActivityTime && now.getTime() - lastActivityTime < thresholdMs) {
      continue
    }

    // Avançar para a próxima etapa
    const nextStepNum = curStep + 1
    account.set('current_step', nextStepNum)
    account.set('last_step_advanced_at', now.toISOString())

    const nextStep = stepsByOrder[nextStepNum]
    if (!nextStep) {
      $app.save(account)
      continue
    }

    const stepOrder = nextStep.getInt('order')
    const stepTitle = nextStep.getString('title')
    const stepVersion = nextStep.getInt('current_version') || 1
    const rawTemplate = nextStep.getString('message_template') || ''
    const contactName = account.getString('name') || 'Amigo(a)'
    const customizedMessage = rawTemplate.replace(/\{\{\s*name\s*\}\}/gi, contactName)

    const doWhatsapp = nextStep.getBool('channel_whatsapp')
    const doEmail = nextStep.getBool('channel_email')
    const doSite = nextStep.getBool('channel_site')

    // Disparo WhatsApp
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
      evWhatsapp.set('is_automated', true)

      if (!phone || phone.length < 10) {
        evWhatsapp.set('status', 'falhou')
        evWhatsapp.set('attempts', 1)
        evWhatsapp.set('error_details', 'Telefone inválido para auto-avanço.')
      } else if (!watiEndpoint || !watiToken) {
        evWhatsapp.set('status', 'falhou')
        evWhatsapp.set('attempts', 1)
        evWhatsapp.set('error_details', 'API WATI não configurada para auto-avanço.')
      } else {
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

          if (!sentOk && attempt < 3) {
            $os.sleep(attempt * 200)
          }
        }

        evWhatsapp.set('attempts', attemptsCount)
        if (sentOk) {
          evWhatsapp.set('status', 'enviado')
        } else {
          evWhatsapp.set('status', 'falhou')
          evWhatsapp.set(
            'error_details',
            'Falha no auto-avanço WhatsApp após 3 tentativas: ' + lastErr,
          )
        }
      }
      $app.save(evWhatsapp)
    }

    // Disparo E-mail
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
      evEmail.set('is_automated', true)

      if (!email || !email.includes('@')) {
        evEmail.set('status', 'falhou')
        evEmail.set('attempts', 1)
        evEmail.set('error_details', 'E-mail inválido para auto-avanço.')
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
            ' (Avanço Automático)</p>' +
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
            '</div>' +
            '</div>'

          $app.newMailClient().send(mail)
          evEmail.set('status', 'enviado')
          evEmail.set('attempts', 1)
        } catch (mailErr) {
          evEmail.set('status', 'falhou')
          evEmail.set('attempts', 1)
          evEmail.set('error_details', 'Falha no e-mail de auto-avanço: ' + String(mailErr))
        }
      }
      $app.save(evEmail)
    }

    // Disparo Site
    if (doSite) {
      const evSite = new Record(eventsCol)
      evSite.set('account', account.id)
      evSite.set('step_order', stepOrder)
      evSite.set('step_title', stepTitle)
      evSite.set('channel', 'site')
      evSite.set('version_used', stepVersion)
      evSite.set('dispatched_message', customizedMessage)
      evSite.set('is_automated', true)

      let targetUserId = account.getString('user')
      if (!targetUserId) {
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
        evSite.set('error_details', 'Falha in-app auto-avanço: ' + String(siteErr))
      }
      $app.save(evSite)
    }

    // Se completou a etapa 8, marcar como concluído
    if (nextStepNum >= totalStepsCount) {
      account.set('progress_status', 'concluido')
      account.set('completed_at', now.toISOString())
    }

    $app.save(account)
    autoAdvancedCount++
  }

  console.log(
    '[Onboarding Auto-Advance] Concluído com sucesso. Contas auto-avançadas: ' + autoAdvancedCount,
  )
})
