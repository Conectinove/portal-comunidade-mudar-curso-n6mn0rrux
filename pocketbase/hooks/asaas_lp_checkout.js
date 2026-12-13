// asaas_lp_checkout.js — Checkout público da landing /lp/:slug (FRENTE 1).
// Espelha o padrão de asaas_public_checkout.js, mas:
//  - o produto vem de landing_pages.curso_id e o preço de config.pagamento.preco_numerico
//  - grava em course_payments com user + course PREENCHIDOS, para o webhook Asaas
//    existente (PAYMENT_RECEIVED/CONFIRMED) ativar a matrícula.
// Padrões obrigatórios deste projeto (JSVM v0.23+):
//  - Rotas com prefixo /backend/v1/
//  - $apis.requestInfo NÃO existe: usar e.requestInfo()
//  - Rota pública = routerAdd sem middleware
//  - Constantes/helpers do topo NÃO são visíveis nos callbacks: lógica inline
//  - Collection não tem .set(): atribuição direta só em Record

routerAdd('POST', '/backend/v1/asaas/lp-checkout', (e) => {
  const body = e.requestInfo().body || {}
  const landingSlug = (body.landing_slug || body.slug || '').trim()
  const studentName = (body.name || body.student_name || '').trim()
  const studentEmail = (body.email || body.student_email || '').trim().toLowerCase()
  const rawCpf = (body.cpf || body.student_cpf || '').toString()
  const cleanCpf = rawCpf.replace(/\D/g, '')
  // FRENTE 3: methodParam → billingType Asaas ('cartao'/'credit_card' → CREDIT_CARD).
  const methodParam = (body.payment_method || 'pix').toString().toLowerCase()
  let billingType = 'PIX'
  if (methodParam === 'boleto' || methodParam === 'bank_slip') billingType = 'BOLETO'
  if (
    methodParam === 'cartao' ||
    methodParam === 'cartão' ||
    methodParam === 'credit_card' ||
    methodParam === 'credito' ||
    methodParam === 'crédito' ||
    methodParam === 'CREDIT_CARD'
  ) {
    billingType = 'CREDIT_CARD'
  }
  // FRENTE 3: cartão com parcelamento (installmentCount/totalValue — Asaas).
  const installmentsParam = parseInt(body.installments || body.installment_count || 1, 10) || 1
  const installments = Math.min(12, Math.max(1, installmentsParam))
  const cardHolderName = (body.card_holder_name || '').toString().trim()
  const cardNumberDigits = (body.card_number || '').toString().replace(/\D/g, '')
  const cardExpiryMonth = (body.card_expiry_month || '').toString().replace(/\D/g, '')
  const cardExpiryYear = (body.card_expiry_year || '').toString().replace(/\D/g, '')
  const cardCcv = (body.card_ccv || '').toString().replace(/\D/g, '')
  const payerPostalCode = (body.postal_code || body.zip_code || '').toString().replace(/\D/g, '')
  const payerAddressNumber = (body.address_number || '').toString().trim()
  const payerPhone = (body.phone || '').toString().replace(/\D/g, '')

  if (!landingSlug) {
    return e.badRequestError('landing_slug é obrigatório.')
  }
  if (billingType === 'CREDIT_CARD') {
    if (!cardHolderName || !cardNumberDigits || !cardExpiryMonth || !cardExpiryYear || !cardCcv) {
      return e.badRequestError('Dados do cartão incompletos (número, validade, CVV e titular).')
    }
    if (cardNumberDigits.length < 13 || cardNumberDigits.length > 19) {
      return e.badRequestError('Número do cartão inválido.')
    }
    if (!payerPostalCode || payerPostalCode.length < 8) {
      return e.badRequestError('CEP do titular é obrigatório para pagamento com cartão.')
    }
    if (!payerAddressNumber) {
      return e.badRequestError('Número do endereço é obrigatório para pagamento com cartão.')
    }
    if (payerPhone.length < 10) {
      return e.badRequestError('Telefone do titular é obrigatório para pagamento com cartão.')
    }
  }
  if (!studentName || studentName.length < 3) {
    return e.badRequestError('Nome completo é obrigatório (mínimo de 3 caracteres).')
  }
  if (!studentEmail || !studentEmail.includes('@')) {
    return e.badRequestError('E-mail válido é obrigatório.')
  }
  if (!cleanCpf || cleanCpf.length !== 11) {
    return e.badRequestError('CPF válido com 11 dígitos é obrigatório.')
  }

  // 1. Localizar a landing publicada pelo slug
  let landing = null
  try {
    landing = $app.findFirstRecordByData('landing_pages', 'slug', landingSlug)
  } catch (_) {}

  if (!landing) {
    return e.badRequestError('Landing page não encontrada.')
  }
  if (landing.getString('status') !== 'publicada') {
    return e.badRequestError('Esta página ainda não aceita compras (rascunho).')
  }

  // 2. Curso vinculado à landing (obrigatório para gravar course_payments.course)
  const cursoId = landing.getString('curso_id') || ''
  let course = null
  if (cursoId) {
    try {
      course = $app.findRecordById('courses', cursoId)
    } catch (_) {}
  }
  if (!course) {
    return e.badRequestError('Esta landing não está vinculada a um curso ativo.')
  }

  // 3. Preço da landing (config.pagamento.preco_numerico) — inline, sem helpers
  let amount = 0
  let originalAmount = 0
  try {
    let cfg = landing.get('config')
    if (typeof cfg === 'string') {
      try {
        cfg = JSON.parse(cfg)
      } catch (_) {
        cfg = null
      }
    }
    if (cfg && cfg.pagamento) {
      const n = Number(cfg.pagamento.preco_numerico)
      if (!isNaN(n) && n > 0) amount = Math.round(n * 100) / 100
    }
  } catch (cfgErr) {
    console.log('lp-checkout: aviso ao ler config da landing:', cfgErr)
  }
  if (!amount) {
    const coursePrice = course.getInt('price')
    if (coursePrice > 0) amount = coursePrice
  }
  if (!amount || amount < 1) {
    return e.badRequestError('Produto sem preço configurado na landing.')
  }
  originalAmount = amount

  // 3.5 Cupom de desconto (opcional). Reutiliza a MESMA lógica do coupon_validate.js:
  //  buscar por código, checar active/expires_at/max_uses/restrição por course_slug.
  //  Se NÃO validar: cobra valor cheio e devolve aviso (coupon_rejected) — sem desconto fingido.
  let couponCode = (body.coupon || body.coupon_code || '').toString().trim().toUpperCase()
  let couponDiscount = 0
  let couponApplied = null
  let couponRejected = null
  let couponRecord = null
  if (couponCode) {
    try {
      couponRecord = $app.findFirstRecordByData('coupons', 'code', couponCode)
    } catch (_) {
      couponRecord = null
    }
    if (!couponRecord) {
      couponRejected = {
        code: couponCode,
        message: 'Cupom de desconto não encontrado ou inválido.',
      }
      couponCode = ''
    } else if (!couponRecord.getBool('active')) {
      couponRejected = { code: couponCode, message: 'Este cupom foi desativado.' }
      couponCode = ''
    } else {
      const expiresAt = couponRecord.getString('expires_at')
      if (expiresAt) {
        const expDate = new Date(expiresAt)
        if (expDate.getTime() < Date.now()) {
          couponRejected = { code: couponCode, message: 'Este cupom está expirado.' }
          couponCode = ''
        }
      }
    }
  }
  if (couponCode && couponRecord) {
    const maxUses = couponRecord.getInt('max_uses')
    const usedCount = couponRecord.getInt('used_count') || 0
    if (maxUses > 0 && usedCount >= maxUses) {
      couponRejected = { code: couponCode, message: 'Limite de utilização deste cupom esgotado.' }
      couponCode = ''
    } else {
      const couponCourseSlug = couponRecord.getString('course_slug').trim()
      if (couponCourseSlug && couponCourseSlug !== landingSlug) {
        couponRejected = { code: couponCode, message: 'Este cupom não é válido para este produto.' }
        couponCode = ''
      }
    }
  }
  if (couponCode && couponRecord) {
    const discountType = couponRecord.getString('discount_type')
    const discountVal = couponRecord.getInt('discount_value') || 0
    if (discountType === 'percentage') {
      couponDiscount = Math.round(((amount * discountVal) / 100) * 100) / 100
    } else {
      couponDiscount = Math.min(amount, discountVal)
    }
    if (couponDiscount <= 0) {
      couponRejected = { code: couponCode, message: 'Cupom sem desconto aplicável a este valor.' }
      couponCode = ''
    } else {
      amount = Math.max(1, Math.round((amount - couponDiscount) * 100) / 100)
      couponApplied = {
        code: couponCode,
        discount_type: discountType,
        discount_value: discountVal,
        discount_amount: couponDiscount,
      }
    }
  }

  // 4. Localizar ou criar usuário do aluno (para course_payments.user)
  let studentUser = null
  try {
    studentUser = $app.findAuthRecordByEmail('users', studentEmail)
  } catch (_) {
    try {
      const usersCol = $app.findCollectionByNameOrId('users')
      studentUser = new Record(usersCol)
      studentUser.setEmail(studentEmail)
      studentUser.setPassword('MudarCurso@' + $security.randomString(8))
      studentUser.setVerified(true)
      studentUser.set('name', studentName)
      studentUser.set('role', 'member')
      $app.save(studentUser)
    } catch (userCreateErr) {
      console.log('lp-checkout: erro ao criar usuário:', userCreateErr)
      try {
        studentUser = $app.findAuthRecordByEmail('users', studentEmail)
      } catch (_) {}
    }
  }
  if (!studentUser) {
    return e.badRequestError('Não foi possível registrar o perfil do comprador.')
  }

  // 5. Chave Asaas: env + coleção asaas_config
  let asaasApiKey = ($os.getenv('ASAAS_API_KEY') || $os.getenv('ASAAS_TOKEN') || '').trim()
  let asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
  let asaasBaseUrl =
    asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'
  try {
    const records = $app.findRecordsByFilter('asaas_config', "id != ''", 'key', 10, 0)
    for (const rec of records) {
      const k = rec.getString('key')
      const v = rec.getString('value')
      if (k === 'api_key' && (!asaasApiKey || asaasApiKey.length < 10)) asaasApiKey = v.trim()
      if (k === 'environment') asaasEnv = v.trim()
      if (k === 'api_base_url') asaasBaseUrl = v.trim()
    }
  } catch (_) {}

  if (!asaasApiKey || asaasApiKey.length < 10) {
    return e.badRequestError('Pagamento online temporariamente indisponível. Tente mais tarde.')
  }

  // 6. Cliente Asaas (criar ou buscar por e-mail/CPF)
  let asaasCustomerId = ''
  try {
    const custRes = $http.send({
      url: asaasBaseUrl + '/customers',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        access_token: asaasApiKey,
      },
      body: JSON.stringify({
        name: studentName,
        email: studentEmail,
        cpfCnpj: cleanCpf,
        notificationDisabled: false,
      }),
      timeout: 20,
    })
    if (custRes.statusCode >= 200 && custRes.statusCode < 300) {
      asaasCustomerId = custRes.json?.id || ''
    } else {
      const searchCust = $http.send({
        url: asaasBaseUrl + '/customers?email=' + encodeURIComponent(studentEmail),
        method: 'GET',
        headers: { access_token: asaasApiKey },
        timeout: 15,
      })
      if (searchCust.json?.data && searchCust.json.data.length > 0) {
        asaasCustomerId = searchCust.json.data[0].id
      }
    }
  } catch (custErr) {
    console.log('lp-checkout: falha ao criar cliente Asaas:', custErr)
  }
  if (!asaasCustomerId) {
    return e.badRequestError('Não foi possível iniciar o pagamento no gateway. Tente novamente.')
  }

  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  let methodLabel = 'pix'
  if (billingType === 'BOLETO') methodLabel = 'boleto'
  if (billingType === 'CREDIT_CARD') methodLabel = 'credito'
  // Docs Asaas: cartão exige remoteIp do pagador e timeout mínimo de 60s.
  // JSVM v0.23+: requestInfo() NÃO tem remoteIp — o IP vem dos headers
  // (x-forwarded-for / x-real-ip), mesmo padrão de landing_pages_system.js.
  let payerRemoteIp = ''
  try {
    const ri = e.requestInfo()
    const h = (ri && ri.headers) || {}
    payerRemoteIp =
      h['x-forwarded-for'] || h['X-Forwarded-For'] || h['x-real-ip'] || h['X-Real-IP'] || ''
  } catch (_) {}
  if (payerRemoteIp && payerRemoteIp.indexOf(',') > -1) {
    payerRemoteIp = payerRemoteIp.split(',')[0].trim()
  }
  let asaasPaymentId = ''
  let invoiceUrl = ''
  let bankSlipUrl = ''
  let bankSlipCode = ''
  let pixQrcodePayload = ''
  let pixQrcodeImage = ''

  try {
    const payRes = $http.send({
      url: asaasBaseUrl + '/payments',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        access_token: asaasApiKey,
      },
      body: JSON.stringify(
        billingType === 'CREDIT_CARD'
          ? {
              customer: asaasCustomerId,
              billingType: 'CREDIT_CARD',
              // Docs Asaas — cobrança parcelada: installmentCount + totalValue (o TOTAL; Asaas
              // divide) OU installmentValue (valor da parcela). NUNCA os dois juntos e NUNCA
              // com value; em 1x, apenas value. Enviar totalValue = amount*installments
              // cobraria N× o preço do produto.
              ...(installments > 1
                ? {
                    installmentCount: installments,
                    installmentValue: Math.round((amount / installments) * 100) / 100,
                  }
                : { value: amount }),
              dueDate: dueDate,
              description: 'Curso: ' + course.getString('title') + ' (landing ' + landingSlug + ')',
              remoteIp: payerRemoteIp || undefined,
              creditCard: {
                holderName: cardHolderName,
                number: cardNumberDigits,
                expiryMonth: cardExpiryMonth,
                expiryYear: cardExpiryYear,
                ccv: cardCcv,
              },
              creditCardHolderInfo: {
                name: studentName,
                email: studentEmail,
                cpfCnpj: cleanCpf,
                postalCode: payerPostalCode,
                addressNumber: payerAddressNumber,
                phone: payerPhone,
                mobilePhone: payerPhone,
              },
            }
          : {
              customer: asaasCustomerId,
              billingType: billingType,
              value: amount,
              dueDate: dueDate,
              description: 'Curso: ' + course.getString('title') + ' (landing ' + landingSlug + ')',
            },
      ),
      timeout: 60,
    })
    if (payRes.statusCode >= 200 && payRes.statusCode < 300) {
      asaasPaymentId = payRes.json?.id || ''
      invoiceUrl = payRes.json?.invoiceUrl || payRes.json?.bankSlipUrl || ''
      bankSlipUrl = payRes.json?.bankSlipUrl || ''
    } else {
      // Recusa do Asaas (HTTP 400) não persiste course_payments — resposta imediata ao frontend.
      let refusalMsg = 'Gateway recusou a cobrança. Tente outro meio de pagamento.'
      try {
        const errs = payRes.json && payRes.json.errors
        if (errs && errs.length > 0 && errs[0].description) {
          refusalMsg = 'Pagamento recusado: ' + errs[0].description
        }
      } catch (_) {}
      console.log('lp-checkout: erro Asaas payments:', payRes.body)
      return e.badRequestError(refusalMsg)
    }

    if (asaasPaymentId && billingType === 'PIX') {
      try {
        const pixRes = $http.send({
          url: asaasBaseUrl + '/payments/' + asaasPaymentId + '/pixQrCode',
          method: 'GET',
          headers: { access_token: asaasApiKey },
          timeout: 15,
        })
        if (pixRes.statusCode >= 200 && pixRes.statusCode < 300) {
          pixQrcodePayload = pixRes.json?.payload || ''
          pixQrcodeImage = pixRes.json?.encodedImage || ''
        }
      } catch (pixErr) {
        console.log('lp-checkout: aviso ao buscar QR Pix:', pixErr)
      }
    }

    if (asaasPaymentId && billingType === 'BOLETO' && !bankSlipCode) {
      try {
        const slipRes = $http.send({
          url: asaasBaseUrl + '/payments/' + asaasPaymentId + '/identificationField',
          method: 'GET',
          headers: { access_token: asaasApiKey },
          timeout: 15,
        })
        if (slipRes.statusCode >= 200 && slipRes.statusCode < 300) {
          bankSlipCode = slipRes.json?.identificationField || slipRes.json?.barCode || ''
        }
      } catch (slipErr) {
        console.log('lp-checkout: aviso ao buscar linha digitável:', slipErr)
      }
    }
  } catch (asaasErr) {
    console.log('lp-checkout: exceção na comunicação com Asaas:', asaasErr)
    return e.badRequestError('Falha ao gerar a cobrança. Tente novamente.')
  }

  // 8. Gravar course_payments com user + course PREENCHIDOS (webhook ativa matrícula)
  let paymentRecord = null
  try {
    const payCol = $app.findCollectionByNameOrId('course_payments')
    paymentRecord = new Record(payCol)
    paymentRecord.set('user', studentUser.id)
    paymentRecord.set('course', course.id)
    paymentRecord.set('amount', amount)
    paymentRecord.set('currency', 'BRL')
    paymentRecord.set('method', methodLabel)
    if (billingType === 'CREDIT_CARD') paymentRecord.set('installments', installments)
    paymentRecord.set('status', 'pending')
    paymentRecord.set('asaas_payment_id', asaasPaymentId)
    paymentRecord.set('asaas_customer_id', asaasCustomerId)
    if (couponApplied) paymentRecord.set('coupon_code', couponApplied.code)
    if (invoiceUrl) paymentRecord.set('invoice_url', invoiceUrl)
    if (bankSlipUrl) paymentRecord.set('bank_slip_url', bankSlipUrl)
    if (bankSlipCode) paymentRecord.set('bank_slip_code', bankSlipCode)
    if (pixQrcodePayload) paymentRecord.set('pix_qrcode_payload', pixQrcodePayload)
    if (pixQrcodeImage) paymentRecord.set('pix_qrcode_image', pixQrcodeImage)
    paymentRecord.set('attempts', 1)
    paymentRecord.set(
      'metadata',
      JSON.stringify({
        origem: 'landing_page',
        landing_id: landing.id,
        landing_slug: landingSlug,
        method: methodLabel,
        installments: billingType === 'CREDIT_CARD' ? installments : 1,
        coupon_code: couponApplied ? couponApplied.code : '',
        coupon_discount: couponApplied ? couponApplied.discount_amount : 0,
      }),
    )
    $app.save(paymentRecord)
    // Cupom aplicado: contabiliza o uso (mesma semântica do coupon_validate/Premium)
    if (couponApplied && couponRecord) {
      try {
        couponRecord.set('used_count', (couponRecord.getInt('used_count') || 0) + 1)
        $app.save(couponRecord)
      } catch (cpnErr) {
        console.log('lp-checkout: aviso ao contabilizar uso do cupom:', cpnErr)
      }
    }
  } catch (saveErr) {
    console.log('lp-checkout: erro ao gravar course_payments:', saveErr)
    return e.badRequestError('Cobrança gerada, mas não foi possível registrar a compra.')
  }

  return e.json(200, {
    success: true,
    payment_id: paymentRecord.id,
    original_amount: originalAmount,
    amount: amount,
    method: methodLabel,
    installments: billingType === 'CREDIT_CARD' ? installments : 1,
    due_date: dueDate,
    coupon_applied: couponApplied,
    coupon_rejected: couponRejected,
    course: {
      id: course.id,
      title: course.getString('title'),
    },
    asaas: {
      payment_id: asaasPaymentId,
      customer_id: asaasCustomerId,
      invoice_url: invoiceUrl,
      bank_slip_url: bankSlipUrl,
      bank_slip_code: bankSlipCode,
      pix_payload: pixQrcodePayload,
      pix_qrcode_image: pixQrcodeImage,
    },
  })
})
