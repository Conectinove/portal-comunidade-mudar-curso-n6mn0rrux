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
  const methodParam = (body.payment_method || 'pix').toString().toLowerCase()

  if (!landingSlug) {
    return e.badRequestError('landing_slug é obrigatório.')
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

  // 7. Cobrança no Asaas (PIX ou BOLETO; cartão segue como pix/boleto link aqui)
  const billingType = methodParam === 'boleto' ? 'BOLETO' : 'PIX'
  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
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
      body: JSON.stringify({
        customer: asaasCustomerId,
        billingType: billingType,
        value: amount,
        dueDate: dueDate,
        description: 'Curso: ' + course.getString('title') + ' (landing ' + landingSlug + ')',
      }),
      timeout: 25,
    })
    if (payRes.statusCode >= 200 && payRes.statusCode < 300) {
      asaasPaymentId = payRes.json?.id || ''
      invoiceUrl = payRes.json?.invoiceUrl || payRes.json?.bankSlipUrl || ''
      bankSlipUrl = payRes.json?.bankSlipUrl || ''
    } else {
      console.log('lp-checkout: erro Asaas payments:', payRes.body)
      return e.badRequestError('Gateway recusou a cobrança. Tente outro meio de pagamento.')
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
    paymentRecord.set('method', billingType === 'PIX' ? 'pix' : 'boleto')
    paymentRecord.set('status', 'pending')
    paymentRecord.set('asaas_payment_id', asaasPaymentId)
    paymentRecord.set('asaas_customer_id', asaasCustomerId)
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
      }),
    )
    $app.save(paymentRecord)
  } catch (saveErr) {
    console.log('lp-checkout: erro ao gravar course_payments:', saveErr)
    return e.badRequestError('Cobrança gerada, mas não foi possível registrar a compra.')
  }

  return e.json(200, {
    success: true,
    payment_id: paymentRecord.id,
    amount: amount,
    method: billingType === 'PIX' ? 'pix' : 'boleto',
    due_date: dueDate,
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
