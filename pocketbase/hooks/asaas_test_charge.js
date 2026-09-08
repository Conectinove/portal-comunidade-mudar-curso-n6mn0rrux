// Endpoint de teste administrativo para testar cobrança Pix real no Asaas e imediatamente excluí-la
// Exclusivo para administradores autenticados.
// Não cobra ninguém, não altera matrículas de alunos reais.
routerAdd(
  'POST',
  '/backend/v1/asaas/test-charge',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const userRole = e.auth?.getString('role')
    if (userRole !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores')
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

    if (!asaasApiKey || asaasApiKey.length < 10) {
      return e.badRequestError('Chave ASAAS_API_KEY não configurada no ambiente')
    }

    const headers = {
      'Content-Type': 'application/json',
      access_token: asaasApiKey,
    }

    let customerId = ''
    let paymentId = ''
    let invoiceUrl = ''
    let pixQrCode = ''
    let pixCopyPaste = ''
    let deleteSuccess = false
    let deleteMessage = ''
    const logs = []

    try {
      // 1. Criar ou localizar cliente de teste no Asaas com CPF válido
      const testEmail = 'teste.homologacao.admin@mudarcurso.com.br'
      const testCpf = '52998224725'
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
            name: 'Teste Homologação Asaas MudarCurso',
            email: testEmail,
            cpfCnpj: testCpf,
            notificationDisabled: true,
          }),
          timeout: 15,
        })
        if (createCustRes.statusCode >= 200 && createCustRes.statusCode < 300) {
          customerId = createCustRes.json?.id || ''
          logs.push('Cliente de teste criado com sucesso: ' + customerId)
        } else {
          // Fallback buscando o primeiro cliente existente
          const fallbackRes = $http.send({
            url: asaasBaseUrl + '/customers?limit=1',
            method: 'GET',
            headers: headers,
            timeout: 15,
          })
          if (fallbackRes.json?.data && fallbackRes.json.data.length > 0) {
            customerId = fallbackRes.json.data[0].id
            logs.push('Usando cliente existente para teste: ' + customerId)
          } else {
            return e.json(502, {
              success: false,
              step: 'create_customer',
              status: createCustRes.statusCode,
              error:
                createCustRes.json?.errors?.[0]?.description || 'Falha ao obter cliente de teste',
              logs: logs,
            })
          }
        }
      }

      if (!customerId) {
        return e.json(502, {
          success: false,
          step: 'customer_resolution',
          error: 'Não foi possível resolver o ID do cliente Asaas',
        })
      }

      // 2. Criar cobrança PIX de R$ 297,00 (valor do curso SERPRÓ)
      const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
      const payRes = $http.send({
        url: asaasBaseUrl + '/payments',
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          customer: customerId,
          billingType: 'PIX',
          value: 297.0,
          dueDate: dueDate,
          description: '[TESTE AUTOMATIZADO - SERA EXCLUIDO] Homologação MudarCurso SERPRO',
          postalService: false,
        }),
        timeout: 20,
      })

      if (payRes.statusCode >= 200 && payRes.statusCode < 300) {
        paymentId = payRes.json?.id || ''
        invoiceUrl = payRes.json?.invoiceUrl || ''
        logs.push('Cobrança Pix criada com ID: ' + paymentId)
      } else {
        return e.json(502, {
          success: false,
          step: 'create_payment',
          status: payRes.statusCode,
          error: payRes.json?.errors?.[0]?.description || 'Falha ao criar cobrança Asaas',
          logs: logs,
        })
      }

      // 3. Obter QR Code Pix
      if (paymentId) {
        try {
          const pixRes = $http.send({
            url: asaasBaseUrl + '/payments/' + paymentId + '/pixQrCode',
            method: 'GET',
            headers: headers,
            timeout: 15,
          })
          if (pixRes.statusCode >= 200 && pixRes.statusCode < 300) {
            pixQrCode = pixRes.json?.encodedImage
              ? 'data:image/png;base64,' + pixRes.json.encodedImage
              : ''
            pixCopyPaste = pixRes.json?.payload || ''
            logs.push('QR Code Pix e Copia-e-Cola obtidos com sucesso')
          } else {
            logs.push('Aviso: Asaas retornou status ' + pixRes.statusCode + ' ao obter pixQrCode')
          }
        } catch (pixErr) {
          logs.push('Aviso de exceção pixQrCode: ' + (pixErr?.message || 'erro'))
        }

        // 4. Excluir a cobrança de teste imediatamente para não poluir o painel nem gerar cobrança pendente
        try {
          const delRes = $http.send({
            url: asaasBaseUrl + '/payments/' + paymentId,
            method: 'DELETE',
            headers: headers,
            timeout: 15,
          })
          if (delRes.statusCode >= 200 && delRes.statusCode < 300) {
            deleteSuccess = true
            deleteMessage =
              'Cobrança ' + paymentId + ' excluída com sucesso do Asaas (painel limpo).'
            logs.push(deleteMessage)
          } else {
            deleteSuccess = false
            deleteMessage =
              'Asaas retornou status ' +
              delRes.statusCode +
              ' ao deletar: ' +
              (delRes.json?.errors?.[0]?.description || '')
            logs.push(deleteMessage)
          }
        } catch (delErr) {
          deleteSuccess = false
          deleteMessage = 'Erro ao deletar cobrança: ' + (delErr?.message || 'timeout')
          logs.push(deleteMessage)
        }
      }

      return e.json(200, {
        success: true,
        environment: asaasEnv,
        payment_id_created: paymentId,
        invoice_url: invoiceUrl,
        has_pix_qrcode: Boolean(pixQrCode),
        has_pix_copypaste: Boolean(pixCopyPaste),
        pix_copypaste_sample: pixCopyPaste ? pixCopyPaste.slice(0, 30) + '...' : '',
        deleted_cleanly: deleteSuccess,
        delete_message: deleteMessage,
        logs: logs,
      })
    } catch (err) {
      console.warn('Exceção no teste de cobrança Asaas:', err)
      return e.json(500, {
        success: false,
        error: 'Exceção interna: ' + (err?.message || 'erro desconhecido'),
        logs: logs,
      })
    }
  },
  $apis.requireAuth(),
)
