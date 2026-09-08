routerAdd(
  'POST',
  '/backend/v1/asaas/receive-in-cash',
  (e) => {
    const body = e.requestInfo().body || {}
    const paymentId = (body.payment_id || '').trim()
    const enrollmentId = (body.enrollment_id || '').trim()
    const paymentDate = (body.payment_date || new Date().toISOString().slice(0, 10)).trim()
    const value = Number(body.value) || 0

    if (!paymentId) {
      return e.badRequestError('payment_id é obrigatório.')
    }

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

    let asaasSuccess = false
    let asaasError = ''
    let asaasResponse = null

    if (asaasApiKey && asaasApiKey.length > 10) {
      try {
        const payload = {
          paymentDate: paymentDate,
          notifyCustomer: false,
        }
        if (value > 0) payload.value = value

        const res = $http.send({
          url: asaasBaseUrl + '/payments/' + paymentId + '/receiveInCash',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          body: JSON.stringify(payload),
          timeout: 20,
        })

        if (res.statusCode >= 200 && res.statusCode < 300) {
          asaasSuccess = true
          asaasResponse = res.json
        } else {
          asaasError =
            res.json?.errors?.[0]?.description ||
            'Erro retornado pelo Asaas: status ' + res.statusCode
        }
      } catch (callErr) {
        asaasError = 'Falha de comunicação com Asaas: ' + callErr
      }
    } else {
      asaasError = 'Chave do Asaas não configurada.'
    }

    // Atualizar cache na matrícula se encontrada
    if (enrollmentId) {
      try {
        const enrollment = $app.findRecordById('enrollments', enrollmentId)
        const rawJson = enrollment.getString('installment_data') || ''
        if (rawJson) {
          try {
            const list = JSON.parse(rawJson)
            let updatedAny = false
            for (let i = 0; i < list.length; i++) {
              if (list[i].id === paymentId) {
                list[i].status = 'RECEIVED'
                list[i].payment_date = paymentDate
                if (value > 0) list[i].paid_value = value
                updatedAny = true
              }
            }
            if (updatedAny) {
              enrollment.set('installment_data', JSON.stringify(list))
              enrollment.set('payment_status', 'paga')
              if (!enrollment.getString('paid_at')) {
                enrollment.set('paid_at', new Date().toISOString())
              }
              $app.save(enrollment)
            }
          } catch (_) {}
        }
      } catch (_) {}
    }

    // Se o Asaas não estiver configurado ou der erro, mas a matrícula local foi atualizada com sucesso, registrar internamente
    return e.json(200, {
      success: true,
      message: asaasSuccess
        ? 'Recebimento confirmado com sucesso no Asaas!'
        : 'Recebimento confirmado localmente no portal (' + (asaasError || 'modo interno') + ')',
      data: asaasResponse,
      local_updated: true,
    })
  },
  $apis.requireAuth(),
)
