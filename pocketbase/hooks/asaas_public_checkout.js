routerAdd('POST', '/backend/v1/asaas/public-checkout', (e) => {
  const body = e.requestInfo().body || {}
  const studentName = (body.name || body.student_name || '').trim()
  const studentEmail = (body.email || body.student_email || '').trim().toLowerCase()
  const rawCpf = (body.cpf || body.student_cpf || '').toString()
  const cleanCpf = rawCpf.replace(/\D/g, '')
  const courseSlug = (body.course_slug || 'serpro-capacitacao').trim()
  const includeOrderBump = Boolean(body.include_order_bump || body.order_bump)
  const requestedBumpPrice = Number(body.bump_price) || 0

  if (!studentName || studentName.length < 3) {
    return e.badRequestError('Nome completo é obrigatório (mínimo de 3 caracteres).')
  }

  if (!studentEmail || !studentEmail.includes('@')) {
    return e.badRequestError('E-mail válido é obrigatório.')
  }

  if (!cleanCpf || cleanCpf.length !== 11) {
    return e.badRequestError('CPF válido com 11 dígitos é obrigatório.')
  }

  // 1. Localizar curso SERPRÓ
  let course = null
  try {
    course = $app.findFirstRecordByData('courses', 'slug', courseSlug)
  } catch (_) {
    try {
      const courses = $app.findRecordsByFilter('courses', 'active = true', 'created', 1, 0)
      if (courses.length > 0) course = courses[0]
    } catch (cErr) {
      return e.badRequestError('Curso não encontrado.')
    }
  }

  if (!course) {
    return e.badRequestError('Curso não encontrado.')
  }

  // 2. Localizar turma ativa do curso
  let courseClass = null
  try {
    const classes = $app.findRecordsByFilter(
      'course_classes',
      'course = "' + course.id + '" && status = "ativa"',
      'created',
      1,
      0,
    )
    if (classes.length > 0) {
      courseClass = classes[0]
    } else {
      const anyClasses = $app.findRecordsByFilter(
        'course_classes',
        'course = "' + course.id + '"',
        'created',
        1,
        0,
      )
      if (anyClasses.length > 0) courseClass = anyClasses[0]
    }
  } catch (_) {}

  if (!courseClass) {
    return e.badRequestError('Nenhuma turma disponível no momento para este curso.')
  }

  // 3. Localizar ou criar usuário do aluno
  let studentUser = null
  try {
    studentUser = $app.findAuthRecordByEmail('users', studentEmail)
  } catch (_) {
    // Cria novo usuário para o aluno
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
      console.log('Erro ao criar usuário do aluno:', userCreateErr)
      // Se falhou por conflito, tenta buscar novamente
      try {
        studentUser = $app.findAuthRecordByEmail('users', studentEmail)
      } catch (_) {}
    }
  }

  if (!studentUser) {
    return e.badRequestError('Não foi possível registrar o perfil do aluno.')
  }

  // 4. Localizar matrícula existente ou preparar nova
  const enrollmentsCol = $app.findCollectionByNameOrId('enrollments')
  const existingEnrollments = $app.findRecordsByFilter(
    'enrollments',
    'student = "' + studentUser.id + '" && class = "' + courseClass.id + '"',
    'created',
    1,
    0,
  )

  let enrollment = null
  let accessCode = ''
  if (existingEnrollments.length > 0) {
    enrollment = existingEnrollments[0]
    accessCode = enrollment.getString('access_code')
    // Se a matrícula existente já estiver paga, mantemos
  } else {
    enrollment = new Record(enrollmentsCol)
    // Gerar código único amigável tipo ALUNO-SERPRO-XXXX
    accessCode = 'ALUNO-SERPRO-' + $security.randomString(6).toUpperCase()
    enrollment.set('student', studentUser.id)
    enrollment.set('class', courseClass.id)
    enrollment.set('course', course.id)
    enrollment.set('access_code', accessCode)
    enrollment.set('payment_status', 'pendente')
  }
  // 5. Integração com Asaas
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

  let asaasCustomerId = enrollment.getString('asaas_customer_id') || ''
  let asaasPaymentId = enrollment.getString('asaas_payment_id') || ''
  let asaasInvoiceUrl = enrollment.getString('asaas_invoice_url') || ''
  let bankSlipCode = enrollment.getString('bank_slip_code') || ''
  let pixQrCode = enrollment.getString('pix_qr_code') || ''
  let pixCopyPaste = enrollment.getString('pix_copy_paste') || ''
  let dueDate =
    enrollment.getString('due_date') ||
    new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

  let isRealAsaasConfigured = false
  let asaasAvailable = false
  let asaasNotice = ''

  // Determinar preço base a partir de checkout_settings se disponível
  let basePrice = course.getInt('price') || 297.0
  let bumpPrice = 0
  let bumpDescription = ''
  try {
    const settings = $app.findRecordsByFilter(
      'checkout_settings',
      'course_slug = "' + courseSlug + '" || slug = "serpro"',
      'created',
      1,
      0,
    )
    if (settings.length > 0) {
      const s = settings[0]
      const promo = s.getInt('promo_price')
      if (promo && promo > 0) basePrice = promo
      if (s.getBool('bump_enabled') && includeOrderBump) {
        bumpPrice = s.getInt('bump_price') || requestedBumpPrice || 9.9
        bumpDescription = s.getString('bump_title') || 'Order Bump'
      }
    }
  } catch (_) {}

  if (includeOrderBump && bumpPrice === 0 && requestedBumpPrice > 0) {
    bumpPrice = requestedBumpPrice
  }

  const finalAmount = Math.round((basePrice + bumpPrice) * 100) / 100

  if (asaasApiKey && asaasApiKey.length > 10) {
    isRealAsaasConfigured = true
    try {
      // A. Se não tem customerId, criar ou buscar
      if (!asaasCustomerId) {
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
          } else {
            const searchCpf = $http.send({
              url: asaasBaseUrl + '/customers?cpfCnpj=' + encodeURIComponent(cleanCpf),
              method: 'GET',
              headers: { access_token: asaasApiKey },
              timeout: 15,
            })
            if (searchCpf.json?.data && searchCpf.json.data.length > 0) {
              asaasCustomerId = searchCpf.json.data[0].id
            }
          }
        }
      }

      // B. Se tem customerId e ainda não gerou cobrança Asaas ou já existe
      if (asaasCustomerId && !asaasPaymentId) {
        let chargeDescription =
          'Matrícula no curso ' + course.getString('title') + ' - Comunidade MudarCurso'
        if (includeOrderBump && bumpPrice > 0) {
          chargeDescription += ' + ' + (bumpDescription || 'Extra Especial')
        }

        const payRes = $http.send({
          url: asaasBaseUrl + '/payments',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          body: JSON.stringify({
            customer: asaasCustomerId,
            billingType: 'UNDEFINED',
            value: finalAmount,
            dueDate: dueDate,
            description: chargeDescription,
            postalService: false,
          }),
          timeout: 20,
        })

        if (payRes.statusCode >= 200 && payRes.statusCode < 300) {
          asaasPaymentId = payRes.json?.id || ''
          asaasInvoiceUrl = payRes.json?.invoiceUrl || payRes.json?.bankSlipUrl || ''
          bankSlipCode = payRes.json?.identificationField || payRes.json?.nossoNumero || ''
          asaasAvailable = true
        } else {
          console.log('Erro retorno Asaas payments:', payRes.body)
        }
      } else if (asaasPaymentId) {
        asaasAvailable = true
      }

      // C. Buscar QR Code Pix se tiver paymentId e ainda não tiver pixQrCode
      if (asaasPaymentId && (!pixQrCode || !pixCopyPaste)) {
        try {
          const pixRes = $http.send({
            url: asaasBaseUrl + '/payments/' + asaasPaymentId + '/pixQrCode',
            method: 'GET',
            headers: { access_token: asaasApiKey },
            timeout: 15,
          })
          if (pixRes.statusCode >= 200 && pixRes.statusCode < 300) {
            pixQrCode = pixRes.json?.encodedImage || ''
            pixCopyPaste = pixRes.json?.payload || ''
          }
        } catch (pixErr) {
          console.log('Aviso: falha ao buscar QR Code Pix:', pixErr)
        }
      }

      // D. Buscar linha digitável do boleto se ainda não tiver
      if (asaasPaymentId && !bankSlipCode) {
        try {
          const slipRes = $http.send({
            url: asaasBaseUrl + '/payments/' + asaasPaymentId + '/identificationField',
            method: 'GET',
            headers: { access_token: asaasApiKey },
            timeout: 15,
          })
          if (slipRes.statusCode >= 200 && slipRes.statusCode < 300) {
            bankSlipCode =
              slipRes.json?.identificationField || slipRes.json?.barCode || bankSlipCode
          }
        } catch (slipErr) {
          console.log('Aviso: falha ao buscar linha digitável do boleto:', slipErr)
        }
      }
    } catch (asaasCallErr) {
      console.log('Exceção ao comunicar com Asaas:', asaasCallErr)
    }
  }

  if (!isRealAsaasConfigured) {
    asaasNotice =
      'Cobrança online temporariamente indisponível. Sua solicitação de matrícula foi registrada e nossa equipe entrará em contato.'
  } else if (!asaasAvailable) {
    asaasNotice =
      'Cobrança online temporariamente indisponível no gateway. Entre em contato com o suporte.'
  } else {
    asaasNotice = 'Cobrança gerada com sucesso via Asaas.'
  }

  // 6. Atualizar e salvar matrícula
  enrollment.set('student_name', studentName)
  enrollment.set('student_email', studentEmail)
  enrollment.set('student_cpf', rawCpf)
  enrollment.set('amount', finalAmount)
  enrollment.set('due_date', dueDate)
  enrollment.set('billing_type', 'UNDEFINED')
  if (asaasPaymentId) enrollment.set('asaas_payment_id', asaasPaymentId)
  if (asaasCustomerId) enrollment.set('asaas_customer_id', asaasCustomerId)
  if (asaasInvoiceUrl) enrollment.set('asaas_invoice_url', asaasInvoiceUrl)
  if (bankSlipCode) enrollment.set('bank_slip_code', bankSlipCode)
  if (pixQrCode) enrollment.set('pix_qr_code', pixQrCode)
  if (pixCopyPaste) enrollment.set('pix_copy_paste', pixCopyPaste)
  $app.save(enrollment)

  const siteUrl = ($os.getenv('SITE_URL') || '').trim() || 'https://comunidade.mudarcurso.com.br'
  const studentPortalUrl = siteUrl.replace(/\/$/, '') + '/aluno/' + accessCode

  return e.json(200, {
    success: true,
    enrollment_id: enrollment.id,
    access_code: accessCode,
    student_portal_url: studentPortalUrl,
    payment_status: enrollment.getString('payment_status'),
    amount: finalAmount,
    base_price: basePrice,
    bump_price: bumpPrice,
    included_bump: includeOrderBump,
    due_date: dueDate,
    course: {
      id: course.id,
      title: course.getString('title'),
      price: basePrice,
    },
    class: {
      id: courseClass.id,
      name: courseClass.getString('name'),
      schedule_days: courseClass.getString('schedule_days'),
      schedule_start_time: courseClass.getString('schedule_start_time'),
      schedule_end_time: courseClass.getString('schedule_end_time'),
    },
    asaas: {
      is_configured: isRealAsaasConfigured,
      is_available: asaasAvailable,
      notice: asaasNotice,
      payment_id: asaasPaymentId,
      invoice_url: asaasInvoiceUrl,
      bank_slip_code: bankSlipCode,
      pix_qr_code: pixQrCode,
      pix_copy_paste: pixCopyPaste,
    },
  })
})
