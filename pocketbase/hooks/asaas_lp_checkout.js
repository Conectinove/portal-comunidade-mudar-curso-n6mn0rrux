routerAdd('POST', '/backend/v1/asaas/lp-checkout', (e) => {
  const info = e.requestInfo()
  const body = (info && info.body) || {}
  const landingSlug = String(body.slug || body.landing_slug || '').trim()
  const landingId = String(body.landing_id || '').trim()
  const studentName = String(body.name || body.nome || '').trim()
  const studentEmail = String(body.email || body.student_email || '')
    .trim()
    .toLowerCase()
  const studentWhats = String(body.whatsapp || '').trim()
  const cleanCpf = String(body.cpf || '').replace(/\D/g, '')
  const requestedMethod = String(body.method || body.payment_method || 'PIX')
    .toString()
    .toUpperCase()

  if (!studentName || studentName.length < 3) {
    return e.badRequestError('Nome completo é obrigatório (mínimo de 3 caracteres).')
  }
  if (!studentEmail || studentEmail.indexOf('@') === -1) {
    return e.badRequestError('E-mail válido é obrigatório.')
  }
  if (cleanCpf.length !== 11) {
    return e.badRequestError('CPF válido com 11 dígitos é obrigatório para gerar a cobrança.')
  }

  const paymentMethod =
    ['PIX', 'BOLETO', 'CREDIT_CARD'].indexOf(requestedMethod) !== -1 ? requestedMethod : 'PIX'

  // 1. Localizar a landing page (por id ou slug)
  let landing = null
  try {
    if (landingId) landing = $app.findRecordById('landing_pages', landingId)
  } catch (_) {}
  if (!landing && landingSlug) {
    try {
      landing = $app.findFirstRecordByData('landing_pages', 'slug', landingSlug)
    } catch (_) {}
  }
  if (!landing) {
    return e.badRequestError('Landing page não encontrada.')
  }

  // 2. Curso vinculado à landing
  const cursoId = String(landing.getString('curso_id') || '').trim()
  if (!cursoId) {
    return e.badRequestError('Esta landing page não tem um curso vinculado para venda.')
  }
  let course = null
  try {
    course = $app.findRecordById('courses', cursoId)
  } catch (_) {}
  if (!course) {
    return e.badRequestError('Curso vinculado à landing não encontrado.')
  }

  // 3. Preço real da landing (config.pagamento.preco_numerico) com fallback no preço do curso
  let preco = 0
  try {
    const cfgRaw = landing.get('config')
    if (cfgRaw && typeof cfgRaw === 'object') {
      const pg = cfgRaw.pagamento || {}
      preco = Number(pg.preco_numerico) || 0
    }
  } catch (_) {}
  if (preco <= 0) {
    try {
      preco = Number(course.getInt('price')) || 0
    } catch (_) {}
  }
  if (preco <= 0) {
    return e.badRequestError('Preço de venda não configurado nesta landing page.')
  }

  // 4. Localizar ou criar usuário do aluno (a partir do lead da landing)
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
    return e.badRequestError('Não foi possível registrar o perfil do aluno.')
  }

  // 5. Chave Asaas: env com fallback na coleção asaas_config
  let asaasApiKey = ($os.getenv('ASAAS_API_KEY') || $os.getenv('ASAAS_TOKEN') || '').trim()
  let asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
  let asaasBaseUrl =
    asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'
  try {
    const cfgRecords = $app.findRecordsByFilter('asaas_config', "id != ''", 'key', 10, 0)
    for (const rec of cfgRecords) {
      const k = rec.getString('key')
      const v = rec.getString('value')
      if (k === 'api_key' && (!asaasApiKey || asaasApiKey.length < 10)) asaasApiKey = v.trim()
      if (k === 'environment') asaasEnv = v.trim()
      if (k === 'api_base_url') asaasBaseUrl = v.trim()
    }
  } catch (_) {}

  if (!asaasApiKey || asaasApiKey.length < 10) {
    return e.badRequestError(
      'Cobrança online indisponível: gateway Asaas não configurado. Entre em contato com o suporte.',
    )
  }

  // 6. Customer Asaas (criar ou buscar)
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
        mobilePhone: studentWhats ? studentWhats.replace(/\D/g, '') : undefined,
        notificationDisabled: false,
      }),
      timeout: 20,
    })
    if (custRes.statusCode >= 200 && custRes.statusCode < 300) {
      asaasCustomerId = (custRes.json && custRes.json.id) || ''
    } else {
      const searchCust = $http.send({
        url: asaasBaseUrl + '/customers?email=' + encodeURIComponent(studentEmail),
        method: 'GET',
        headers: { access_token: asaasApiKey },
        timeout: 15,
      })
      if (searchCust.json && searchCust.json.data && searchCust.json.data.length > 0) {
        asaasCustomerId = searchCust.json.data[0].id
      }
    }
  } catch (custErr) {
    console.log('lp-checkout: exceção ao criar customer Asaas:', custErr)
  }
  if (!asaasCustomerId) {
    return e.badRequestError('Não foi possível registrar o cliente no gateway de pagamento.')
  }

  // 7. Cobrança Asaas (pix/boleto/cartão)
  const dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const chargeDescription =
    'Curso: ' + course.getString('title') + ' (Landing ' + landing.getString('slug') + ')'

  let asaasPaymentId = ''
  let invoiceUrl = ''
  let bankSlipCode = ''
  let pixQrCode = ''
  let pixCopyPaste = ''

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
        billingType: paymentMethod,
        value: preco,
        dueDate: dueDate,
        description: chargeDescription,
        postalService: false,
      }),
      timeout: 25,
    })

    if (payRes.statusCode >= 200 && payRes.statusCode < 300) {
      asaasPaymentId = (payRes.json && payRes.json.id) || ''
      invoiceUrl = (payRes.json && (payRes.json.invoiceUrl || payRes.json.bankSlipUrl)) || ''
      bankSlipCode =
        (payRes.json && (payRes.json.identificationField || payRes.json.nossoNumero)) || ''
    } else {
      console.log('lp-checkout: erro Asaas payments:', payRes.body)
      return e.badRequestError(
        'Falha ao gerar a cobrança no gateway. Verifique os dados e tente novamente.',
      )
    }
  } catch (payErr) {
    console.log('lp-checkout: exceção ao criar cobrança Asaas:', payErr)
    return e.badRequestError('Falha de comunicação com o gateway de pagamento.')
  }

  // 8. Pix QR Code / linha digitável conforme meio escolhido
  if (paymentMethod === 'PIX' && asaasPaymentId) {
    try {
      const pixRes = $http.send({
        url: asaasBaseUrl + '/payments/' + asaasPaymentId + '/pixQrCode',
        method: 'GET',
        headers: { access_token: asaasApiKey },
        timeout: 15,
      })
      if (pixRes.statusCode >= 200 && pixRes.statusCode < 300) {
        pixQrCode = (pixRes.json && pixRes.json.encodedImage) || ''
        pixCopyPaste = (pixRes.json && pixRes.json.payload) || ''
      }
    } catch (pixErr) {
      console.log('lp-checkout: aviso ao buscar QR Code Pix:', pixErr)
    }
  }
  if (paymentMethod === 'BOLETO' && asaasPaymentId && !bankSlipCode) {
    try {
      const slipRes = $http.send({
        url: asaasBaseUrl + '/payments/' + asaasPaymentId + '/identificationField',
        method: 'GET',
        headers: { access_token: asaasApiKey },
        timeout: 15,
      })
      if (slipRes.statusCode >= 200 && slipRes.statusCode < 300) {
        bankSlipCode =
          (slipRes.json && (slipRes.json.identificationField || slipRes.json.barCode)) ||
          bankSlipCode
      }
    } catch (slipErr) {
      console.log('lp-checkout: aviso ao buscar linha digitável:', slipErr)
    }
  }

  // 9. Gravar course_payments com user e course PREENCHIDOS (webhook ativa a matrícula no pagamento)
  let paymentRecordId = ''
  try {
    const cpCol = $app.findCollectionByNameOrId('course_payments')
    const cp = new Record(cpCol)
    cp.set('user', studentUser.id)
    cp.set('course', course.id)
    cp.set('amount', preco)
    cp.set('method', paymentMethod)
    cp.set('status', 'pending')
    if (asaasPaymentId) cp.set('asaas_payment_id', asaasPaymentId)
    if (asaasCustomerId) cp.set('asaas_customer_id', asaasCustomerId)
    if (invoiceUrl) cp.set('invoice_url', invoiceUrl)
    if (bankSlipCode) cp.set('bank_slip_code', bankSlipCode)
    if (pixQrCode) cp.set('pix_qr_code', pixQrCode)
    if (pixCopyPaste) cp.set('pix_copy_paste', pixCopyPaste)
    cp.set(
      'metadata',
      JSON.stringify({
        source: 'landing_page',
        landing_id: landing.id,
        landing_slug: landing.getString('slug'),
        student_name: studentName,
        student_email: studentEmail,
        student_whatsapp: studentWhats,
      }),
    )
    $app.save(cp)
    paymentRecordId = cp.id
  } catch (cpErr) {
    console.log('lp-checkout: erro ao gravar course_payments:', cpErr)
  }

  return e.json(200, {
    success: true,
    payment_record_id: paymentRecordId,
    landing_id: landing.id,
    course: {
      id: course.id,
      title: course.getString('title'),
    },
    user_id: studentUser.id,
    amount: preco,
    method: paymentMethod,
    due_date: dueDate,
    status: 'pending',
    payment: {
      id: asaasPaymentId,
      invoice_url: invoiceUrl,
      bank_slip_code: bankSlipCode,
      pix_qr_code: pixQrCode,
      pix_copy_paste: pixCopyPaste,
    },
  })
})
