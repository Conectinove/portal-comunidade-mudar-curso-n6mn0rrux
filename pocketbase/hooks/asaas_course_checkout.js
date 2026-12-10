// Endpoint de checkout de cursos via Asaas (PIX + Cartão de Crédito + Boleto)
// Valor fixo de R$ 497,00 por curso
// Lê a chave da variável de ambiente ASAAS_API_KEY
// Trata ausência/falha com degradação elegante e mensagem clara em pt-BR

routerAdd(
  'POST',
  '/backend/v1/asaas/checkout-course',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const user = e.auth
    const body = e.requestInfo().body || {}
    const courseId = (body.course_id || '').trim()
    const methodInput = (body.method || 'pix').toLowerCase() // pix | cartao | boleto
    const studentCpfInput = (body.cpf || user.getString('cpf') || '').toString()
    const cleanCpf = studentCpfInput.replace(/\D/g, '')

    if (!courseId) {
      return e.badRequestError('O campo course_id é obrigatório.')
    }

    let course = null
    try {
      course = $app.findRecordById('courses', courseId)
    } catch (_) {
      try {
        course = $app.findFirstRecordByData('courses', 'slug', courseId)
      } catch (err) {
        return e.notFoundError('Curso não encontrado.')
      }
    }

    if (!course) {
      return e.notFoundError('Curso não encontrado.')
    }

    // Verificar se o aluno já tem matrícula confirmada/paga no curso
    const existingPagas = $app.findRecordsByFilter(
      'enrollments',
      'student = "' + authId + '" && course = "' + course.id + '" && payment_status = "paga"',
      '-created',
      1,
      0,
    )
    if (existingPagas.length > 0) {
      return e.json(200, {
        already_enrolled: true,
        message: 'Você já possui acesso confirmado a este curso!',
        course_id: course.id,
        enrollment_id: existingPagas[0].id,
      })
    }

    const studentName = (
      body.name ||
      user.getString('name') ||
      user.getString('username') ||
      'Aluno MudarCurso'
    ).trim()
    const studentEmail = (body.email || user.getString('email') || '').trim()
    // Preço REAL do curso (coleção courses). A página de detalhes também envia
    // amount em reais como validação; o valor do banco prevalece (anti-burla).
    let coursePrice = 497.0
    try {
      const dbPrice = course.getFloat('price') || 0
      if (dbPrice > 0) {
        coursePrice = dbPrice
      } else {
        const bodyAmount = Number(body.amount) || 0
        if (bodyAmount > 0) coursePrice = bodyAmount
      }
    } catch (_) {
      const bodyAmount = Number(body.amount) || 0
      if (bodyAmount > 0) coursePrice = bodyAmount
    }
    let couponApplied = null
    let discountAmount = 0

    // Validação opcional de cupom de desconto (ex: DONNA10)
    const rawCoupon = (body.coupon || body.coupon_code || '').toString().trim().toUpperCase()
    if (rawCoupon) {
      try {
        const foundCoupons = $app.findRecordsByFilter(
          'coupons',
          'code = "' + rawCoupon + '" && active = true',
          '-created',
          1,
          0,
        )
        if (foundCoupons.length > 0) {
          const cRec = foundCoupons[0]
          const discType = cRec.getString('discount_type')
          const discVal = Number(cRec.get('discount_value')) || 0
          if (discType === 'percentage' && discVal > 0) {
            discountAmount = Math.round(((coursePrice * discVal) / 100) * 100) / 100
          } else if (discVal > 0) {
            discountAmount = discVal
          }
          if (discountAmount > 0) {
            coursePrice = Math.max(1, Math.round((coursePrice - discountAmount) * 100) / 100)
            couponApplied = {
              id: cRec.id,
              code: rawCoupon,
              discount_type: discType,
              discount_value: discVal,
              discount_amount: discountAmount,
            }
          }
        }
      } catch (errCoupon) {
        console.warn('Erro ao validar cupom no checkout:', errCoupon)
      }
    }

    const installmentsInput = Math.max(1, Math.min(12, parseInt(body.installments || 1, 10) || 1))

    // Mapeamento do método para billingType do Asaas
    let asaasBillingType = 'PIX'
    let internalMethod = 'pix'
    if (methodInput === 'cartao' || methodInput === 'credit_card' || methodInput === 'cartão') {
      asaasBillingType = 'CREDIT_CARD'
      internalMethod = 'cartao'
    } else if (methodInput === 'boleto' || methodInput === 'bank_slip') {
      asaasBillingType = 'BOLETO'
      internalMethod = 'boleto'
    } else {
      asaasBillingType = 'PIX'
      internalMethod = 'pix'
    }

    // Leitura segura da chave Asaas
    let asaasApiKey = ($os.getenv('ASAAS_API_KEY') || '').trim()
    let asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
    let asaasBaseUrl =
      asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'

    // Fallback para asaas_config se existir
    if (!asaasApiKey || asaasApiKey.length < 10) {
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
    }

    const isAsaasConfigured = Boolean(asaasApiKey && asaasApiKey.length > 10)

    // Se a chave não estiver configurada, degradação elegante
    if (!isAsaasConfigured) {
      // Registra a tentativa na coleção course_payments com status pendente
      const paymentsCol = $app.findCollectionByNameOrId('course_payments')
      const paymentRec = new Record(paymentsCol)
      paymentRec.set('user', authId)
      paymentRec.set('course', course.id)
      paymentRec.set('amount', coursePrice)
      paymentRec.set('currency', 'BRL')
      paymentRec.set('method', internalMethod)
      paymentRec.set('status', 'pending')
      paymentRec.set('attempts', 1)
      paymentRec.set(
        'metadata',
        JSON.stringify({
          reason: 'asaas_api_key_missing',
          student_name: studentName,
          student_email: studentEmail,
          installments: installmentsInput,
        }),
      )
      $app.save(paymentRec)

      return e.json(200, {
        success: false,
        payment_id: paymentRec.id,
        status: 'pending',
        amount: coursePrice,
        currency: 'BRL',
        method: internalMethod,
        is_configured: false,
        message:
          'Pagamento temporariamente indisponível — configuração pendente do gateway no servidor. Por favor, tente novamente em alguns instantes ou contate o suporte.',
      })
    }

    // Criar ou localizar customer no Asaas
    let asaasCustomerId = ''
    let asaasPaymentId = ''
    let asaasInvoiceUrl = ''
    let bankSlipUrl = ''
    let bankSlipCode = ''
    let pixQrCodeImage = ''
    let pixQrCodePayload = ''
    let asaasErrorDetail = ''

    try {
      const customerPayload = {
        name: studentName,
        email: studentEmail,
        cpfCnpj: cleanCpf || undefined,
        notificationDisabled: false,
      }

      const custRes = $http.send({
        url: asaasBaseUrl + '/customers',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          access_token: asaasApiKey,
        },
        body: JSON.stringify(customerPayload),
        timeout: 20,
      })

      if (custRes.statusCode >= 200 && custRes.statusCode < 300) {
        asaasCustomerId = custRes.json?.id || ''
      } else {
        // Tenta buscar por email existente
        const searchRes = $http.send({
          url: asaasBaseUrl + '/customers?email=' + encodeURIComponent(studentEmail),
          method: 'GET',
          headers: { access_token: asaasApiKey },
          timeout: 15,
        })
        if (searchRes.json?.data && searchRes.json.data.length > 0) {
          asaasCustomerId = searchRes.json.data[0].id
        } else if (cleanCpf) {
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

      if (!asaasCustomerId) {
        asaasErrorDetail = 'Não foi possível cadastrar o comprador no gateway Asaas.'
      } else {
        // Criar cobrança no Asaas com vencimento em 3 dias
        const dueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
        const paymentPayload = {
          customer: asaasCustomerId,
          billingType: asaasBillingType,
          value: coursePrice,
          dueDate: dueDate,
          description:
            'Acesso ao curso: ' + course.getString('title') + ' — Portal Comunidade MudarCurso',
          postalService: false,
        }

        // Suporte a parcelamento no cartão de crédito em até 12x
        if (asaasBillingType === 'CREDIT_CARD' && installmentsInput > 1) {
          paymentPayload.installmentCount = installmentsInput
          paymentPayload.totalValue = coursePrice
          delete paymentPayload.value
        }

        const payRes = $http.send({
          url: asaasBaseUrl + '/payments',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          body: JSON.stringify(paymentPayload),
          timeout: 20,
        })

        if (payRes.statusCode >= 200 && payRes.statusCode < 300) {
          asaasPaymentId = payRes.json?.id || ''
          asaasInvoiceUrl = payRes.json?.invoiceUrl || ''
          bankSlipUrl = payRes.json?.bankSlipUrl || ''
          bankSlipCode = payRes.json?.identificationField || payRes.json?.nossoNumero || ''

          // Se for PIX ou se gerou paymentId, buscar QR code do Asaas
          if (asaasPaymentId) {
            try {
              const pixRes = $http.send({
                url: asaasBaseUrl + '/payments/' + asaasPaymentId + '/pixQrCode',
                method: 'GET',
                headers: { access_token: asaasApiKey },
                timeout: 15,
              })
              if (pixRes.statusCode >= 200 && pixRes.statusCode < 300) {
                pixQrCodeImage = pixRes.json?.encodedImage || ''
                pixQrCodePayload = pixRes.json?.payload || ''
              }
            } catch (_) {}

            // Se for boleto e ainda não tiver linha digitável
            if (asaasBillingType === 'BOLETO' && !bankSlipCode) {
              try {
                const idFieldRes = $http.send({
                  url: asaasBaseUrl + '/payments/' + asaasPaymentId + '/identificationField',
                  method: 'GET',
                  headers: { access_token: asaasApiKey },
                  timeout: 15,
                })
                if (idFieldRes.statusCode >= 200 && idFieldRes.statusCode < 300) {
                  bankSlipCode =
                    idFieldRes.json?.identificationField || idFieldRes.json?.barCode || ''
                }
              } catch (_) {}
            }
          }
        } else {
          const desc = payRes.json?.errors?.[0]?.description || 'HTTP ' + payRes.statusCode
          asaasErrorDetail = 'Erro na emissão no gateway: ' + desc
        }
      }
    } catch (err) {
      console.warn('Erro na comunicação com Asaas:', err)
      asaasErrorDetail = 'Falha temporária de comunicação com o Asaas.'
    }

    // Gravar registro na coleção course_payments
    const paymentsCol = $app.findCollectionByNameOrId('course_payments')
    const paymentRec = new Record(paymentsCol)
    paymentRec.set('user', authId)
    paymentRec.set('course', course.id)
    paymentRec.set('amount', coursePrice)
    paymentRec.set('currency', 'BRL')
    paymentRec.set('method', internalMethod)
    paymentRec.set('status', asaasPaymentId ? 'pending' : 'pending')
    if (asaasPaymentId) paymentRec.set('asaas_payment_id', asaasPaymentId)
    if (asaasCustomerId) paymentRec.set('asaas_customer_id', asaasCustomerId)
    if (asaasInvoiceUrl) paymentRec.set('invoice_url', asaasInvoiceUrl)
    if (bankSlipUrl) paymentRec.set('bank_slip_url', bankSlipUrl)
    if (bankSlipCode) paymentRec.set('bank_slip_code', bankSlipCode)
    if (pixQrCodePayload) paymentRec.set('pix_qrcode_payload', pixQrCodePayload)
    if (pixQrCodeImage) paymentRec.set('pix_qrcode_image', pixQrCodeImage)
    paymentRec.set('attempts', 1)
    paymentRec.set(
      'metadata',
      JSON.stringify({
        billing_type: asaasBillingType,
        student_name: studentName,
        student_email: studentEmail,
        installments: installmentsInput,
        coupon_applied: couponApplied || undefined,
        discount_amount: discountAmount > 0 ? discountAmount : undefined,
        error_detail: asaasErrorDetail || undefined,
      }),
    )
    $app.save(paymentRec)

    if (!asaasPaymentId) {
      return e.json(200, {
        success: false,
        payment_id: paymentRec.id,
        status: 'pending',
        amount: coursePrice,
        currency: 'BRL',
        method: internalMethod,
        is_configured: true,
        message:
          'Pagamento temporariamente indisponível — ' +
          (asaasErrorDetail ||
            'não foi possível concluir a cobrança no Asaas. Verifique os dados e tente novamente.'),
      })
    }

    return e.json(200, {
      success: true,
      payment_id: paymentRec.id,
      status: 'pending',
      amount: coursePrice,
      currency: 'BRL',
      method: internalMethod,
      is_configured: true,
      asaas_payment_id: asaasPaymentId,
      asaas_customer_id: asaasCustomerId,
      invoice_url: asaasInvoiceUrl,
      bank_slip_url: bankSlipUrl,
      bank_slip_code: bankSlipCode,
      pix_qrcode_payload: pixQrCodePayload,
      pix_qrcode_image: pixQrCodeImage,
      course_title: course.getString('title'),
      coupon_applied: couponApplied || undefined,
      discount_amount: discountAmount > 0 ? discountAmount : undefined,
      message: 'Cobrança gerada com sucesso! Aguardando confirmação do pagamento.',
    })
  },
  $apis.requireAuth(),
)
