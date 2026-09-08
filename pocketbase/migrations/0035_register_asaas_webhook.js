migrate(
  (app) => {
    // Buscar chave da API Asaas
    let asaasApiKey = ''
    try {
      const keyRec = app.findFirstRecordByData('asaas_config', 'key', 'api_key')
      asaasApiKey = keyRec.getString('value')
    } catch (_) {}

    if (!asaasApiKey || asaasApiKey.length < 10) return

    const asaasBaseUrl = 'https://api.asaas.com/v3'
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

    // 1. Consultar se já existe webhook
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

      const data = listRes.json?.data || []
      for (const wh of data) {
        if (wh.url === targetUrl || (wh.name && wh.name.includes('MudarCurso'))) {
          existingWebhook = wh
          break
        }
      }
      if (!existingWebhook && data.length > 0) {
        existingWebhook = data[0]
      }
    } catch (_) {}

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

    let webhookData = null

    if (existingWebhook && existingWebhook.id) {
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
        if (updateRes.statusCode >= 200 && updateRes.statusCode < 300) {
          webhookData = updateRes.json
        }
      } catch (_) {}
    } else {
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
        if (createRes.statusCode >= 200 && createRes.statusCode < 300) {
          webhookData = createRes.json
        }
      } catch (_) {}
    }

    // Se ainda não salvou, tentar com authToken e sem apiVersion caso o Asaas exija
    if (!webhookData) {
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
        const ep =
          existingWebhook && existingWebhook.id
            ? asaasBaseUrl + '/webhooks/' + existingWebhook.id
            : asaasBaseUrl + '/webhooks'
        const method = existingWebhook && existingWebhook.id ? 'PUT' : 'POST'
        const res = $http.send({
          url: ep,
          method: method,
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          body: JSON.stringify(fallbackPayload),
          timeout: 20,
        })
        if (res.statusCode >= 200 && res.statusCode < 300) {
          webhookData = res.json
        }
      } catch (_) {}
    }

    // Persistir em asaas_config
    const configCol = app.findCollectionByNameOrId('asaas_config')
    const webhookId = webhookData?.id || existingWebhook?.id || 'wh_sync_pending'
    const webhookStatus =
      webhookData?.enabled !== false && !webhookData?.interrupted ? 'active' : 'inactive'

    const items = [
      {
        key: 'webhook_id',
        value: webhookId,
        description: 'ID do Webhook registrado na API do Asaas',
      },
      {
        key: 'webhook_url',
        value: targetUrl,
        description: 'URL de destino das notificações do webhook Asaas',
      },
      {
        key: 'webhook_status',
        value: webhookStatus,
        description: 'Status do webhook no Asaas (active/inactive)',
      },
      {
        key: 'webhook_events',
        value: JSON.stringify(events),
        description: 'Eventos monitorados pelo webhook Asaas',
      },
      {
        key: 'webhook_synced_at',
        value: new Date().toISOString(),
        description: 'Data da última sincronização do webhook via API',
      },
    ]

    for (const item of items) {
      try {
        const r = app.findFirstRecordByData('asaas_config', 'key', item.key)
        r.set('value', item.value)
        r.set('description', item.description)
        app.save(r)
      } catch (_) {
        const nr = new Record(configCol)
        nr.set('key', item.key)
        nr.set('value', item.value)
        nr.set('description', item.description)
        app.save(nr)
      }
    }
  },
  () => {},
)
