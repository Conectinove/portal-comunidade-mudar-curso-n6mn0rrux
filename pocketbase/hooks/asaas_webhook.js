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

    // 3. Atualizar registro existente se encontrado em central_post_events
    if (eventRecord) {
      try {
        eventRecord.set('payment_status', normalizedStatus)
        // Adiciona evento no histórico
        $app.save(eventRecord)
      } catch (updateErr) {
        console.warn('[asaas-webhook] Erro ao atualizar status no evento:', updateErr)
      }
    }

    // 3.1 Sincronizar coleção course_payments (checkout de cursos / matrículas)
    let coursePaymentRec = null
    let coursePaymentWasConfirmed = false
    try {
      const coursePayments = $app.findRecordsByFilter(
        'course_payments',
        'asaas_payment_id = "' + paymentId + '"',
        '-created',
        1,
        0,
      )
      if (coursePayments.length > 0) {
        coursePaymentRec = coursePayments[0]
        const internalStatus = isConfirmed
          ? 'confirmed'
          : isRefunded
            ? 'refunded'
            : isOverdue
              ? 'failed'
              : 'pending'
        coursePaymentWasConfirmed =
          isConfirmed && coursePaymentRec.getString('status') !== 'confirmed'
        coursePaymentRec.set('status', internalStatus)
        $app.save(coursePaymentRec)
        console.log(
          '[asaas-webhook] course_payments atualizado:',
          coursePaymentRec.id,
          'status:',
          internalStatus,
        )

        // Se confirmado, garantir matrícula ativa do aluno
        if (isConfirmed) {
          try {
            const courseId = coursePaymentRec.getString('course')
            const userId = coursePaymentRec.getString('user')

            if (courseId && userId) {
              // 1. Tenta atualizar ou criar em course_enrollments
              try {
                const ceCol = $app.findCollectionByNameOrId('course_enrollments')
                const existingCe = $app.findRecordsByFilter(
                  'course_enrollments',
                  'course = "' + courseId + '" && user = "' + userId + '"',
                  '-created',
                  1,
                  0,
                )
                if (existingCe.length > 0) {
                  const ce = existingCe[0]
                  ce.set('status', 'active')
                  $app.save(ce)
                } else {
                  const newCe = new Record(ceCol)
                  newCe.set('course', courseId)
                  newCe.set('user', userId)
                  newCe.set('status', 'active')
                  newCe.set('progress', 0)
                  $app.save(newCe)
                }
              } catch (ceErr) {
                console.warn('[asaas-webhook] Erro em course_enrollments:', ceErr)
              }

              // 2. Tenta atualizar ou criar em enrollments (matrículas do portal acadêmico)
              try {
                const enrCol = $app.findCollectionByNameOrId('enrollments')
                const existingEnr = $app.findRecordsByFilter(
                  'enrollments',
                  'course = "' + courseId + '" && student = "' + userId + '"',
                  '-created',
                  1,
                  0,
                )
                if (existingEnr.length > 0) {
                  const enr = existingEnr[0]
                  enr.set('status', 'ativa')
                  enr.set('payment_status', 'pago')
                  $app.save(enr)
                } else {
                  const newEnr = new Record(enrCol)
                  newEnr.set('course', courseId)
                  newEnr.set('student', userId)
                  newEnr.set('status', 'ativa')
                  newEnr.set('payment_status', 'pago')
                  $app.save(newEnr)
                }
              } catch (enrErr) {
                console.warn('[asaas-webhook] Erro em enrollments:', enrErr)
              }
            }
          } catch (activateErr) {
            console.warn('[asaas-webhook] Erro ao ativar matrícula do curso:', activateErr)
          }

          // 2.1 E-mail de confirmação de compra ao comprador + WhatsApp de venda ao owner.
          // Ambos em try/catch próprios: falha em um NÃO quebra matrícula nem o outro.
          // Disparados SOMENTE na transição para confirmed (webhook PAYMENT_RECEIVED/CONFIRMED
          // do Asaas) — eventos de reenvio do mesmo pagamento não duplicam mensagem.
          if (coursePaymentWasConfirmed && !coursePaymentRec.getBool('receipt_sent')) {
            try {
              const nUserId = coursePaymentRec.getString('user')
              const nCourseId = coursePaymentRec.getString('course')
              const buyerUser = $app.findRecordById('users', nUserId)
              const buyerEmail = buyerUser.getString('email') || ''
              const buyerName = buyerUser.getString('name') || customerName
              let courseTitle = productName
              let courseSlug = ''
              try {
                const crs = $app.findRecordById('courses', nCourseId)
                courseTitle = crs.getString('title') || courseTitle
                courseSlug = crs.getString('slug') || ''
              } catch (_) {}

              const payAmount = Number(
                coursePaymentRec.getInt('amount') || Math.round(amount * 100) || 0,
              )
              const payFmt = payAmount.toLocaleString('pt-BR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })
              const payMethod = String(coursePaymentRec.getString('method') || '').toLowerCase()
              const payMethodLabel =
                payMethod === 'pix'
                  ? 'Pix'
                  : payMethod === 'boleto'
                    ? 'Boleto bancário'
                    : payMethod === 'cartao' || payMethod === 'credito'
                      ? 'Cartão de crédito'
                      : payMethod || 'Não informado'
              // FRENTE 3: parcelas + cupom no corpo do recibo.
              const payInstallments = coursePaymentRec.getInt('installments') || 1
              const payCoupon = String(coursePaymentRec.getString('coupon_code') || '').trim()

              // Link de acesso: página de agradecimento /obrigado?token=<asaas_payment_id ou id>
              // (mesmo formato que a página Obrigado.tsx já aceita) + área do aluno.
              const siteUrl =
                ($os.getenv('SITE_URL') || '').trim() || 'https://comunidade.mudarcurso.com.br'
              const obrigadoRef = paymentId || coursePaymentRec.id
              const obrigadoUrl = siteUrl + '/obrigado?token=' + encodeURIComponent(obrigadoRef)
              const alunoUrl = siteUrl + '/aluno'

              // ---- FRENTE 1: e-mail transacional ao comprador (padrão $app.newMailClient())
              try {
                if (buyerEmail) {
                  const message = new MailerMessage()
                  message.setFrom({
                    address: $os.getenv('MAILER_FROM') || 'nao-responder@mudarcurso.com.br',
                  })
                  message.setTo([{ address: buyerEmail }])
                  message.setSubject('✅ Pagamento confirmado: ' + courseTitle)
                  message.setHtml(
                    '<p>Olá' +
                      (buyerName ? ', ' + buyerName : '') +
                      '!</p>' +
                      '<p>Recebemos seu pagamento de <strong>R$ ' +
                      payFmt +
                      '</strong> e sua matrícula no curso <strong>' +
                      courseTitle +
                      '</strong> já está ativa. 🎉</p>' +
                      '<p>• Curso: ' +
                      courseTitle +
                      '<br>' +
                      '• Valor pago: R$ ' +
                      payFmt +
                      '<br>' +
                      '• Forma de pagamento: ' +
                      payMethodLabel +
                      (payInstallments > 1 ? ' em ' + payInstallments + 'x' : ' (à vista)') +
                      '</p>' +
                      (payCoupon
                        ? '<p>• Cupom aplicado: <strong>' +
                          payCoupon +
                          '</strong> — desconto já aplicado no valor acima.</p>'
                        : '') +
                      '<div style="text-align: center; margin: 24px 0 10px;"><a href="' +
                      obrigadoUrl +
                      '" style="background: linear-gradient(135deg, #8b5cf6, #6d28d9); color: #ffffff; font-weight: bold; text-decoration: none; padding: 12px 26px; border-radius: 9999px; display: inline-block; font-size: 14px;">Ver confirmação da compra</a></div>' +
                      '<div style="text-align: center; margin: 0 0 24px;"><a href="' +
                      alunoUrl +
                      '" style="color: #6d28d9; font-weight: bold; text-decoration: none; font-size: 14px;">ou acesse diretamente a área do aluno</a></div>' +
                      '<p>Bons estudos!<br>Equipe MudarCurso</p>',
                  )
                  $app.newMailClient().send(message)
                  console.log(
                    '[asaas-webhook] E-mail de confirmação de curso enviado para:',
                    buyerEmail,
                  )
                } else {
                  console.warn(
                    '[asaas-webhook] Comprador sem e-mail; e-mail de confirmação não enviado.',
                  )
                }
              } catch (mailErr) {
                console.warn(
                  '[asaas-webhook] Falha ao enviar e-mail de confirmação (não bloqueia):',
                  mailErr,
                )
              }

              // FRENTE 3: flag anti-duplicação receipt_sent — marca APÓS o envio
              // bem-sucedido do recibo (re-confirmações do mesmo pagamento não reenviam).
              try {
                coursePaymentRec.set('receipt_sent', true)
                $app.save(coursePaymentRec)
              } catch (rsErr) {
                console.warn('[asaas-webhook] Falha ao marcar receipt_sent (não bloqueia):', rsErr)
              }

              // ---- FRENTE 2: WhatsApp do owner via conectores Skip Cloud (modo owner).
              // Destino: WHATSAPP_OWNER_NUMBER (env) ou app_settings key="whatsapp_config".
              // Falha aqui não interfere nem no e-mail nem na matrícula.
              try {
                let waDest = ($os.getenv('WHATSAPP_OWNER_NUMBER') || '').trim()
                let waPhoneId = ($os.getenv('WHATSAPP_PHONE_NUMBER_ID') || '').trim()
                if (!waDest || !waPhoneId) {
                  try {
                    const wrec = $app.findFirstRecordByFilter(
                      'app_settings',
                      "key = 'whatsapp_config'",
                    )
                    const wparsed = JSON.parse(wrec.getString('value_text') || '{}')
                    if (!waDest)
                      waDest = String(wparsed.owner_number || wparsed.phone_number || '').trim()
                    if (!waPhoneId) waPhoneId = String(wparsed.phone_number_id || '').trim()
                  } catch (wcfgErr) {
                    console.warn(
                      '[asaas-webhook] whatsapp_config ausente/inválida (ignorado):',
                      wcfgErr,
                    )
                  }
                }
                if (waDest && waPhoneId) {
                  const waText =
                    '💰 Venda confirmada!\n\n' +
                    '📚 Curso: ' +
                    courseTitle +
                    '\n' +
                    '💵 Valor: R$ ' +
                    payFmt +
                    '\n' +
                    '👤 Comprador: ' +
                    buyerName +
                    '\n' +
                    '📧 E-mail: ' +
                    (buyerEmail || '(não informado)') +
                    '\n' +
                    '💳 Pagamento: ' +
                    payMethodLabel +
                    ' (Asaas ' +
                    paymentId +
                    ')'
                  const waRes = $connectors.executeAsOwner('WHATSAPP_SEND_MESSAGE', {
                    text: waText,
                    to_number: waDest,
                    phone_number_id: waPhoneId,
                  })
                  if (waRes && waRes.successful) {
                    console.log('[asaas-webhook] WhatsApp de venda enviado ao owner:', paymentId)
                  } else {
                    console.warn(
                      '[asaas-webhook] WhatsApp do owner recusado:',
                      waRes && waRes.error,
                    )
                  }
                } else {
                  console.warn(
                    '[asaas-webhook] WhatsApp do owner não configurado (WHATSAPP_OWNER_NUMBER/WHATSAPP_PHONE_NUMBER_ID ou app_settings whatsapp_config) — mensagem não enviada.',
                  )
                }
              } catch (waErr) {
                console.warn(
                  '[asaas-webhook] Falha ao enviar WhatsApp ao owner (não bloqueia):',
                  waErr,
                )
              }
            } catch (buyerErr) {
              console.warn(
                '[asaas-webhook] Erro não-bloqueante nas notificações de confirmação:',
                buyerErr,
              )
            }
          }
        }
      }
    } catch (cpErr) {
      console.warn('[asaas-webhook] Erro ao buscar course_payments:', cpErr)
    }

    // 3.15 FRENTE 2b: assinatura do plano de cursos (R$ 49,90/mês). Ao confirmar o
    // pagamento da assinatura, marca active em plan_subscriptions e libera matrícula
    // em TODOS os cursos com included_in_plan = true. Nunca bloqueia o webhook.
    try {
      const subIdFromPayment = String(payment.subscription || payload.subscription || '')
      if (subIdFromPayment) {
        let planRec = null
        try {
          planRec = $app.findFirstRecordByFilter(
            'plan_subscriptions',
            'asaas_subscription_id = "' + subIdFromPayment.replace(/"/g, '') + '"',
            '-created',
          )
        } catch (_) {}
        if (!planRec && customerEmail) {
          try {
            planRec = $app.findFirstRecordByFilter(
              'plan_subscriptions',
              'email = "' + customerEmail.replace(/"/g, '') + '" && status != "canceled"',
              '-created',
            )
          } catch (_) {}
        }
        if (planRec) {
          let planUserId = planRec.getString('user') || ''
          if (!planUserId && customerEmail) {
            try {
              const uMatch = $app.findRecordsByFilter(
                'users',
                'email = "' + customerEmail.replace(/"/g, '') + '"',
                'created',
                1,
                0,
              )
              if (uMatch.length > 0) planUserId = uMatch[0].id
            } catch (_) {}
          }

          if (isConfirmed) {
            try {
              if (planUserId && planRec.getString('user') !== planUserId) {
                planRec.set('user', planUserId)
              }
              if (planRec.getString('status') !== 'active') {
                planRec.set('status', 'active')
              }
              $app.save(planRec)
              console.log('[asaas-webhook] Assinatura do plano ativada:', planRec.id)
            } catch (pSaveErr) {
              console.warn('[asaas-webhook] Erro ao ativar plan_subscriptions:', pSaveErr)
            }

            // Libera matrícula nos cursos inclusos no plano
            if (planUserId) {
              try {
                const planCourses = $app.findRecordsByFilter(
                  'courses',
                  'included_in_plan = true',
                  'created',
                  500,
                  0,
                )
                for (const pc of planCourses) {
                  const pcId = pc.id
                  try {
                    const ceCol = $app.findCollectionByNameOrId('course_enrollments')
                    let ceExists = false
                    try {
                      const ceFound = $app.findRecordsByFilter(
                        'course_enrollments',
                        'course = "' + pcId + '" && user = "' + planUserId + '"',
                        'created',
                        1,
                        0,
                      )
                      ceExists = ceFound.length > 0
                      if (ceExists) {
                        const ce = ceFound[0]
                        if (ce.getString('status') !== 'active') {
                          ce.set('status', 'active')
                          $app.save(ce)
                        }
                      }
                    } catch (_) {}
                    if (!ceExists) {
                      const newCe = new Record(ceCol)
                      newCe.set('course', pcId)
                      newCe.set('user', planUserId)
                      newCe.set('status', 'active')
                      newCe.set('progress', 0)
                      $app.save(newCe)
                    }
                  } catch (ceLoopErr) {
                    console.warn('[asaas-webhook] matrícula plano (course_enrollments):', ceLoopErr)
                  }
                  try {
                    const enrCol = $app.findCollectionByNameOrId('enrollments')
                    let enrExists = false
                    try {
                      const enrFound = $app.findRecordsByFilter(
                        'enrollments',
                        'course = "' + pcId + '" && student = "' + planUserId + '"',
                        'created',
                        1,
                        0,
                      )
                      enrExists = enrFound.length > 0
                      if (enrExists) {
                        const enr = enrFound[0]
                        if (enr.getString('status') !== 'ativa') {
                          enr.set('status', 'ativa')
                          enr.set('payment_status', 'pago')
                          $app.save(enr)
                        }
                      }
                    } catch (_) {}
                    if (!enrExists) {
                      const newEnr = new Record(enrCol)
                      newEnr.set('course', pcId)
                      newEnr.set('student', planUserId)
                      newEnr.set('status', 'ativa')
                      newEnr.set('payment_status', 'pago')
                      $app.save(newEnr)
                    }
                  } catch (enrLoopErr) {
                    console.warn('[asaas-webhook] matrícula plano (enrollments):', enrLoopErr)
                  }
                }
                console.log(
                  '[asaas-webhook] Matrículas liberadas nos cursos inclusos para:',
                  planUserId,
                )
              } catch (planCoursesErr) {
                console.warn('[asaas-webhook] Erro ao listar cursos do plano:', planCoursesErr)
              }

              // E-mail de confirmação da assinatura do plano (recibo).
              try {
                let mailTo = customerEmail
                let mailName = customerName
                if (planUserId) {
                  try {
                    const pu = $app.findRecordById('users', planUserId)
                    if (pu.getString('email')) mailTo = pu.getString('email')
                    if (pu.getString('name')) mailName = pu.getString('name')
                  } catch (_) {}
                }
                if (mailTo) {
                  const planValue = Number(planRec.getInt('value') || 49.9)
                  const planFmt = planValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                  const planCoupon = String(planRec.getString('coupon_code') || '').trim()
                  const planPayType = String(planRec.getString('payment_type') || '')
                  const planPayLabel =
                    planPayType === 'pix'
                      ? 'Pix'
                      : planPayType === 'boleto'
                        ? 'Boleto bancário'
                        : 'Cartão de crédito'
                  const message = new MailerMessage()
                  message.setFrom({
                    address: $os.getenv('MAILER_FROM') || 'nao-responder@mudarcurso.com.br',
                  })
                  message.setTo([{ address: mailTo }])
                  message.setSubject('✅ Assinatura do plano ativada — MudarCurso')
                  message.setHtml(
                    '<p>Olá' +
                      (mailName ? ', ' + mailName : '') +
                      '!</p>' +
                      '<p>Recebemos o pagamento da sua <strong>assinatura do plano de cursos</strong> e ela já está ativa. 🎉</p>' +
                      '<p>• Valor: R$ ' +
                      planFmt +
                      '/mês<br>' +
                      '• Forma de pagamento: ' +
                      planPayLabel +
                      '<br>' +
                      (planCoupon
                        ? '• Cupom aplicado: <strong>' + planCoupon + '</strong><br>'
                        : '') +
                      '• Renovação automática: mensal</p>' +
                      '<p>Os cursos inclusos no plano já estão liberados na sua conta.</p>' +
                      '<p>Equipe MudarCurso</p>',
                  )
                  $app.newMailClient().send(message)
                  console.log('[asaas-webhook] E-mail de assinatura do plano enviado:', mailTo)
                }
              } catch (planMailErr) {
                console.warn('[asaas-webhook] Falha e-mail plano (não bloqueia):', planMailErr)
              }
            }
          } else if (isOverdue && planRec.getString('status') === 'active') {
            try {
              planRec.set('status', 'canceled')
              $app.save(planRec)
              console.log(
                '[asaas-webhook] Assinatura do plano cancelada por inadimplência:',
                planRec.id,
              )
            } catch (pCancelErr) {
              console.warn('[asaas-webhook] Erro ao cancelar plan_subscriptions:', pCancelErr)
            }
          }
        }
      }
    } catch (planSubErr) {
      console.warn('[asaas-webhook] Erro ao processar assinatura do plano:', planSubErr)
    }

    // 3.2 Assinatura Premium (R$ 29,90/mês) — ativa o Premium quando o pagamento
    // da assinatura é confirmado. Mapeamento gravado em app_settings pelo hook
    // asaas_premium_subscription.js (key = "premium_sub_" + subscriptionId).
    try {
      const subscriptionId = String(payment.subscription || payload.subscription || '')
      if (subscriptionId) {
        const mapKey = 'premium_sub_' + subscriptionId
        const maps = $app.findRecordsByFilter(
          'app_settings',
          'key = "' + mapKey + '"',
          'created',
          1,
          0,
        )
        if (maps.length > 0) {
          let premiumUserId = ''
          try {
            const mapData = JSON.parse(maps[0].getString('value_text') || '{}')
            premiumUserId = mapData.user_id || ''
          } catch (_) {}

          // Fallback: localizar o usuário pelo e-mail do pagador
          if (!premiumUserId && customerEmail) {
            const userMatch = $app.findRecordsByFilter(
              'users',
              'email = "' + customerEmail.replace(/"/g, '') + '"',
              'created',
              1,
              0,
            )
            if (userMatch.length > 0) premiumUserId = userMatch[0].id
          }

          if (isConfirmed && premiumUserId) {
            try {
              const premiumUser = $app.findRecordById('users', premiumUserId)
              if ((premiumUser.getString('role') || '') !== 'estudante_premium') {
                premiumUser.set('role', 'estudante_premium')
                $app.save(premiumUser)
                console.log('[asaas-webhook] Premium ativado para usuário:', premiumUserId)
              }
              // Atualiza o mapeamento como ativo
              maps[0].set(
                'value_text',
                JSON.stringify({
                  user_id: premiumUserId,
                  email: customerEmail,
                  status: 'active',
                  activated_at: new Date().toISOString(),
                }),
              )
              $app.save(maps[0])
            } catch (premErr) {
              console.warn('[asaas-webhook] Erro ao ativar Premium:', premErr)
            }
          } else if (isOverdue && premiumUserId) {
            try {
              const premiumUser = $app.findRecordById('users', premiumUserId)
              // Inadimplência da assinatura: rebaixa para estudante comum
              if ((premiumUser.getString('role') || '') === 'estudante_premium') {
                premiumUser.set('role', 'estudante')
                $app.save(premiumUser)
                console.log('[asaas-webhook] Premium removido por inadimplência:', premiumUserId)
              }
            } catch (overdueErr) {
              console.warn('[asaas-webhook] Erro ao remover Premium por inadimplência:', overdueErr)
            }
          }

          // 3.2.1 E-mail transacional da assinatura premium (confirmação).
          // Nunca quebra a promoção: todo o envio está em try/catch próprio.
          if (isConfirmed && maps.length > 0 && premiumUserId) {
            try {
              let mailTo = customerEmail
              let mailName = customerName
              try {
                const pu = $app.findRecordById('users', premiumUserId)
                if (pu.getString('email')) mailTo = pu.getString('email')
                if (pu.getString('name')) mailName = pu.getString('name')
              } catch (_) {}

              let subValue = 29.9
              let subCoupon = null
              try {
                const md = JSON.parse(maps[0].getString('value_text') || '{}')
                if (md.value) subValue = Number(md.value)
                if (md.coupon) subCoupon = md.coupon
              } catch (_) {}

              const fmt = subValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
              const message = new MailerMessage()
              message.setFrom({
                address: $os.getenv('MAILER_FROM') || 'nao-responder@mudarcurso.com.br',
              })
              message.setTo([{ address: mailTo }])
              message.setSubject('Bem-vindo ao Premium! Sua assinatura está ativa 🎉')
              message.setHtml(
                '<p>Olá' +
                  (mailName ? ', ' + mailName : '') +
                  '!</p>' +
                  '<p>Recebemos seu pagamento e sua <strong>assinatura Premium da comunidade MudarCurso</strong> já está ativa.</p>' +
                  '<p>• Plano: Premium mensal<br>' +
                  '• Valor: R$ ' +
                  fmt +
                  '/mês' +
                  (subCoupon ? '<br>• Cupom aplicado: ' + subCoupon.code : '') +
                  '<br>' +
                  '• Renovação automática: mensal</p>' +
                  '<p>O que vem agora: aproveite conteúdos premium, IA avançada ilimitada e prioridade na comunidade!</p>' +
                  '<p>Equipe MudarCurso</p>',
              )
              $app.newMailClient().send(message)
              console.log('[asaas-webhook] E-mail de assinatura premium enviado para:', mailTo)
            } catch (mailErr) {
              console.warn(
                '[asaas-webhook] Falha ao enviar e-mail premium (não bloqueia):',
                mailErr,
              )
            }
          }
        }
      }
    } catch (premMapErr) {
      console.warn('[asaas-webhook] Erro ao processar assinatura premium:', premMapErr)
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

        // 5.2 Notificação Telegram de pagamento PIX confirmado (padrão coupon_notify.js).
        // Silencioso sem telegram_config em app_settings; nunca quebra o webhook.
        try {
          const billingType = String(payment.billingType || '').toUpperCase()
          if (billingType === 'PIX') {
            let tcfg = { token: '', chat_id: '' }
            try {
              const trec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
              const tparsed = JSON.parse(trec.getString('value_text') || '{}')
              tcfg = {
                token: tparsed.token || '',
                chat_id: tparsed.chat_id || tparsed.chatId || '',
              }
            } catch (tcfgErr) {
              console.warn('[asaas-webhook] telegram_config ausente/inválida (ignorado):', tcfgErr)
            }
            if (tcfg.token && tcfg.chat_id) {
              const tgText =
                '✅ Pagamento PIX confirmado!\n\n' +
                '💰 Valor: R$ ' +
                formattedPrice +
                '\n' +
                '👤 Comprador: ' +
                customerName +
                '\n' +
                '📧 E-mail: ' +
                (customerEmail || '(não informado)') +
                '\n' +
                '📦 Produto: ' +
                productName +
                '\n' +
                '🆔 Pagamento: ' +
                paymentId
              const tgRes = $http.send({
                url: 'https://api.telegram.org/bot' + tcfg.token + '/sendMessage',
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ chat_id: tcfg.chat_id, text: tgText }),
              })
              if (tgRes.status < 200 || tgRes.status >= 300) {
                console.warn(
                  '[asaas-webhook] Telegram recusou PIX (' +
                    tgRes.status +
                    '): ' +
                    (tgRes.raw || ''),
                )
              } else {
                console.log('[asaas-webhook] Notificação Telegram PIX enviada:', paymentId)
              }
            }
          }
        } catch (tgErr) {
          console.warn('[asaas-webhook] Erro não-bloqueante ao notificar Telegram PIX:', tgErr)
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
