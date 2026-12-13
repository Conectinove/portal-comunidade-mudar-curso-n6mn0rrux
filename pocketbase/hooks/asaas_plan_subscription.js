// FRENTE 2: assinatura mensal de cursos selecionados (R$ 49,90/mês) via Asaas.
// Hook público da landing (mesmo padrão do asaas_lp_checkout.js / premium-subscription):
// cria/obtém customer no Asaas + subscription MONTHLY de R$ 49,90 e grava
// plan_subscriptions (coleção da migração 1775000610 + corretiva 1775000611).
// O webhook asaas_webhook.js, ao confirmar o pagamento da assinatura, libera
// matrícula nos cursos com included_in_plan = true.
//
// Rotas:
//   POST /backend/v1/asaas/plan-subscription       — cria assinatura (público)
//   GET  /backend/v1/asaas/plan-subscription/me    — assinatura do aluno logado (auth)
//
// Campos da coleção (regras nulas — só server-side): user, email, name, cpf,
// asaas_customer_id, asaas_subscription_id, coupon_code, status, value, payment_type.

routerAdd('POST', '/backend/v1/asaas/plan-subscription', (e) => {
  const body = (e.requestInfo() && e.requestInfo().body) || {}

  const PLAN_PRICE = 49.9 // R$ 49,90/mês — decisão do usuário
  const name = String(body.name || '').trim()
  const email = String(body.email || '')
    .trim()
    .toLowerCase()
  const cpf = String(body.cpf || '').replace(/\D/g, '')

  if (!name || !email || cpf.length !== 11) {
    return e.json(400, {
      success: false,
      message: 'Preencha nome, e-mail e CPF válidos (11 dígitos) para assinar o plano.',
    })
  }

  const methodInput = String(body.payment_method || body.method || 'pix').toLowerCase()
  let asaasBillingType = 'PIX'
  if (methodInput === 'credito' || methodInput === 'cartao' || methodInput === 'cartão') {
    asaasBillingType = 'CREDIT_CARD'
  } else if (methodInput === 'boleto') {
    asaasBillingType = 'BOLETO'
  }

  // ---- Cupom (mesma coleção coupons do checkout) ----
  const rawCoupon = String(body.coupon || body.coupon_code || '')
    .trim()
    .toUpperCase()
  let couponApplied = null
  let discountAmount = 0
  let finalPrice = PLAN_PRICE
  if (rawCoupon) {
    let couponRec = null
    try {
      const found = $app.findRecordsByFilter(
        'coupons',
        'code = "' + rawCoupon.replace(/"/g, '') + '"',
        '-created',
        1,
        0,
      )
      if (found.length > 0) couponRec = found[0]
    } catch (errCoupon) {
      console.warn('[plan-subscription] Erro ao validar cupom:', errCoupon)
    }
    if (couponRec && couponRec.getBool('active')) {
      const discType = couponRec.getString('discount_type')
      const discVal = Number(couponRec.get('discount_value')) || 0
      if (discType === 'percentage' && discVal > 0) {
        discountAmount = Math.round(((PLAN_PRICE * discVal) / 100) * 100) / 100
      } else if (discVal > 0) {
        discountAmount = Math.min(discVal, PLAN_PRICE)
      }
      if (discountAmount > 0) {
        finalPrice = Math.max(1, Math.round((PLAN_PRICE - discountAmount) * 100) / 100)
        couponApplied = { code: rawCoupon, discount_amount: discountAmount }
      }
    }
  }

  // ---- Credenciais Asaas (mesmo padrão dos hooks asaas_*) ----
  let asaasApiKey = ($os.getenv('ASAAS_API_KEY') || '').trim()
  let asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
  let asaasBaseUrl =
    asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'
  if (!asaasApiKey || asaasApiKey.length < 10) {
    try {
      const cfg = $app.findRecordsByFilter('asaas_config', "id != ''", 'created', 10, 0)
      for (const rec of cfg) {
        const k = rec.getString('key')
        const v = rec.getString('value')
        if (k === 'api_key' && asaasApiKey.length < 10) asaasApiKey = v.trim()
        if (k === 'environment') asaasEnv = v.trim()
        if (k === 'api_base_url' && v.trim()) asaasBaseUrl = v.trim()
      }
      if (asaasEnv === 'sandbox') {
        asaasBaseUrl = 'https://sandbox.asaas.com/api/v3'
      }
    } catch (_) {}
  }
  if (!asaasApiKey || asaasApiKey.length < 10) {
    return e.json(200, {
      success: false,
      is_configured: false,
      message:
        'Pagamento temporariamente indisponível — configuração pendente do gateway no servidor.',
    })
  }

  // ---- Customer: cria; se falhar (duplicidade), busca por CPF/e-mail ----
  let asaasCustomerId = ''
  let asaasSubscriptionId = ''
  let asaasInvoiceUrl = ''
  let asaasPixPayload = ''
  let asaasPixImage = ''
  let asaasBankSlipUrl = ''
  let asaasBankSlipCode = ''
  let asaasErrorDetail = ''
  try {
    const custRes = $http.send({
      url: asaasBaseUrl + '/customers',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', access_token: asaasApiKey },
      body: JSON.stringify({
        name: name,
        email: email,
        cpfCnpj: cpf || undefined,
        notificationDisabled: false,
      }),
      timeout: 20,
    })
    if (custRes.statusCode >= 200 && custRes.statusCode < 300) {
      asaasCustomerId = (custRes.json && custRes.json.id) || ''
    } else {
      // Duplicidade (cpfCnpj já cadastrado): localiza pelo e-mail
      const searchRes = $http.send({
        url: asaasBaseUrl + '/customers?email=' + encodeURIComponent(email),
        method: 'GET',
        headers: { access_token: asaasApiKey },
        timeout: 15,
      })
      if (searchRes.json && searchRes.json.data && searchRes.json.data.length > 0) {
        asaasCustomerId = searchRes.json.data[0].id
      }
    }
  } catch (custErr) {
    console.warn('[plan-subscription] Erro ao criar customer Asaas:', custErr)
  }

  if (!asaasCustomerId) {
    return e.json(200, {
      success: false,
      is_configured: true,
      message:
        'Não foi possível cadastrar o assinante no Asaas. Verifique os dados e tente novamente.',
    })
  }

  // ---- Assinatura recorrente MONTHLY ----
  try {
    const nextDueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    const subRes = $http.send({
      url: asaasBaseUrl + '/subscriptions',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', access_token: asaasApiKey },
      body: JSON.stringify({
        customer: asaasCustomerId,
        billingType: asaasBillingType,
        value: finalPrice,
        cycle: 'MONTHLY',
        nextDueDate: nextDueDate,
        description:
          'Assinatura Plano Cursos — Portal Comunidade MudarCurso' +
          (couponApplied ? ' (cupom ' + couponApplied.code + ')' : ''),
        postalService: false,
      }),
      timeout: 20,
    })
    if (subRes.statusCode >= 200 && subRes.statusCode < 300) {
      asaasSubscriptionId = (subRes.json && subRes.json.id) || ''
    } else {
      const desc =
        (subRes.json &&
          subRes.json.errors &&
          subRes.json.errors[0] &&
          subRes.json.errors[0].description) ||
        'HTTP ' + subRes.statusCode
      asaasErrorDetail = 'Erro na emissão da assinatura no gateway: ' + desc

      // Assinante já tem assinatura ativa equivalente: localiza e reutiliza
      try {
        const listRes = $http.send({
          url: asaasBaseUrl + '/subscriptions?customer=' + encodeURIComponent(asaasCustomerId),
          method: 'GET',
          headers: { access_token: asaasApiKey },
          timeout: 15,
        })
        const subs = (listRes.json && listRes.json.data) || []
        for (const s of subs) {
          if (String(s.status) === 'ACTIVE' && Math.abs(Number(s.value) - finalPrice) < 0.01) {
            asaasSubscriptionId = s.id
            asaasErrorDetail = ''
            break
          }
        }
      } catch (_) {}
    }
  } catch (subErr) {
    console.warn('[plan-subscription] Erro ao criar assinatura Asaas:', subErr)
    asaasErrorDetail = 'Falha temporária de comunicação com o Asaas.'
  }

  if (!asaasSubscriptionId) {
    return e.json(200, {
      success: false,
      is_configured: true,
      message: asaasErrorDetail || 'Não foi possível criar a assinatura no Asaas.',
    })
  }

  // ---- Primeira cobrança gerada pela assinatura: Pix / boleto / fatura ----
  try {
    const payListRes = $http.send({
      url: asaasBaseUrl + '/payments?subscription=' + encodeURIComponent(asaasSubscriptionId),
      method: 'GET',
      headers: { access_token: asaasApiKey },
      timeout: 15,
    })
    const subPayments = (payListRes.json && payListRes.json.data) || []
    if (subPayments.length > 0) {
      const firstPay = subPayments[0]
      asaasInvoiceUrl = firstPay.invoiceUrl || ''
      asaasBankSlipUrl = firstPay.bankSlipUrl || ''
      asaasBankSlipCode = firstPay.identificationField || ''
      if (asaasBillingType === 'PIX') {
        try {
          const pixRes = $http.send({
            url: asaasBaseUrl + '/payments/' + encodeURIComponent(firstPay.id) + '/pixQrCode',
            method: 'GET',
            headers: { access_token: asaasApiKey },
            timeout: 15,
          })
          if (pixRes.statusCode >= 200 && pixRes.statusCode < 300) {
            asaasPixPayload = (pixRes.json && pixRes.json.payload) || ''
            asaasPixImage = (pixRes.json && pixRes.json.encodedImage) || ''
          }
        } catch (_) {}
      }
    }
  } catch (_) {}

  // ---- Grava plan_subscriptions (coleção da migração 1775000610 + 1775000611) ----
  let recordId = ''
  let authUserId = ''
  try {
    authUserId = (e.auth && e.auth.id) || ''
  } catch (_) {}
  try {
    const col = $app.findCollectionByNameOrId('plan_subscriptions')
    const rec = new Record(col)
    if (authUserId) rec.set('user', authUserId)
    rec.set('email', email)
    rec.set('name', name)
    rec.set('cpf', cpf)
    rec.set('asaas_customer_id', asaasCustomerId)
    rec.set('asaas_subscription_id', asaasSubscriptionId)
    rec.set('coupon_code', couponApplied ? couponApplied.code : '')
    rec.set('status', 'pending')
    rec.set('value', finalPrice)
    rec.set('payment_type', methodInput === 'credito' ? 'credito' : methodInput)
    $app.save(rec)
    recordId = rec.id
    console.log('[plan-subscription] plan_subscriptions gravado:', recordId)
  } catch (saveErr) {
    console.error('[plan-subscription] ERRO ao gravar plan_subscriptions:', saveErr)
  }

  return e.json(200, {
    success: true,
    is_configured: true,
    subscription_id: asaasSubscriptionId,
    record_id: recordId,
    status: 'pending',
    value: finalPrice,
    original_value: PLAN_PRICE,
    coupon_applied: couponApplied || undefined,
    discount_amount: discountAmount > 0 ? discountAmount : undefined,
    cycle: 'MONTHLY',
    asaas: {
      subscription_id: asaasSubscriptionId,
      invoice_url: asaasInvoiceUrl,
      pix_payload: asaasPixPayload,
      pix_qrcode_image: asaasPixImage,
      bank_slip_url: asaasBankSlipUrl,
      bank_slip_code: asaasBankSlipCode,
    },
    message:
      'Assinatura criada! Conclua o pagamento da primeira parcela para liberar os cursos do plano.',
  })
})

// ---- GET /me: assinatura do aluno logado (perfil) ----
// Regras da coleção são nulas (só server-side), então a leitura vai por aqui.
routerAdd('GET', '/backend/v1/asaas/plan-subscription/me', (e) => {
  let authId = ''
  let authEmail = ''
  try {
    authId = (e.auth && e.auth.id) || ''
    authEmail = (e.auth && e.auth.getString('email')) || ''
  } catch (_) {}
  if (!authId) {
    return e.json(401, { success: false, message: 'Autenticação necessária.' })
  }
  try {
    // Assinatura vinculada ao usuário OU criada na landing com o mesmo e-mail.
    let rec = null
    try {
      rec = $app.findFirstRecordByFilter(
        'plan_subscriptions',
        'user = "' + authId + '" && status != "canceled"',
        '-created',
      )
    } catch (_) {}
    if (!rec && authEmail) {
      try {
        rec = $app.findFirstRecordByFilter(
          'plan_subscriptions',
          'email = "' + authEmail.replace(/"/g, '') + '" && status != "canceled"',
          '-created',
        )
      } catch (_) {}
    }
    if (!rec) return e.json(200, { success: true, subscription: null })
    // Atualiza vínculo com o usuário logado (assinatura criada sem login na landing)
    if (!rec.getString('user') && authId) {
      try {
        rec.set('user', authId)
        $app.save(rec)
      } catch (_) {}
    }
    return e.json(200, {
      success: true,
      subscription: {
        id: rec.id,
        user: rec.getString('user') || '',
        email: rec.getString('email') || '',
        name: rec.getString('name') || '',
        asaas_customer_id: rec.getString('asaas_customer_id') || '',
        asaas_subscription_id: rec.getString('asaas_subscription_id') || '',
        coupon_code: rec.getString('coupon_code') || '',
        status: rec.getString('status') || 'pending',
        value: rec.getInt('value') || 0,
        payment_type: rec.getString('payment_type') || '',
        created: rec.getString('created') || '',
      },
    })
  } catch (err) {
    console.warn('[plan-subscription] Erro ao buscar assinatura do aluno:', err)
    return e.json(200, { success: true, subscription: null })
  }
})
