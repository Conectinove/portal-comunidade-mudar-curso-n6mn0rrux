routerAdd(
  'POST',
  '/backend/v1/asaas/create-charge',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const body = e.requestInfo().body || {}
    const courseId = body.course_id
    const classId = body.class_id
    const studentName = (body.student_name || e.auth?.get('name') || 'Aluno SERPRÓ').trim()
    const studentEmail = (body.student_email || e.auth?.get('email') || '').trim()
    const rawCpf = (body.student_cpf || '').toString()
    const cleanCpf = rawCpf.replace(/\D/g, '')

    if (!courseId || !classId) {
      return e.badRequestError('course_id e class_id são obrigatórios')
    }

    const course = $app.findRecordById('courses', courseId)
    const courseClass = $app.findRecordById('course_classes', classId)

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

    const accessCode = 'ALUNO-' + $security.randomString(8).toUpperCase()
    let asaasPaymentId = ''
    let asaasCustomerId = ''
    let asaasInvoiceUrl = ''
    let bankSlipCode = ''
    let pixQrCode = ''
    let pixCopyPaste = ''
    let dueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    let paymentStatus = 'pendente'
    let isRealAsaasConfigured = false
    let asaasErrorMessage = ''

    if (asaasApiKey && asaasApiKey.length > 10) {
      isRealAsaasConfigured = true
      try {
        // 1. Criar ou consultar cliente no Asaas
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
          // Busca por email se já existir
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

        if (asaasCustomerId) {
          // 2. Criar cobrança no Asaas (UNDEFINED para permitir PIX, Boleto e Cartão)
          const price = course.getInt('price') || 297.0
          const paymentPayload = {
            customer: asaasCustomerId,
            billingType: 'UNDEFINED',
            value: price,
            dueDate: dueDate,
            description:
              'Matrícula no curso ' + course.getString('title') + ' - Comunidade MudarCurso',
            postalService: false,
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
            asaasInvoiceUrl = payRes.json?.invoiceUrl || payRes.json?.bankSlipUrl || ''
            bankSlipCode = payRes.json?.identificationField || payRes.json?.nossoNumero || ''

            // 3. Tentar obter QR Code Pix imediato da cobrança gerada
            if (asaasPaymentId) {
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
                console.log('Aviso: QR Code Pix não retornado imediatamente:', pixErr)
              }
            }
          } else {
            const errDetail = payRes.json?.errors?.[0]?.description || 'Erro ao gerar pagamento'
            asaasErrorMessage = 'Asaas retornou status ' + payRes.statusCode + ': ' + errDetail
          }
        } else {
          asaasErrorMessage = 'Não foi possível registrar o cliente no Asaas.'
        }
      } catch (asaasErr) {
        console.log('Erro ao comunicar com a API do Asaas:', asaasErr)
        asaasErrorMessage = 'Falha de comunicação com a API do Asaas.'
      }
    }

    // Criar ou atualizar enrollment
    let enrollment = null
    const enrollmentsCol = $app.findCollectionByNameOrId('enrollments')
    const existingEnrollments = $app.findRecordsByFilter(
      'enrollments',
      'student = "' + authId + '" && class = "' + classId + '"',
      'created',
      1,
      0,
    )

    if (existingEnrollments.length > 0) {
      enrollment = existingEnrollments[0]
      if (enrollment.getString('payment_status') === 'paga') {
        paymentStatus = 'paga'
      }
    } else {
      enrollment = new Record(enrollmentsCol)
      enrollment.set('student', authId)
      enrollment.set('class', classId)
      enrollment.set('course', courseId)
      enrollment.set('access_code', accessCode)
    }

    enrollment.set('student_name', studentName)
    enrollment.set('student_email', studentEmail)
    enrollment.set('student_cpf', rawCpf)
    enrollment.set('amount', course.getInt('price') || 297.0)
    enrollment.set('due_date', dueDate)
    enrollment.set('billing_type', 'UNDEFINED')
    if (paymentStatus) enrollment.set('payment_status', paymentStatus)
    if (asaasPaymentId) enrollment.set('asaas_payment_id', asaasPaymentId)
    if (asaasCustomerId) enrollment.set('asaas_customer_id', asaasCustomerId)
    if (asaasInvoiceUrl) enrollment.set('asaas_invoice_url', asaasInvoiceUrl)
    if (bankSlipCode) enrollment.set('bank_slip_code', bankSlipCode)
    if (pixQrCode) enrollment.set('pix_qr_code', pixQrCode)
    if (pixCopyPaste) enrollment.set('pix_copy_paste', pixCopyPaste)
    $app.save(enrollment)

    const notice = isRealAsaasConfigured
      ? asaasPaymentId
        ? 'Cobrança real gerada com sucesso no Asaas.'
        : 'Chave Asaas configurada, mas a API retornou: ' +
          (asaasErrorMessage || 'Erro desconhecido')
      : 'Cobrança online temporariamente indisponível (a chave ASAAS_API_KEY aguarda configuração no servidor).'

    return e.json(200, {
      enrollment_id: enrollment.id,
      access_code: enrollment.getString('access_code'),
      payment_status: enrollment.getString('payment_status'),
      amount: enrollment.getInt('amount'),
      due_date: dueDate,
      asaas_payment_id: asaasPaymentId,
      asaas_customer_id: asaasCustomerId,
      asaas_invoice_url: asaasInvoiceUrl,
      bank_slip_code: bankSlipCode,
      pix_qr_code: pixQrCode,
      pix_copy_paste: pixCopyPaste,
      is_real_asaas_configured: isRealAsaasConfigured,
      class_name: courseClass.getString('name'),
      course_title: course.getString('title'),
      notice: notice,
    })
  },
  $apis.requireAuth(),
)
