/**
 * Servidor Skip Cloud / PocketBase - Webhook e Status do Asaas
 * Rota 1: POST /backend/v1/asaas/webhook
 * Rota 2: GET /backend/v1/asaas/status
 * Rota 3: POST /backend/v1/asaas/settings
 */

routerAdd('POST', '/backend/v1/asaas/settings', (c) => {
  try {
    const reqInfo = c.requestInfo()
    const data = (reqInfo && reqInfo.body) || {}

    // Salva em app_settings (coleção garantida no schema com key/value_text)
    try {
      const settingsCol = $app.findCollectionByNameOrId('app_settings')
      let rec = null
      const existing = $app.findRecordsByFilter(
        'app_settings',
        'key = "asaas_sales_funnel"',
        'created',
        1,
        0,
      )
      if (existing.length > 0) {
        rec = existing[0]
      } else {
        rec = new Record(settingsCol)
        rec.set('key', 'asaas_sales_funnel')
      }
      rec.set(
        'value_text',
        JSON.stringify({
          enablePix: data.enablePix !== false,
          enableBoleto: data.enableBoleto !== false,
          enableCard: data.enableCard !== false,
          authorCommissionPercent: Number(data.authorCommissionPercent) || 10,
          updatedAt: new Date().toISOString(),
        }),
      )
      $app.save(rec)
    } catch (saveErr) {
      console.warn('[asaas-settings] Falha ao persistir em app_settings:', saveErr)
    }

    return c.json(200, { success: true })
  } catch (err) {
    return c.json(500, { error: 'Erro ao salvar configurações do Asaas.' })
  }
})

routerAdd('POST', '/backend/v1/asaas/webhook', (c) => {
  try {
    const reqInfo = c.requestInfo()
    const headers = (reqInfo && reqInfo.headers) || {}
    const body = (reqInfo && reqInfo.body) || {}

    // 1. Validação de token de webhook se configurado
    const expectedToken = ($os.getenv('ASAAS_WEBHOOK_TOKEN') || '').trim()
    const receivedToken = (
      headers['asaas-access-token'] ||
      headers['Asaas-Access-Token'] ||
      headers['authorization'] ||
      headers['Authorization'] ||
      ''
    ).trim()

    if (expectedToken && receivedToken !== expectedToken) {
      console.warn('[asaas-webhook] Token de validação inválido do Asaas.')
      return c.json(401, { error: 'Token de webhook inválido.' })
    }

    const payload = body || {}
    const event = String(payload.event || '').toUpperCase()
    const payment = payload.payment || {}
    const paymentId = payment.id || ''

    if (!event || !paymentId) {
      return c.json(400, { error: 'Payload de webhook incompleto (faltando event ou payment.id).' })
    }

    console.log('[asaas-webhook] Evento recebido:', event, 'Payment ID:', paymentId)

    // Mapear status Asaas para status normalizado
    let normalizedStatus = 'pending'
    let isConfirmed = false
    let isRefunded = false
    let isOverdue = false

    if (event === 'PAYMENT_RECEIVED' || event === 'PAYMENT_CONFIRMED') {
      normalizedStatus = 'paga'
      isConfirmed = true
    } else if (event === 'PAYMENT_OVERDUE') {
      normalizedStatus = 'vencida'
      isOverdue = true
    } else if (event === 'PAYMENT_REFUNDED' || event === 'PAYMENT_CHARGEBACK_REQUESTED') {
      normalizedStatus = 'reembolsada'
      isRefunded = true
    } else if (event === 'PAYMENT_DELETED') {
      normalizedStatus = 'cancelada'
    }

    // 2. Localizar registro correspondente em central_post_events
    let eventRecord = null
    let postId = ''
    let blockId = ''
    let customerName = payment.customerName || payment.clientName || 'Cliente'
    let customerEmail = payment.customerEmail || ''
    let amount = Number(payment.value || payment.netValue || 0)
    let productName = payment.description || 'Produto'

    try {
      // Procura evento por payment_id
      const records = $app.findRecordsByFilter(
        'central_post_events',
        'payment_id = "' + paymentId + '"',
        '-created',
        1,
        0,
      )
      if (records.length > 0) {
        eventRecord = records[0]
        postId = eventRecord.getString('post') || ''
        blockId = eventRecord.getString('block_id') || ''
        customerName = eventRecord.getString('customer_name') || customerName
        customerEmail = eventRecord.getString('customer_email') || customerEmail
        if (!amount) amount = eventRecord.getInt('amount_cents') / 100
      } else {
        // Tenta buscar por externalReference (ex: central_post_POSTID_BLOCKID_TIMESTAMP)
        const extRef = payment.externalReference || ''
        if (extRef.startsWith('central_post_')) {
          const parts = extRef.split('_')
          if (parts.length >= 3) {
            postId = parts[2]
            blockId = parts[3] || ''
          }
        }
      }
    } catch (findErr) {
      console.warn('[asaas-webhook] Erro ao buscar evento existente:', findErr)
    }

    // 3. Atualizar registro existente se encontrado
    if (eventRecord) {
      try {
        eventRecord.set('payment_status', normalizedStatus)
        // Adiciona evento no histórico
        $app.save(eventRecord)
      } catch (updateErr) {
        console.warn('[asaas-webhook] Erro ao atualizar status no evento:', updateErr)
      }
    }

    // 4. Registrar novo evento específico de pagamento confirmado/atualizado em central_post_events
    try {
      const eventsCol = $app.findCollectionByNameOrId('central_post_events')
      const newEvt = new Record(eventsCol)
      newEvt.set('post', postId || null)
      newEvt.set(
        'event_type',
        isConfirmed ? 'checkout_payment_confirmed' : 'checkout_' + event.toLowerCase(),
      )
      newEvt.set('block_id', blockId || '')
      newEvt.set('channel', (eventRecord && eventRecord.getString('channel')) || 'direct')
      newEvt.set('customer_name', customerName)
      newEvt.set('customer_email', customerEmail)
      newEvt.set('payment_method', payment.billingType || 'PIX')
      newEvt.set('payment_id', paymentId)
      newEvt.set('payment_status', normalizedStatus)
      newEvt.set('amount_cents', Math.round(amount * 100))
      newEvt.set(
        'metadata',
        JSON.stringify({
          event: event,
          paymentDate: payment.paymentDate || payment.clientPaymentDate || new Date().toISOString(),
          invoiceUrl: payment.invoiceUrl || '',
        }),
      )
      $app.save(newEvt)
    } catch (saveEvtErr) {
      console.warn('[asaas-webhook] Erro ao gravar novo evento de pagamento:', saveEvtErr)
    }

    // 5. Se o pagamento foi CONFIRMADO (PAYMENT_RECEIVED / PAYMENT_CONFIRMED), disparar notificações de venda definitiva
    if (isConfirmed) {
      try {
        const notifCol = $app.findCollectionByNameOrId('notifications')
        let authorId = ''
        let postTitle = 'Publicação'

        if (postId) {
          try {
            const postRec = $app.findRecordById('central_posts', postId)
            if (postRec) {
              authorId = postRec.getString('author') || ''
              postTitle = postRec.getString('title') || 'Publicação'
            }
          } catch (_) {}
        }

        const formattedPrice = amount.toLocaleString('pt-BR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })

        // 5.1 Auto-ativar Onboarding do Aluno correspondente à matrícula/compra
        try {
          let customerUserId = ''
          if (customerEmail) {
            const userMatch = $app.findRecordsByFilter(
              'users',
              'email = "' + customerEmail.replace(/"/g, '') + '"',
              'created',
              1,
              0,
            )
            if (userMatch.length > 0) {
              customerUserId = userMatch[0].id
            }
          }

          if (customerUserId) {
            const progCol = $app.findCollectionByNameOrId('student_onboarding_progress')
            const existingProgress = $app.findRecordsByFilter(
              'student_onboarding_progress',
              'user = "' + customerUserId + '"',
              'created',
              1,
              0,
            )

            if (existingProgress.length > 0) {
              const rec = existingProgress[0]
              rec.set('course_title', productName)
              rec.set('enrollment_type', 'pago')
              rec.set('skipped', false)
              $app.save(rec)
            } else {
              const newProg = new Record(progCol)
              newProg.set('user', customerUserId)
              newProg.set('course_title', productName)
              newProg.set('enrollment_type', 'pago')
              newProg.set('guided_tour_done', true)
              newProg.set('watched_tutorials', JSON.stringify([]))
              newProg.set('completed_missions', JSON.stringify(['missao-1']))
              newProg.set('claimed_xp_missions', JSON.stringify(['missao-1']))
              newProg.set('total_xp_earned', 100)
              newProg.set('skipped', false)
              newProg.set('completed', false)
              $app.save(newProg)
            }
          }
        } catch (onboardingErr) {
          console.warn(
            '[asaas-webhook] Erro não-bloqueante ao auto-ativar onboarding:',
            onboardingErr,
          )
        }

        // Notificar autor do post
        if (authorId) {
          try {
            const authorNotif = new Record(notifCol)
            authorNotif.set('user', authorId)
            authorNotif.set(
              'title',
              '🎉 Pagamento Aprovado! R$ ' + formattedPrice + ' recebido por ' + productName,
            )
            authorNotif.set(
              'body',
              'O pagamento de ' +
                customerName +
                ' (' +
                customerEmail +
                ') foi confirmado via Asaas na sua publicação "' +
                postTitle +
                '". Verifique suas métricas no Funil de Vendas!',
            )
            authorNotif.set('read', false)
            $app.save(authorNotif)
          } catch (authErr) {
            console.warn('[asaas-webhook] Erro ao notificar autor:', authErr)
          }
        }

        // Notificar admins
        try {
          const admins = $app.findRecordsByFilter(
            'users',
            'role = "admin_master"',
            'created',
            10,
            0,
          )
          for (let i = 0; i < admins.length; i++) {
            const adm = admins[i]
            if (adm.id !== authorId) {
              const admNotif = new Record(notifCol)
              admNotif.set('user', adm.id)
              admNotif.set('title', '🎉 Pagamento Confirmado na Central: R$ ' + formattedPrice)
              admNotif.set(
                'body',
                'Comprador: ' +
                  customerName +
                  ' • Post: "' +
                  postTitle +
                  '" • Transação Asaas: ' +
                  paymentId,
              )
              admNotif.set('read', false)
              $app.save(admNotif)
            }
          }
        } catch (admErr) {
          console.warn('[asaas-webhook] Erro ao notificar admins:', admErr)
        }
      } catch (notifErr) {
        console.warn(
          '[asaas-webhook] Erro geral ao disparar notificações de confirmação:',
          notifErr,
        )
      }
    }

    return c.json(200, {
      received: true,
      event: event,
      paymentId: paymentId,
      status: normalizedStatus,
    })
  } catch (err) {
    console.error('[asaas-webhook] Erro crítico no webhook:', err)
    return c.json(500, {
      error: 'Erro interno ao processar webhook do Asaas.',
      details: String(err && err.message ? err.message : err),
    })
  }
})
