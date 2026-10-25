// pocketbase/hooks/asaas_central_product_checkout.js
// Endpoint seguro para criação de cobrança de produtos nos posts da Central via Asaas.
// Usa prefixo obrigatório /backend/v1/ e e.requestInfo() do PocketBase v0.23+.
// Trata ausência da ASAAS_API_KEY com fallback elegante (configured: false, status: "pending_config").

routerAdd('POST', '/backend/v1/central/product-checkout', (c) => {
  let body = {}
  try {
    const info = c.requestInfo()
    body = (info && info.body) || {}
  } catch (e) {
    body = {}
  }

  const apiKey = $os.getenv('ASAAS_API_KEY') || ''
  const isKeyConfigured = Boolean(apiKey && apiKey.trim().length > 10)

  const productName = (body.product_name || 'Produto Central MudarCurso').toString().trim()
  const rawAmount = parseFloat(body.amount)
  const amount = !isNaN(rawAmount) && rawAmount > 0 ? Math.round(rawAmount * 100) / 100 : 497.0
  const customerEmail = (body.customer_email || '').toString().trim()
  const customerName = (body.customer_name || 'Cliente Comunidade MudarCurso').toString().trim()
  const customerCpfCnpj = (body.customer_cpf_cnpj || '').toString().trim()
  const paymentMethod = (body.payment_method || 'PIX').toString().toUpperCase()
  const postId = (body.post_id || '').toString().trim()
  const blockId = (body.block_id || '').toString().trim()
  const quantity = Math.max(1, parseInt(body.quantity, 10) || 1)
  const totalAmount = Math.round(amount * quantity * 100) / 100

  // Se a chave não estiver configurada no painel Skip Cloud:
  // Responder status 200 com flag configured: false para o frontend exibir o estado elegante.
  if (!isKeyConfigured) {
    return c.json(200, {
      configured: false,
      status: 'pending_config',
      message:
        'Checkout em configuração — o administrador ainda precisa conectar a chave ASAAS_API_KEY no painel de segredos.',
      product: {
        name: productName,
        unit_amount: amount,
        quantity: quantity,
        total_amount: totalAmount,
        currency: 'BRL',
      },
      instructions:
        'Adicione o segredo ASAAS_API_KEY nas Configurações do Skip Cloud para ativar a cobrança real.',
    })
  }

  // Chave presente: validação dos dados essenciais para o Asaas
  if (!customerEmail || !customerEmail.includes('@')) {
    return c.json(400, {
      error: 'E-mail do pagador é obrigatório para gerar a cobrança.',
      code: 'MISSING_CUSTOMER_EMAIL',
    })
  }

  try {
    const asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').toLowerCase()
    const asaasBaseUrl =
      asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'

    // 1. Buscar ou criar cliente no Asaas
    let customerId = ''
    try {
      const searchRes = $http.send({
        url: asaasBaseUrl + '/customers?email=' + encodeURIComponent(customerEmail),
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          access_token: apiKey,
        },
      })
      if (searchRes.statusCode === 200) {
        const found = JSON.parse(searchRes.raw).data || []
        if (found.length > 0) {
          customerId = found[0].id
        }
      }
    } catch (e) {
      // continua para criação
    }

    if (!customerId) {
      const custPayload = {
        name: customerName,
        email: customerEmail,
      }
      if (customerCpfCnpj) {
        custPayload.cpfCnpj = customerCpfCnpj.replace(/\D/g, '')
      }
      const createCustRes = $http.send({
        url: asaasBaseUrl + '/customers',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          access_token: apiKey,
        },
        body: JSON.stringify(custPayload),
      })

      if (createCustRes.statusCode >= 200 && createCustRes.statusCode < 300) {
        customerId = JSON.parse(createCustRes.raw).id
      } else {
        return c.json(400, {
          error: 'Falha ao registrar cliente no gateway de pagamento Asaas.',
          details: createCustRes.raw,
        })
      }
    }

    // 2. Mapear método de cobrança do Asaas
    let billingType = 'PIX'
    if (paymentMethod === 'CARTAO' || paymentMethod === 'CREDIT_CARD') {
      billingType = 'CREDIT_CARD'
    } else if (paymentMethod === 'BOLETO' || paymentMethod === 'BANK_SLIP') {
      billingType = 'BOLETO'
    } else {
      billingType = 'PIX'
    }

    // Vencimento padrão: hoje + 3 dias
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + 3)
    const dueDateStr = dueDate.toISOString().split('T')[0]

    const paymentPayload = {
      customer: customerId,
      billingType: billingType,
      value: totalAmount,
      dueDate: dueDateStr,
      description:
        'Compra: ' +
        productName +
        (quantity > 1 ? ' (' + quantity + 'x)' : '') +
        ' • Portal MudarCurso',
      externalReference:
        'central_post_' + (postId || 'unknown') + '_' + (blockId || 'prod') + '_' + Date.now(),
    }

    const payRes = $http.send({
      url: asaasBaseUrl + '/payments',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        access_token: apiKey,
      },
      body: JSON.stringify(paymentPayload),
    })

    if (payRes.statusCode < 200 || payRes.statusCode >= 300) {
      return c.json(400, {
        error: 'Erro retornado pelo Asaas ao gerar cobrança.',
        details: payRes.raw,
      })
    }

    const paymentData = JSON.parse(payRes.raw)
    const paymentId = paymentData.id
    const invoiceUrl = paymentData.invoiceUrl || paymentData.bankSlipUrl || ''
    const bankSlipUrl = paymentData.bankSlipUrl || ''
    const bankSlipCode = paymentData.identificationField || paymentData.nossoNumero || ''

    // 3. Se for PIX, buscar QR Code e copia-e-cola nativo
    let pixQrCode = ''
    let pixCopyPaste = ''
    if (billingType === 'PIX' && paymentId) {
      try {
        const pixRes = $http.send({
          url: asaasBaseUrl + '/payments/' + paymentId + '/pixQrCode',
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            access_token: apiKey,
          },
        })
        if (pixRes.statusCode === 200) {
          const pixData = JSON.parse(pixRes.raw)
          pixQrCode = pixData.encodedImage ? 'data:image/png;base64,' + pixData.encodedImage : ''
          pixCopyPaste = pixData.payload || ''
        }
      } catch (e) {
        // Se falhar o QR específico, usa o invoiceUrl
      }
    }

    // 4. Se a cobrança real foi gerada com sucesso, notificar autor do post e admin_master no sininho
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

      const formattedPrice = totalAmount.toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })

      // Função auxiliar para verificar preferência de vendas
      function isSalesNotifEnabled(userId) {
        try {
          const prefRecs = $app.findRecordsByFilter(
            'user_notification_prefs',
            'user = "' + userId + '"',
            'created',
            1,
            0,
          )
          if (prefRecs.length > 0) {
            return prefRecs[0].getBool('sales') !== false
          }
        } catch (_) {}
        return true
      }

      // 4.1 Notificar o Autor do Post
      if (authorId && isSalesNotifEnabled(authorId)) {
        try {
          const authorNotif = new Record(notifCol)
          authorNotif.set('user', authorId)
          authorNotif.set(
            'title',
            '💰 Nova venda! Seu produto ' + productName + ' foi comprado por R$ ' + formattedPrice,
          )
          authorNotif.set(
            'body',
            'Cobrança gerada com sucesso para ' +
              customerName +
              ' (' +
              customerEmail +
              ') na publicação "' +
              postTitle +
              '". Acompanhe seus resultados e conversões no Funil de Vendas: /gestao?tab=financeiro',
          )
          authorNotif.set('read', false)
          $app.save(authorNotif)
        } catch (authNotifErr) {
          console.warn('[product-checkout] Erro ao notificar autor:', authNotifErr)
        }
      }

      // 4.2 Notificar o admin_master
      try {
        const admins = $app.findRecordsByFilter('users', 'role = "admin_master"', 'created', 10, 0)
        for (let a = 0; a < admins.length; a++) {
          const adm = admins[a]
          if (adm.id !== authorId && isSalesNotifEnabled(adm.id)) {
            const admNotif = new Record(notifCol)
            admNotif.set('user', adm.id)
            admNotif.set(
              'title',
              '💰 Nova venda na Central! ' + productName + ' por R$ ' + formattedPrice,
            )
            admNotif.set(
              'body',
              'Comprador: ' +
                customerName +
                ' (' +
                customerEmail +
                ') • Post: "' +
                postTitle +
                '". Ver detalhes no Funil de Vendas: /gestao?tab=financeiro',
            )
            admNotif.set('read', false)
            $app.save(admNotif)
          }
        }
      } catch (admNotifErr) {
        console.warn('[product-checkout] Erro ao notificar admins:', admNotifErr)
      }
    } catch (notifErr) {
      console.warn('[product-checkout] Falha no fluxo de notificações de venda:', notifErr)
    }

    return c.json(200, {
      configured: true,
      status: 'success',
      payment_id: paymentId,
      billing_type: billingType,
      amount: totalAmount,
      invoice_url: invoiceUrl,
      bank_slip_url: bankSlipUrl,
      bank_slip_code: bankSlipCode,
      pix_qr_code: pixQrCode,
      pix_copy_paste: pixCopyPaste,
      due_date: dueDateStr,
      customer: {
        id: customerId,
        email: customerEmail,
        name: customerName,
      },
    })
  } catch (err) {
    return c.json(500, {
      error: 'Erro interno ao processar cobrança via Asaas.',
      details: String(err && err.message ? err.message : err),
    })
  }
})
