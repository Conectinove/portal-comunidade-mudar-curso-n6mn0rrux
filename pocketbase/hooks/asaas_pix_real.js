// Endpoint de teste REAL de pagamento Pix no Asaas (valor simbólico de R$ 1,00)
// Exclusivo para administradores autenticados.
// Diferente de asaas_test_charge.js (que cria e EXCLUI a cobrança), aqui a cobrança
// fica PERSISTIDA no Asaas: retorna invoiceUrl + QR Code (imagem/payload) para o
// admin pagar de verdade com o celular. A confirmação chega pelo fluxo normal do
// asaas_webhook.js (PAYMENT_RECEIVED/PAYMENT_CONFIRMED) — nada é cancelado aqui.
routerAdd(
  'POST',
  '/backend/v1/asaas/pix-test',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const userRole = e.auth?.getString('role') || ''
    if (userRole !== 'admin_master' && userRole !== 'admin' && userRole !== 'professor') {
      return e.forbiddenError('Acesso restrito a administradores')
    }

    // Fonte de credenciais: mesma dos hooks asaas_* existentes
    // (segredo ASAAS_API_KEY no ambiente, com fallback para a coleção asaas_config).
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
      return e.json(200, {
        success: false,
        configured: false,
        error_code: 'MISSING_API_KEY',
        message:
          'Chave ASAAS_API_KEY não encontrada. Adicione o segredo ASAAS_API_KEY no painel Skip Cloud (Configurações > Segredos) para gerar o Pix de teste.',
      })
    }

    const headers = {
      'Content-Type': 'application/json',
      access_token: asaasApiKey,
      'User-Agent': 'MudarCurso-SkipCloud/pix-test',
    }

    const logs = []
    const PIX_VALUE = 1.0

    try {
      // 1. Criar ou localizar um cliente de teste no Asaas (CPF válido de homologação,
      //    mesmo padrão de asaas_test_charge.js) para atrelar a cobrança.
      const testEmail = 'teste.homologacao.admin@mudarcurso.com.br'
      const testCpf = '52998224725'
      let customerId = ''

      const searchRes = $http.send({
        url: asaasBaseUrl + '/customers?cpfCnpj=' + encodeURIComponent(testCpf),
        method: 'GET',
        headers: headers,
        timeout: 15,
      })

      if (searchRes.json?.data && searchRes.json.data.length > 0) {
        customerId = searchRes.json.data[0].id
        logs.push('Cliente de teste localizado: ' + customerId)
      } else {
        const createCustRes = $http.send({
          url: asaasBaseUrl + '/customers',
          method: 'POST',
          headers: headers,
          body: JSON.stringify({
            name: 'Teste Pix Real MudarCurso',
            email: testEmail,
            cpfCnpj: testCpf,
            notificationDisabled: true,
          }),
          timeout: 15,
        })
        if (createCustRes.statusCode >= 200 && createCustRes.statusCode < 300) {
          customerId = createCustRes.json?.id || ''
          logs.push('Cliente de teste criado: ' + customerId)
        } else {
          const fallbackRes = $http.send({
            url: asaasBaseUrl + '/customers?limit=1',
            method: 'GET',
            headers: headers,
            timeout: 15,
          })
          if (fallbackRes.json?.data && fallbackRes.json.data.length > 0) {
            customerId = fallbackRes.json.data[0].id
            logs.push('Usando cliente existente: ' + customerId)
          }
        }
      }

      if (!customerId) {
        return e.json(502, {
          success: false,
          step: 'customer_resolution',
          error: 'Não foi possível obter um cliente Asaas para a cobrança de teste.',
          logs: logs,
        })
      }

      // 2. Criar a cobrança Pix de R$ 1,00 — PERSISTIDA (sem DELETE). O pagamento
      //    confirmado é processado pelo asaas_webhook.js normalmente.
      const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
      const payRes = $http.send({
        url: asaasBaseUrl + '/payments',
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          customer: customerId,
          billingType: 'PIX',
          value: PIX_VALUE,
          dueDate: dueDate,
          description: '[TESTE PIX REAL] Checkout MudarCurso — R$ 1,00 (pagável)',
          postalService: false,
        }),
        timeout: 20,
      })

      if (!(payRes.statusCode >= 200 && payRes.statusCode < 300)) {
        return e.json(502, {
          success: false,
          step: 'create_payment',
          status: payRes.statusCode,
          error: payRes.json?.errors?.[0]?.description || 'Falha ao criar cobrança Pix no Asaas',
          logs: logs,
        })
      }

      const paymentId = payRes.json?.id || ''
      const invoiceUrl = payRes.json?.invoiceUrl || ''
      logs.push('Cobrança Pix persistida no Asaas: ' + paymentId)

      // 3. Obter QR Code Pix (imagem base64 + payload copia-e-cola)
      let pixQrCodeImage = ''
      let pixCopyPaste = ''
      try {
        const pixRes = $http.send({
          url: asaasBaseUrl + '/payments/' + paymentId + '/pixQrCode',
          method: 'GET',
          headers: headers,
          timeout: 15,
        })
        if (pixRes.statusCode >= 200 && pixRes.statusCode < 300) {
          pixQrCodeImage = pixRes.json?.encodedImage
            ? 'data:image/png;base64,' + pixRes.json.encodedImage
            : ''
          pixCopyPaste = pixRes.json?.payload || ''
          logs.push('QR Code Pix e copia-e-cola obtidos com sucesso')
        } else {
          logs.push('Aviso: status ' + pixRes.statusCode + ' ao obter pixQrCode')
        }
      } catch (pixErr) {
        logs.push('Aviso de exceção pixQrCode: ' + (pixErr?.message || 'erro'))
      }

      return e.json(200, {
        success: true,
        configured: true,
        environment: asaasEnv,
        asaas_payment_id: paymentId,
        amount: PIX_VALUE,
        invoice_url: invoiceUrl,
        pix_qrcode_image: pixQrCodeImage,
        pix_copypaste: pixCopyPaste,
        message:
          'Cobrança Pix de R$ 1,00 criada e mantida no Asaas. Pague pelo QR Code ou copia-e-cola — a confirmação chega automaticamente via webhook.',
        logs: logs,
      })
    } catch (err) {
      console.warn('[asaas-pix-test] Exceção ao gerar Pix de teste:', err)
      return e.json(500, {
        success: false,
        error: 'Exceção interna: ' + (err?.message || 'erro desconhecido'),
        logs: logs,
      })
    }
  },
  $apis.requireAuth(),
)
