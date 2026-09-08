migrate(
  (app) => {
    // 1. Dados do aluno de teste real com CPF válido
    const studentName = 'Carlos Silva Teste'
    const studentEmail = 'carlos.teste.serpro@mudarcurso.com.br'
    const validCpf = '52998224725'

    // 2. Localizar curso e turma SERPRÓ
    let course = null
    try {
      course = app.findFirstRecordByData('courses', 'slug', 'serpro-capacitacao')
    } catch (_) {
      const courses = app.findRecordsByFilter(
        'courses',
        "active = true || id != ''",
        'created',
        1,
        0,
      )
      if (courses.length > 0) course = courses[0]
    }
    if (!course) return

    let courseClass = null
    try {
      const classes = app.findRecordsByFilter(
        'course_classes',
        'course = "' + course.id + '"',
        'created',
        1,
        0,
      )
      if (classes.length > 0) courseClass = classes[0]
    } catch (_) {}
    if (!courseClass) return

    // 3. Localizar ou criar usuário do aluno
    let studentUser = null
    try {
      studentUser = app.findAuthRecordByEmail('_pb_users_auth_', studentEmail)
    } catch (_) {
      const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
      studentUser = new Record(usersCol)
      studentUser.setEmail(studentEmail)
      studentUser.setPassword('Skip@Pass123')
      studentUser.setVerified(true)
      studentUser.set('name', studentName)
      studentUser.set('role', 'member')
      app.save(studentUser)
    }

    // 4. Verificar se já existe matrícula de teste com cobrança gerada
    const enrollmentsCol = app.findCollectionByNameOrId('enrollments')
    const existing = app.findRecordsByFilter(
      'enrollments',
      'student = "' + studentUser.id + '" && class = "' + courseClass.id + '"',
      'created',
      1,
      0,
    )

    let enrollment = null
    if (existing.length > 0) {
      enrollment = existing[0]
      // Se já tem cobrança ativa e dados Pix, não recriar
      if (enrollment.getString('asaas_payment_id') && enrollment.getString('pix_copy_paste')) {
        return
      }
    } else {
      enrollment = new Record(enrollmentsCol)
      const accessCode = 'ALUNO-SERPRO-' + $security.randomString(6).toUpperCase()
      enrollment.set('student', studentUser.id)
      enrollment.set('class', courseClass.id)
      enrollment.set('course', course.id)
      enrollment.set('access_code', accessCode)
    }

    // 5. Integração com API Asaas
    let asaasApiKey = ''
    try {
      const keyRec = app.findFirstRecordByData('asaas_config', 'key', 'api_key')
      asaasApiKey = keyRec.getString('value')
    } catch (_) {}

    if (!asaasApiKey || asaasApiKey.length < 10) return

    const asaasBaseUrl = 'https://api.asaas.com/v3'
    let asaasCustomerId = enrollment.getString('asaas_customer_id') || ''
    let asaasPaymentId = enrollment.getString('asaas_payment_id') || ''
    let asaasInvoiceUrl = enrollment.getString('asaas_invoice_url') || ''
    let bankSlipCode = enrollment.getString('bank_slip_code') || ''
    let pixQrCode = enrollment.getString('pix_qr_code') || ''
    let pixCopyPaste = enrollment.getString('pix_copy_paste') || ''
    const dueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

    // A. Criar/buscar cliente no Asaas
    if (!asaasCustomerId) {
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
            cpfCnpj: validCpf,
            notificationDisabled: false,
          }),
          timeout: 20,
        })

        if (custRes.statusCode >= 200 && custRes.statusCode < 300) {
          asaasCustomerId = custRes.json?.id || ''
        } else {
          // Busca por email ou CPF
          const sRes = $http.send({
            url: asaasBaseUrl + '/customers?email=' + encodeURIComponent(studentEmail),
            method: 'GET',
            headers: { access_token: asaasApiKey },
            timeout: 15,
          })
          if (sRes.json?.data && sRes.json.data.length > 0) {
            asaasCustomerId = sRes.json.data[0].id
          } else {
            const cpfRes = $http.send({
              url: asaasBaseUrl + '/customers?cpfCnpj=' + encodeURIComponent(validCpf),
              method: 'GET',
              headers: { access_token: asaasApiKey },
              timeout: 15,
            })
            if (cpfRes.json?.data && cpfRes.json.data.length > 0) {
              asaasCustomerId = cpfRes.json.data[0].id
            }
          }
        }
      } catch (custErr) {
        console.warn('Erro ao criar/buscar cliente Asaas:', custErr)
      }
    }

    // B. Criar cobrança Asaas Pix R$ 297,00 (UNDEFINED ou PIX para permitir Pix imediato com fatura)
    if (asaasCustomerId && !asaasPaymentId) {
      try {
        const price = course.getInt('price') || 297.0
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
            value: price,
            dueDate: dueDate,
            description: 'Matrícula no curso SERPRÓ — Tecnologia & Métodos - Comunidade MudarCurso',
            postalService: false,
          }),
          timeout: 20,
        })

        if (payRes.statusCode >= 200 && payRes.statusCode < 300) {
          asaasPaymentId = payRes.json?.id || ''
          asaasInvoiceUrl = payRes.json?.invoiceUrl || payRes.json?.bankSlipUrl || ''
          bankSlipCode = payRes.json?.identificationField || payRes.json?.nossoNumero || ''
        }
      } catch (payErr) {
        console.warn('Erro ao criar pagamento Asaas:', payErr)
      }
    }

    // C. Buscar QR Code Pix da cobrança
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
        console.warn('Erro ao buscar QR Code Pix:', pixErr)
      }
    }

    // 6. Atualizar matrícula no banco (status PENDENTE conforme pedido para teste real)
    enrollment.set('student_name', studentName)
    enrollment.set('student_email', studentEmail)
    enrollment.set('student_cpf', '529.982.247-25')
    enrollment.set('amount', 297.0)
    enrollment.set('payment_status', 'pendente')
    enrollment.set('due_date', dueDate)
    enrollment.set('billing_type', 'UNDEFINED')
    if (asaasPaymentId) enrollment.set('asaas_payment_id', asaasPaymentId)
    if (asaasCustomerId) enrollment.set('asaas_customer_id', asaasCustomerId)
    if (asaasInvoiceUrl) enrollment.set('asaas_invoice_url', asaasInvoiceUrl)
    if (bankSlipCode) enrollment.set('bank_slip_code', bankSlipCode)
    if (pixQrCode) enrollment.set('pix_qr_code', pixQrCode)
    if (pixCopyPaste) enrollment.set('pix_copy_paste', pixCopyPaste)

    app.save(enrollment)
  },
  () => {},
)
