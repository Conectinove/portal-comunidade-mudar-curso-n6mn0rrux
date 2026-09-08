// Endpoint administrativo para registrar/sincronizar o webhook da MudarCurso diretamente na API v3 do Asaas
routerAdd(
  'POST',
  '/backend/v1/asaas/sync-webhook',
  (e) => {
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
      return e.badRequestError('Chave ASAAS_API_KEY não configurada no servidor.')
    }

    const targetUrl =
      'https://portal-comunidade-mudar-curso-93990.shrd00.internal.goskip.dev/backend/v1/asaas/webhook'
    const targetEmail = 'ronaldoconectinove@gmail.com'
    const webhookName = 'Portal Comunidade MudarCurso Webhook'
    const events = [
      'PAYMENT_RECEIVED',
      'PAYMENT_CONFIRMED',
      'PAYMENT_OVERDUE',
      'PAYMENT_REFUNDED',
      'PAYMENT_DELETED',
      'PAYMENT_RESTORED',
    ]

    let existingWebhook = null
    let listStatus = 0
    let listError = null

    // 1. Consultar se já existe webhook cadastrado na conta Asaas
    try {
      const listRes = $http.send({
        url: asaasBaseUrl + '/webhooks',
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          access_token: asaasApiKey,
        },
        timeout: 15,
      })
      listStatus = listRes.statusCode
      const data = listRes.json?.data || []
      for (const wh of data) {
        if (wh.url === targetUrl || (wh.name && wh.name.includes('MudarCurso'))) {
          existingWebhook = wh
          break
        }
      }
      if (!existingWebhook && data.length > 0) {
        // Se só existe 1 webhook na conta, podemos avaliar
        existingWebhook = data[0]
      }
    } catch (err) {
      listError = err?.message || 'timeout/rede'
    }

    let resultAction = ''
    let webhookRecordData = null
    let apiStatus = 0
    let apiResponse = null

    const payload = {
      name: webhookName,
      url: targetUrl,
      email: targetEmail,
      enabled: true,
      interrupted: false,
      sendType: 'SEQUENTIALLY',
      events: events,
      apiVersion: 3,
    }

    if (existingWebhook && existingWebhook.id) {
      // 2. Atualizar webhook existente via PUT /v3/webhooks/{id}
      try {
        const updateRes = $http.send({
          url: asaasBaseUrl + '/webhooks/' + existingWebhook.id,
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          body: JSON.stringify(payload),
          timeout: 20,
        })
        apiStatus = updateRes.statusCode
        apiResponse = updateRes.json
        resultAction = 'updated'
        webhookRecordData = updateRes.json || existingWebhook
      } catch (upErr) {
        return e.badRequestError('Erro ao atualizar webhook no Asaas: ' + upErr)
      }
    } else {
      // 3. Criar novo webhook via POST /v3/webhooks
      try {
        const createRes = $http.send({
          url: asaasBaseUrl + '/webhooks',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          body: JSON.stringify(payload),
          timeout: 20,
        })
        apiStatus = createRes.statusCode
        apiResponse = createRes.json
        resultAction = 'created'
        webhookRecordData = createRes.json
      } catch (crErr) {
        return e.badRequestError('Erro ao criar webhook no Asaas: ' + crErr)
      }
    }

    // 4. Se falhou e foi por authToken ou parâmetro, tentar sem apiVersion ou com authToken seguro
    if (apiStatus < 200 || apiStatus >= 300) {
      const fallbackPayload = {
        name: webhookName,
        url: targetUrl,
        email: targetEmail,
        enabled: true,
        interrupted: false,
        sendType: 'SEQUENTIALLY',
        authToken: 'mudarcurso_prod_webhook_token_secure_2026_skip',
        events: events,
      }

      try {
        const endpoint =
          existingWebhook && existingWebhook.id
            ? asaasBaseUrl + '/webhooks/' + existingWebhook.id
            : asaasBaseUrl + '/webhooks'
        const method = existingWebhook && existingWebhook.id ? 'PUT' : 'POST'

        const retryRes = $http.send({
          url: endpoint,
          method: method,
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          body: JSON.stringify(fallbackPayload),
          timeout: 20,
        })
        apiStatus = retryRes.statusCode
        apiResponse = retryRes.json
        webhookRecordData = retryRes.json
        resultAction = existingWebhook && existingWebhook.id ? 'updated_retry' : 'created_retry'
      } catch (retryErr) {
        console.warn('Falha retry webhook:', retryErr)
      }
    }

    // 5. Persistir informações na coleção asaas_config para exibição no painel
    const webhookId = webhookRecordData?.id || existingWebhook?.id || ''
    const webhookUrl = webhookRecordData?.url || targetUrl
    const webhookStatus =
      webhookRecordData?.enabled !== false && !webhookRecordData?.interrupted
        ? 'active'
        : 'inactive'
    const webhookEvents = webhookRecordData?.events || events

    const configItems = [
      {
        key: 'webhook_id',
        value: webhookId,
        description: 'ID do Webhook registrado na API do Asaas',
      },
      {
        key: 'webhook_url',
        value: webhookUrl,
        description: 'URL de destino das notificações do webhook Asaas',
      },
      {
        key: 'webhook_status',
        value: webhookStatus,
        description: 'Status do webhook no Asaas (active/inactive)',
      },
      {
        key: 'webhook_events',
        value: JSON.stringify(webhookEvents),
        description: 'Lista de eventos monitorados pelo webhook Asaas',
      },
      {
        key: 'webhook_synced_at',
        value: new Date().toISOString(),
        description: 'Data da última sincronização do webhook via API',
      },
    ]

    try {
      const configCol = $app.findCollectionByNameOrId('asaas_config')
      for (const item of configItems) {
        try {
          const rec = $app.findFirstRecordByData('asaas_config', 'key', item.key)
          rec.set('value', item.value)
          rec.set('description', item.description)
          $app.save(rec)
        } catch (_) {
          const newRec = new Record(configCol)
          newRec.set('key', item.key)
          newRec.set('value', item.value)
          newRec.set('description', item.description)
          $app.save(newRec)
        }
      }
    } catch (saveErr) {
      console.warn('Erro ao salvar asaas_config do webhook:', saveErr)
    }

    return e.json(200, {
      success: apiStatus >= 200 && apiStatus < 300,
      action: resultAction,
      api_status: apiStatus,
      webhook_id: webhookId,
      webhook_url: webhookUrl,
      webhook_status: webhookStatus,
      events: webhookEvents,
      api_response: apiResponse,
      list_status: listStatus,
      list_error: listError,
    })
  },
  $apis.requireAuth(),
)
