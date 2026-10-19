routerAdd('POST', '/backend/v1/asaas/public-checkout', (e) => {
  const body = e.requestInfo().body || {}
  const studentName = (body.name || body.student_name || '').trim()
  const studentEmail = (body.email || body.student_email || '').trim().toLowerCase()
  const rawCpf = (body.cpf || body.student_cpf || '').toString()
  const cleanCpf = rawCpf.replace(/\D/g, '')
  const courseSlug = (body.course_slug || 'serpro-capacitacao').trim()
  const checkoutSlug = (body.checkout_slug || body.slug || '').trim()
  const includeOrderBump = Boolean(body.include_order_bump || body.order_bump)
  const requestedBumpPrice = Number(body.bump_price) || 0
  const couponCode = (body.coupon_code || body.coupon || '').toString().trim().toUpperCase()

  // Parcelamento & Carnê de Boleto
  const paymentMethod = (body.payment_method || body.billing_type || 'BOLETO')
    .toString()
    .toUpperCase()
  let installmentCount = parseInt(body.installment_count || body.installments || 1, 10)
  if (isNaN(installmentCount) || installmentCount < 1) installmentCount = 1
  if (installmentCount > 24) installmentCount = 24
  const requestedInstallmentValue = Number(body.installment_value) || 0

  if (!studentName || studentName.length < 3) {
    return e.badRequestError('Nome completo é obrigatório (mínimo de 3 caracteres).')
  }

  if (!studentEmail || !studentEmail.includes('@')) {
    return e.badRequestError('E-mail válido é obrigatório.')
  }

  if (!cleanCpf || cleanCpf.length !== 11) {
    return e.badRequestError('CPF válido com 11 dígitos é obrigatório.')
  }

  // 1. Localizar checkout_settings se informado (para saber preço, bump, se está publicado e slug do produto)
  let checkoutSettings = null
  try {
    if (checkoutSlug) {
      checkoutSettings = $app.findFirstRecordByData('checkout_settings', 'slug', checkoutSlug)
    } else {
      const settingsList = $app.findRecordsByFilter(
        'checkout_settings',
        'course_slug = "' + courseSlug + '" || slug = "' + courseSlug + '"',
        '-created',
        1,
        0,
      )
      if (settingsList.length > 0) checkoutSettings = settingsList[0]
    }
  } catch (_) {}

  // Verificar se o checkout existe e está publicado
  if (checkoutSettings) {
    const isPublished = checkoutSettings.getBool('published')
    if (isPublished === false) {
      return e.badRequestError('Este checkout está em modo rascunho e ainda não aceita inscrições.')
    }
  }

  // 2. Localizar curso correspondente
  let course = null
  try {
    course = $app.findFirstRecordByData('courses', 'slug', courseSlug)
  } catch (_) {
    if (checkoutSlug) {
      try {
        course = $app.findFirstRecordByData('courses', 'slug', checkoutSlug)
      } catch (_) {}
    }
    if (!course) {
      try {
        const courses = $app.findRecordsByFilter('courses', 'active = true', 'created', 1, 0)
        if (courses.length > 0) course = courses[0]
      } catch (_) {}
    }
  }

  // 3. Localizar turma ativa do curso (quando o curso existe)
  let courseClass = null
  if (course) {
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
  }

  // 4. Localizar ou criar usuário do aluno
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
      console.log('Erro ao criar usuário do aluno:', userCreateErr)
      try {
        studentUser = $app.findAuthRecordByEmail('users', studentEmail)
      } catch (_) {}
    }
  }

  if (!studentUser) {
    return e.badRequestError('Não foi possível registrar o perfil do aluno.')
  }

  // 5. Determinar preços (base + bump)
  let basePrice = 297.0
  if (checkoutSettings) {
    const promo = checkoutSettings.getInt('promo_price')
    if (promo && promo > 0) basePrice = promo
  } else if (course) {
    const cp = course.getInt('price')
    if (cp && cp > 0) basePrice = cp
  }

  let bumpPrice = 0
  let bumpDescription = ''
  if (includeOrderBump) {
    if (checkoutSettings && checkoutSettings.getBool('bump_enabled')) {
      bumpPrice = checkoutSettings.getInt('bump_price') || requestedBumpPrice || 9.9
      bumpDescription = checkoutSettings.getString('bump_title') || 'Order Bump'
    } else if (requestedBumpPrice > 0) {
      bumpPrice = requestedBumpPrice
      bumpDescription = 'Order Bump'
    }
  }

  // 6. Validar Cupom de Desconto (se fornecido)
  let appliedCoupon = null
  let discountAmount = 0
  if (couponCode) {
    try {
      const cRecord = $app.findFirstRecordByData('coupons', 'code', couponCode)
      if (cRecord && cRecord.getBool('active')) {
        let isExpired = false
        const expStr = cRecord.getString('expires_at')
        if (expStr && new Date(expStr).getTime() < Date.now()) {
          isExpired = true
        }
        const maxU = cRecord.getInt('max_uses')
        const usedU = cRecord.getInt('used_count') || 0
        const isLimitReached = maxU > 0 && usedU >= maxU

        // Verificar compatibilidade de produto
        const cCourseSlug = cRecord.getString('course_slug').trim()
        let productMatches = true
        if (cCourseSlug) {
          const effectiveSlug = checkoutSlug || courseSlug
          productMatches =
            cCourseSlug === effectiveSlug ||
            (cCourseSlug === 'serpro' && effectiveSlug.includes('serpro')) ||
            (effectiveSlug === 'serpro' && cCourseSlug.includes('serpro')) ||
            (cCourseSlug === 'planner360-pro' && effectiveSlug.includes('planner360'))
        }

        if (!isExpired && !isLimitReached && productMatches) {
          appliedCoupon = cRecord
          const dtype = cRecord.getString('discount_type')
          const dval = cRecord.getInt('discount_value') || 0
          if (dtype === 'percentage') {
            discountAmount = Math.round(((basePrice * dval) / 100) * 100) / 100
          } else {
            discountAmount = Math.min(basePrice, dval)
          }
        }
      }
    } catch (_) {
      console.log('Cupom não encontrado ao processar checkout:', couponCode)
    }
  }

  // Preço base financiado com desconto aplicado
  let rawBaseFinal = basePrice + bumpPrice - discountAmount
  if (rawBaseFinal < 1.0) rawBaseFinal = 1.0
  const financedBaseAmount = Math.round(rawBaseFinal * 100) / 100

  // 6.1 Cálculo das parcelas com regra de juros do checkout_settings
  let interestFreeInstallments = 6
  let monthlyInterestRatePercent = 1.99
  if (checkoutSettings) {
    interestFreeInstallments = checkoutSettings.getInt('interest_free_installments') || 6
    const rate = checkoutSettings.getInt('monthly_interest_rate')
    if (rate > 0) monthlyInterestRatePercent = rate
  }

  let finalInstallmentValue = financedBaseAmount
  let finalTotalAmount = financedBaseAmount

  if (installmentCount > 1) {
    if (installmentCount <= interestFreeInstallments) {
      // Sem juros: divisão exata
      finalInstallmentValue = Math.round((financedBaseAmount / installmentCount) * 100) / 100
      finalTotalAmount = Math.round(finalInstallmentValue * installmentCount * 100) / 100
    } else {
      // Com juros (Amortização Price)
      const r = monthlyInterestRatePercent / 100
      const factor = Math.pow(1 + r, installmentCount)
      const pmt = (financedBaseAmount * (r * factor)) / (factor - 1)
      finalInstallmentValue = Math.round(pmt * 100) / 100
      finalTotalAmount = Math.round(finalInstallmentValue * installmentCount * 100) / 100
    }
  }

  // Se o frontend tiver enviado installment_value explícito e for muito próximo, mantemos coerência
  if (
    requestedInstallmentValue > 0 &&
    Math.abs(requestedInstallmentValue - finalInstallmentValue) < 1.0
  ) {
    finalInstallmentValue = requestedInstallmentValue
    finalTotalAmount = Math.round(finalInstallmentValue * installmentCount * 100) / 100
  }

  // 7. Localizar matrícula existente ou preparar nova
  const enrollmentsCol = $app.findCollectionByNameOrId('enrollments')
  let enrollment = null
  let accessCode = ''
  const effectiveProductSlug = checkoutSlug || courseSlug || 'serpro'

  if (courseClass) {
    try {
      const existing = $app.findRecordsByFilter(
        'enrollments',
        'student = "' + studentUser.id + '" && class = "' + courseClass.id + '"',
        'created',
        1,
        0,
      )
      if (existing.length > 0) {
        enrollment = existing[0]
        accessCode = enrollment.getString('access_code')
      }
    } catch (_) {}
  }

  if (!enrollment) {
    enrollment = new Record(enrollmentsCol)
    const prefix =
      effectiveProductSlug
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 8) || 'ALUNO'
    accessCode = 'ALUNO-' + prefix + '-' + $security.randomString(6).toUpperCase()
    enrollment.set('student', studentUser.id)
    if (courseClass) enrollment.set('class', courseClass.id)
    if (course) enrollment.set('course', course.id)
    enrollment.set('access_code', accessCode)
    enrollment.set('payment_status', 'pendente')
  }

  // 8. Integração com Asaas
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
  let asaasInstallmentId = enrollment.getString('asaas_installment_id') || ''
  let asaasInvoiceUrl = enrollment.getString('asaas_invoice_url') || ''
  let bankSlipCode = enrollment.getString('bank_slip_code') || ''
  let pixQrCode = enrollment.getString('pix_qr_code') || ''
  let pixCopyPaste = enrollment.getString('pix_copy_paste') || ''
  let dueDate = (enrollment.getString('due_date') || '').trim()
  const todayIso = new Date().toISOString().slice(0, 10)
  // Se a data de vencimento armazenada já estiver no passado ou for inválida, calcular +5 dias para a nova cobrança Asaas
  if (!dueDate || dueDate <= todayIso) {
    dueDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  }

  let installmentPayments = []
  let isRealAsaasConfigured = false
  let asaasAvailable = false
  let asaasNotice = ''

  if (asaasApiKey && asaasApiKey.length > 10) {
    isRealAsaasConfigured = true
    try {
      // A. Se não tem customerId, criar ou buscar no Asaas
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

      // Se o aluno escolheu um número de parcelas diferente da cobrança existente,
      // devemos forçar nova emissão no Asaas (para gerar carnê com N boletos).
      const currentStoredInstallmentCount = enrollment.getInt('installment_count') || 1
      const countChanged =
        installmentCount > 1 && currentStoredInstallmentCount !== installmentCount

      // B. Se tem customerId e ainda não gerou cobrança Asaas ou a contagem de parcelas mudou
      if (asaasCustomerId && (!asaasPaymentId || countChanged)) {
        const itemTitle = checkoutSettings
          ? checkoutSettings.getString('product_title')
          : course
            ? course.getString('title')
            : 'Inscrição ' + effectiveProductSlug

        let chargeDescription = 'Matrícula: ' + itemTitle
        if (installmentCount > 1) {
          chargeDescription += ' (Carnê em ' + installmentCount + 'x)'
        }
        if (includeOrderBump && bumpPrice > 0) {
          chargeDescription += ' + ' + (bumpDescription || 'Extra Especial')
        }
        if (appliedCoupon && discountAmount > 0) {
          chargeDescription += ' (Cupom ' + appliedCoupon.getString('code') + ')'
        }

        // Se installmentCount > 1, emitir carnê de boletos no Asaas
        // O Asaas exige billingType BOLETO (ou CREDIT_CARD) quando usa installmentCount
        const billingTypeToSend = installmentCount > 1 ? 'BOLETO' : 'UNDEFINED'

        const payPayload = {
          customer: asaasCustomerId,
          billingType: billingTypeToSend,
          dueDate: dueDate,
          description: chargeDescription,
          postalService: false,
        }

        if (installmentCount > 1) {
          payPayload.installmentCount = installmentCount
          payPayload.installmentValue = finalInstallmentValue
        } else {
          payPayload.value = finalTotalAmount
        }

        const payRes = $http.send({
          url: asaasBaseUrl + '/payments',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          body: JSON.stringify(payPayload),
          timeout: 25,
        })

        if (payRes.statusCode >= 200 && payRes.statusCode < 300) {
          asaasPaymentId = payRes.json?.id || ''
          asaasInstallmentId = payRes.json?.installment || ''
          asaasInvoiceUrl = payRes.json?.invoiceUrl || payRes.json?.bankSlipUrl || ''
          bankSlipCode = payRes.json?.identificationField || payRes.json?.nossoNumero || ''
          asaasAvailable = true
        } else {
          console.log('Erro retorno Asaas payments:', payRes.body)
          // Se falhou por conflito de installmentValue vs totalValue ou formato, tentar fallback com totalValue
          if (installmentCount > 1) {
            delete payPayload.installmentValue
            payPayload.totalValue = finalTotalAmount
            const retryRes = $http.send({
              url: asaasBaseUrl + '/payments',
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                access_token: asaasApiKey,
              },
              body: JSON.stringify(payPayload),
              timeout: 25,
            })
            if (retryRes.statusCode >= 200 && retryRes.statusCode < 300) {
              asaasPaymentId = retryRes.json?.id || ''
              asaasInstallmentId = retryRes.json?.installment || ''
              asaasInvoiceUrl = retryRes.json?.invoiceUrl || retryRes.json?.bankSlipUrl || ''
              bankSlipCode = retryRes.json?.identificationField || retryRes.json?.nossoNumero || ''
              asaasAvailable = true
            }
          }
        }
      } else if (asaasPaymentId) {
        asaasAvailable = true
      }

      // C. Buscar lista de todas as parcelas se for carnê (installment)
      if (asaasInstallmentId) {
        try {
          const instRes = $http.send({
            url: asaasBaseUrl + '/installments/' + asaasInstallmentId + '/payments',
            method: 'GET',
            headers: { access_token: asaasApiKey },
            timeout: 20,
          })
          if (instRes.statusCode >= 200 && instRes.statusCode < 300 && instRes.json?.data) {
            const rawList = instRes.json.data
            // Ordenar por installmentNumber
            rawList.sort((a, b) => (a.installmentNumber || 0) - (b.installmentNumber || 0))
            installmentPayments = rawList.map((p) => ({
              id: p.id,
              installment_number: p.installmentNumber,
              installment_count: installmentCount,
              value: p.value,
              net_value: p.netValue,
              due_date: p.dueDate,
              status: p.status, // PENDING, RECEIVED, CONFIRMED, OVERDUE, etc.
              payment_date: p.paymentDate || p.clientPaymentDate || null,
              invoice_url: p.invoiceUrl || '',
              bank_slip_url: p.bankSlipUrl || '',
              identification_field: p.identificationField || p.nossoNumero || '',
              nosso_numero: p.nossoNumero || '',
              description: p.description || '',
            }))

            // Atualizar referências da 1ª parcela
            if (installmentPayments.length > 0) {
              const first = installmentPayments[0]
              if (!asaasPaymentId) asaasPaymentId = first.id
              if (!asaasInvoiceUrl) asaasInvoiceUrl = first.invoice_url || first.bank_slip_url
              if (!bankSlipCode) bankSlipCode = first.identification_field
            }
          }
        } catch (instErr) {
          console.log('Aviso: falha ao buscar parcelas do carnê no Asaas:', instErr)
        }
      }

      // D. Buscar QR Code Pix se tiver paymentId e ainda não tiver pixQrCode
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

      // E. Buscar linha digitável do boleto se ainda não tiver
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
  } else if (installmentCount > 1) {
    asaasNotice = 'Carnê com ' + installmentCount + ' boletos gerado com sucesso via Asaas.'
  } else {
    asaasNotice = 'Cobrança gerada com sucesso via Asaas.'
  }

  // 9. Atualizar e salvar matrícula com dados do cupom, parcelamento e do produto
  enrollment.set('student_name', studentName)
  enrollment.set('student_email', studentEmail)
  enrollment.set('student_cpf', rawCpf)
  enrollment.set('amount', finalTotalAmount)
  enrollment.set('due_date', dueDate)
  enrollment.set('billing_type', installmentCount > 1 ? 'BOLETO' : 'UNDEFINED')
  enrollment.set('product_slug', effectiveProductSlug)
  enrollment.set('installment_count', installmentCount)
  enrollment.set('installment_value', finalInstallmentValue)

  if (appliedCoupon) {
    enrollment.set('coupon_code', appliedCoupon.getString('code'))
    enrollment.set('discount_amount', discountAmount)

    // Incrementar used_count do cupom e registrar na coleção coupon_usages
    try {
      const currentUses = appliedCoupon.getInt('used_count') || 0
      appliedCoupon.set('used_count', currentUses + 1)
      $app.save(appliedCoupon)

      // Registrar auditoria de uso detalhada
      const couponUsagesCol = $app.findCollectionByNameOrId('coupon_usages')
      if (couponUsagesCol) {
        const usageRec = new Record(couponUsagesCol, {
          coupon_code: appliedCoupon.getString('code'),
          coupon_id: appliedCoupon.id,
          user_name: studentName,
          user_email: studentEmail,
          user_cpf: rawCpf,
          product_slug: effectiveProductSlug,
          discount_amount: discountAmount,
          original_amount: basePrice + bumpPrice,
          final_amount: finalTotalAmount,
          access_code: accessCode,
          enrollment_id: enrollment.id || '',
        })
        $app.save(usageRec)
      }
    } catch (couponErr) {
      console.log('Aviso ao registrar uso do cupom:', couponErr)
    }
  }
  if (asaasPaymentId) enrollment.set('asaas_payment_id', asaasPaymentId)
  if (asaasInstallmentId) enrollment.set('asaas_installment_id', asaasInstallmentId)
  if (asaasCustomerId) enrollment.set('asaas_customer_id', asaasCustomerId)
  if (asaasInvoiceUrl) enrollment.set('asaas_invoice_url', asaasInvoiceUrl)
  if (bankSlipCode) enrollment.set('bank_slip_code', bankSlipCode)
  if (pixQrCode) enrollment.set('pix_qr_code', pixQrCode)
  if (pixCopyPaste) enrollment.set('pix_copy_paste', pixCopyPaste)

  if (installmentPayments.length > 0) {
    enrollment.set('installment_data', JSON.stringify(installmentPayments))
  }

  $app.save(enrollment)

  const siteUrl = ($os.getenv('SITE_URL') || '').trim() || 'https://comunidade.mudarcurso.com.br'
  const studentPortalUrl = siteUrl.replace(/\/$/, '') + '/aluno/' + accessCode

  return e.json(200, {
    success: true,
    enrollment_id: enrollment.id,
    access_code: accessCode,
    student_portal_url: studentPortalUrl,
    payment_status: enrollment.getString('payment_status'),
    amount: finalTotalAmount,
    base_price: basePrice,
    bump_price: bumpPrice,
    discount_amount: discountAmount,
    coupon_code: appliedCoupon ? appliedCoupon.getString('code') : null,
    included_bump: includeOrderBump,
    due_date: dueDate,
    installment_count: installmentCount,
    installment_value: finalInstallmentValue,
    asaas_installment_id: asaasInstallmentId || null,
    installments: installmentPayments,
    product: {
      slug: effectiveProductSlug,
      title: checkoutSettings
        ? checkoutSettings.getString('product_title')
        : course
          ? course.getString('title')
          : effectiveProductSlug,
      price: basePrice,
    },
    course: course
      ? {
          id: course.id,
          title: course.getString('title'),
          price: basePrice,
        }
      : null,
    class: courseClass
      ? {
          id: courseClass.id,
          name: courseClass.getString('name'),
          schedule_days: courseClass.getString('schedule_days'),
          schedule_start_time: courseClass.getString('schedule_start_time'),
          schedule_end_time: courseClass.getString('schedule_end_time'),
        }
      : null,
    asaas: {
      is_configured: isRealAsaasConfigured,
      is_available: asaasAvailable,
      notice: asaasNotice,
      payment_id: asaasPaymentId,
      installment_id: asaasInstallmentId,
      invoice_url: asaasInvoiceUrl,
      bank_slip_code: bankSlipCode,
      pix_qr_code: pixQrCode,
      pix_copy_paste: pixCopyPaste,
      installments: installmentPayments,
    },
  })
})
