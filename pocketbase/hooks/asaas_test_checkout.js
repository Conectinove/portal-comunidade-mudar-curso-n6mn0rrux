// Endpoint para teste de validação e checkout real da integração Asaas
// Exclusivo para administradores autenticados.
// Valida a presença de ASAAS_API_KEY no ambiente ($os.getenv) e testa conectividade real com a API do Asaas.
routerAdd(
  'POST',
  '/backend/v1/asaas/test-checkout',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const userRole = e.auth?.getString('role')
    if (userRole !== 'admin_master' && userRole !== 'admin' && userRole !== 'professor') {
      return e.forbiddenError('Acesso restrito a administradores')
    }

    const startTime = Date.now()
    const envApiKey = ($os.getenv('ASAAS_API_KEY') || $os.getenv('ASAAS_TOKEN') || '').trim()
    let configApiKey = ''
    let asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
    let asaasBaseUrl =
      asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'

    try {
      const records = $app.findRecordsByFilter('asaas_config', "id != ''", 'key', 10, 0)
      for (const rec of records) {
        const k = rec.getString('key')
        const v = rec.getString('value')
        if (k === 'api_key' && v) configApiKey = v.trim()
        if (k === 'environment' && v) asaasEnv = v.trim()
        if (k === 'api_base_url' && v) asaasBaseUrl = v.trim()
      }
    } catch (_) {}

    const asaasApiKey = envApiKey || configApiKey
    const keyOrigin = envApiKey ? 'env_secret' : configApiKey ? 'database_config' : 'none'

    // Se a chave não existir no ambiente nem no banco
    if (!asaasApiKey || asaasApiKey.length < 10) {
      return e.json(200, {
        success: false,
        configured: false,
        error_code: 'MISSING_API_KEY',
        message:
          'Chave ASAAS_API_KEY não encontrada. Adicione o segredo ASAAS_API_KEY no painel Skip Cloud (Configurações > Segredos) para habilitar o checkout real.',
        instruction:
          'Acesse o painel Skip Cloud > Settings / Secrets > crie ASAAS_API_KEY com a chave de produção gerada no Asaas (em Integrações > Chaves de API).',
        checked_sources: {
          env_os: Boolean(envApiKey),
          db_config: Boolean(configApiKey),
        },
      })
    }

    // Headers para a API do Asaas
    const headers = {
      'Content-Type': 'application/json',
      access_token: asaasApiKey,
      'User-Agent': 'MudarCurso-SkipCloud/0.0.415',
    }

    try {
      // 1. Chamada leve para listar primeiros pagamentos para testar auth e latência
      const testRes = $http.send({
        url: asaasBaseUrl + '/payments?limit=1',
        method: 'GET',
        headers: headers,
        timeout: 15,
      })

      const latencyMs = Date.now() - startTime

      if (testRes.statusCode === 401 || testRes.statusCode === 403) {
        return e.json(200, {
          success: false,
          configured: true,
          key_origin: keyOrigin,
          valid: false,
          status_code: testRes.statusCode,
          latency_ms: latencyMs,
          environment: asaasEnv,
          error_code: 'INVALID_CREDENTIALS',
          message:
            'A chave ASAAS_API_KEY informada foi rejeitada pelo Asaas (HTTP ' +
            testRes.statusCode +
            '). Verifique se a chave não foi revogada ou se pertence ao ambiente correto (' +
            asaasEnv +
            ').',
        })
      }

      if (testRes.statusCode >= 200 && testRes.statusCode < 300) {
        const totalItems = testRes.json?.totalCount ?? 0

        // 2. Tentar uma simulação rápida de criação e cancelamento de cobrança teste de R$ 1,00
        let chargeTestStatus = 'skipped'
        let testPaymentId = null
        let deletedCleanly = false

        try {
          // Buscar cliente existente para não poluir
          const custRes = $http.send({
            url: asaasBaseUrl + '/customers?limit=1',
            method: 'GET',
            headers: headers,
            timeout: 10,
          })

          if (custRes.statusCode >= 200 && custRes.json?.data?.length > 0) {
            const customerId = custRes.json.data[0].id
            const dueDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
              .toISOString()
              .slice(0, 10)

            const createRes = $http.send({
              url: asaasBaseUrl + '/payments',
              method: 'POST',
              headers: headers,
              body: JSON.stringify({
                customer: customerId,
                billingType: 'PIX',
                value: 1.0,
                dueDate: dueDate,
                description: '[VALIDAÇÃO CONEXÃO] Teste de checkout MudarCurso',
                postalService: false,
              }),
              timeout: 15,
            })

            if (createRes.statusCode >= 200 && createRes.statusCode < 300) {
              testPaymentId = createRes.json?.id || null
              chargeTestStatus = 'created'

              // Limpar/Excluir imediatamente a cobrança de teste
              if (testPaymentId) {
                const delRes = $http.send({
                  url: asaasBaseUrl + '/payments/' + testPaymentId,
                  method: 'DELETE',
                  headers: headers,
                  timeout: 10,
                })
                deletedCleanly = delRes.statusCode >= 200 && delRes.statusCode < 300
                chargeTestStatus = deletedCleanly ? 'created_and_deleted' : 'created_delete_pending'
              }
            }
          }
        } catch (subErr) {
          chargeTestStatus = 'read_only_validated'
        }

        return e.json(200, {
          success: true,
          configured: true,
          valid: true,
          key_origin: keyOrigin,
          environment: asaasEnv,
          status_code: testRes.statusCode,
          latency_ms: latencyMs,
          total_remote_payments: totalItems,
          charge_test: {
            status: chargeTestStatus,
            deleted_cleanly: deletedCleanly,
          },
          message:
            'Chave do Asaas válida e ativa! Conexão estabelecida com sucesso com o ambiente de ' +
            (asaasEnv === 'sandbox' ? 'Sandbox' : 'Produção') +
            ' em ' +
            latencyMs +
            'ms.',
        })
      }

      return e.json(200, {
        success: false,
        configured: true,
        valid: false,
        status_code: testRes.statusCode,
        latency_ms: latencyMs,
        environment: asaasEnv,
        error_code: 'GATEWAY_ERROR',
        message:
          'Asaas retornou código HTTP ' +
          testRes.statusCode +
          ': ' +
          (testRes.json?.errors?.[0]?.description || 'Erro ao consultar API do Asaas'),
      })
    } catch (netErr) {
      return e.json(200, {
        success: false,
        configured: true,
        valid: false,
        error_code: 'NETWORK_ERROR',
        message:
          'Erro de comunicação de rede ao tentar conectar com a API do Asaas: ' +
          (netErr?.message || 'timeout'),
      })
    }
  },
  $apis.requireAuth(),
)
