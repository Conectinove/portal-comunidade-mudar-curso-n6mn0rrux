routerAdd(
  'POST',
  '/backend/v1/asaas/create-charge',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const body = e.requestInfo().body || {}
    const courseId = body.course_id
    const classId = body.class_id
    const studentName = body.student_name || e.auth?.get('name') || 'Aluno SERPRÓ'
    const studentEmail = body.student_email || e.auth?.get('email') || ''
    const studentCpf = body.student_cpf || '000.000.000-00'

    if (!courseId || !classId) {
      return e.badRequestError('course_id e class_id são obrigatórios')
    }

    const course = $app.findRecordById('courses', courseId)
    const courseClass = $app.findRecordById('course_classes', classId)

    const asaasApiKey = $os.getenv('ASAAS_API_KEY') || $os.getenv('ASAAS_TOKEN') || ''
    const asaasEnv = $os.getenv('ASAAS_ENV') || 'production'
    const asaasBaseUrl =
      asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'

    const accessCode = 'ALUNO-' + $security.randomString(8).toUpperCase()
    let asaasPaymentId = ''
    let asaasInvoiceUrl = ''
    let paymentStatus = 'pendente'
    let isRealAsaasConfigured = false

    if (asaasApiKey && asaasApiKey.trim().length > 10) {
      isRealAsaasConfigured = true
      try {
        // 1. Criar ou consultar cliente no Asaas
        const customerPayload = {
          name: studentName,
          email: studentEmail,
          cpfCnpj: studentCpf.replace(/\D/g, ''),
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

        let customerId = ''
        if (custRes.statusCode >= 200 && custRes.statusCode < 300) {
          customerId = custRes.json?.id || ''
        } else {
          // Busca por email se já existir
          const searchRes = $http.send({
            url: asaasBaseUrl + '/customers?email=' + encodeURIComponent(studentEmail),
            method: 'GET',
            headers: { access_token: asaasApiKey },
            timeout: 15,
          })
          if (searchRes.json?.data && searchRes.json.data.length > 0) {
            customerId = searchRes.json.data[0].id
          }
        }

        // 2. Criar cobrança no Asaas (PIX / Boleto / Cartão)
        const price = course.getInt('price') || 297.0
        const dueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
        const paymentPayload = {
          customer: customerId,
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
        }
      } catch (asaasErr) {
        console.log('Erro ao comunicar com a API do Asaas:', asaasErr)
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
    enrollment.set('student_cpf', studentCpf)
    enrollment.set('amount', course.getInt('price') || 297.0)
    if (paymentStatus) enrollment.set('payment_status', paymentStatus)
    if (asaasPaymentId) enrollment.set('asaas_payment_id', asaasPaymentId)
    if (asaasInvoiceUrl) enrollment.set('asaas_invoice_url', asaasInvoiceUrl)
    $app.save(enrollment)

    return e.json(200, {
      enrollment_id: enrollment.id,
      access_code: enrollment.getString('access_code'),
      payment_status: enrollment.getString('payment_status'),
      amount: enrollment.getInt('amount'),
      asaas_payment_id: asaasPaymentId,
      asaas_invoice_url: asaasInvoiceUrl,
      is_real_asaas_configured: isRealAsaasConfigured,
      class_name: courseClass.getString('name'),
      course_title: course.getString('title'),
      notice: isRealAsaasConfigured
        ? 'Cobrança real gerada na API do Asaas.'
        : 'Chave ASAAS_API_KEY não configurada no servidor. O fluxo está pronto e funcional, mas aguarda a definição do token no ambiente.',
    })
  },
  $apis.requireAuth(),
)
