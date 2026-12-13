routerAdd(
  'GET',
  '/backend/v1/asaas/installments/{enrollmentId}',
  (e) => {
    // Exige login: a rota expõe dados de matrícula e CPF do aluno.
    const enrollmentId = (e.request.pathValue('enrollmentId') || '').trim()

    if (!enrollmentId) {
      return e.badRequestError('ID da matrícula é obrigatório e não pode ser vazio.')
    }

    let enrollment = null
    try {
      enrollment = $app.findRecordById('enrollments', enrollmentId)
    } catch (_) {
      try {
        const records = $app.findRecordsByFilter(
          'enrollments',
          'id = "' +
            enrollmentId.replace(/["\\]/g, '') +
            '" || access_code = "' +
            enrollmentId.replace(/["\\]/g, '') +
            '"',
          '-created',
          1,
          0,
        )
        if (records && records.length > 0) {
          enrollment = records[0]
        }
      } catch (_) {}
    }

    if (!enrollment) {
      return e.notFoundError('Matrícula não encontrada no sistema.')
    }

    // Somente o dono da matrícula ou administrador pode ver os detalhes.
    const callerRole = e.auth ? e.auth.getString('role') : ''
    const isAdmin = callerRole === 'admin' || callerRole === 'admin_master'
    const isOwner = !!e.auth && enrollment.getString('student') === e.auth.id
    if (!isOwner && !isAdmin) {
      return e.forbiddenError('Você não tem permissão para ver os detalhes desta matrícula.')
    }

    const asaasInstallmentId = enrollment.getString('asaas_installment_id') || ''
    const asaasPaymentId = enrollment.getString('asaas_payment_id') || ''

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

    let payments = []
    let bookPdfUrl = ''

    if (asaasApiKey && asaasApiKey.length > 10) {
      if (asaasInstallmentId) {
        // 1. Buscar pagamentos do parcelamento no Asaas
        try {
          const payRes = $http.send({
            url: asaasBaseUrl + '/installments/' + asaasInstallmentId + '/payments',
            method: 'GET',
            headers: { access_token: asaasApiKey },
            timeout: 20,
          })
          if (payRes.statusCode >= 200 && payRes.statusCode < 300 && payRes.json?.data) {
            const raw = payRes.json.data
            raw.sort((a, b) => (a.installmentNumber || 0) - (b.installmentNumber || 0))
            payments = raw.map((p) => ({
              id: p.id,
              installment_number: p.installmentNumber,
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

            enrollment.set('installment_data', JSON.stringify(payments))
            $app.save(enrollment)
          }
        } catch (err) {
          console.log('Erro ao buscar pagamentos de installment no Asaas:', err)
        }

        // 2. Link do carnê presencial / todos os boletos
        bookPdfUrl =
          asaasBaseUrl.replace('/api/v3', '') +
          '/v3/installments/' +
          asaasInstallmentId +
          '/paymentBook'
      } else if (asaasPaymentId) {
        // Cobrança avulsa única
        try {
          const singleRes = $http.send({
            url: asaasBaseUrl + '/payments/' + asaasPaymentId,
            method: 'GET',
            headers: { access_token: asaasApiKey },
            timeout: 15,
          })
          if (singleRes.statusCode >= 200 && singleRes.statusCode < 300 && singleRes.json) {
            const p = singleRes.json
            payments = [
              {
                id: p.id,
                installment_number: 1,
                value: p.value,
                net_value: p.netValue,
                due_date: p.dueDate,
                status: p.status,
                payment_date: p.paymentDate || p.clientPaymentDate || null,
                invoice_url: p.invoiceUrl || '',
                bank_slip_url: p.bankSlipUrl || '',
                identification_field: p.identificationField || p.nossoNumero || '',
                nosso_numero: p.nossoNumero || '',
                description: p.description || '',
              },
            ]
          }
        } catch (_) {}
      }
    }

    // Fallback se Asaas não respondeu ou não configurado
    if (payments.length === 0) {
      const rawStored = enrollment.getString('installment_data')
      if (rawStored) {
        try {
          payments = JSON.parse(rawStored)
        } catch (_) {}
      }
    }

    return e.json(200, {
      enrollment_id: enrollment.id,
      access_code: enrollment.getString('access_code'),
      student_name: enrollment.getString('student_name'),
      student_email: enrollment.getString('student_email'),
      student_cpf: enrollment.getString('student_cpf'),
      amount: enrollment.getInt('amount'),
      installment_count: enrollment.getInt('installment_count') || payments.length || 1,
      installment_value: enrollment.getInt('installment_value') || (payments[0]?.value ?? 0),
      asaas_installment_id: asaasInstallmentId || null,
      asaas_payment_id: asaasPaymentId || null,
      book_pdf_url: bookPdfUrl || null,
      payments: payments,
    })
  },
  $apis.requireAuth(),
)
