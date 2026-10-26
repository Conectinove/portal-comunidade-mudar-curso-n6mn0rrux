/**
 * Hook de Integração e Sincronização com CRM Externo
 * Rota: POST /backend/v1/crm/dispatch
 *
 * Envia eventos de leads, leads qualificados/muito quentes, vendas e matrículas
 * para os endpoints configurados na coleção `crm_integrations`.
 *
 * Suporta qualquer CRM que receba Webhook (RD Station, HubSpot, Pipedrive, ActiveCampaign, etc.).
 *
 * Lembrar: em JSVM PocketBase use c.requestInfo() e cada callback deve ser auto-contido.
 */

routerAdd('POST', '/backend/v1/crm/dispatch', (c) => {
  const reqInfo = c.requestInfo()
  const body = (reqInfo && reqInfo.body) || {}

  // Pode ser disparado por admin autenticado ou via chamada interna/chave
  const eventType = String(body.event_type || 'lead_novo').trim()
  const leadData = body.payload || body.lead || {}

  if (!leadData || typeof leadData !== 'object') {
    return c.badRequestError('Payload do lead/evento é obrigatório.')
  }

  let integrations = []
  try {
    // Se for um teste direto com integration_id
    if (body.integration_id) {
      const single = $app.findRecordById('crm_integrations', String(body.integration_id))
      if (single) integrations = [single]
    } else {
      integrations = $app.findRecordsByFilter(
        'crm_integrations',
        'active = true',
        '-created',
        20,
        0,
      )
    }
  } catch (findErr) {
    console.warn('[CRM Sync] Erro ao buscar integrações:', findErr)
    return c.json(500, { error: 'Falha ao buscar configurações do CRM: ' + String(findErr) })
  }

  if (integrations.length === 0) {
    return c.json(200, {
      dispatched: 0,
      message: 'Nenhuma integração de CRM ativa configurada para receber este evento.',
    })
  }

  const results = []

  for (let i = 0; i < integrations.length; i++) {
    const intRec = integrations[i]
    const endpoint = intRec.getString('endpoint_url')
    if (!endpoint || !endpoint.startsWith('http')) {
      continue
    }

    // Checa se o evento está habilitado
    let eventsEnabled = []
    try {
      const raw = intRec.get('events_enabled')
      if (Array.isArray(raw)) {
        eventsEnabled = raw
      } else if (typeof raw === 'string' && raw) {
        eventsEnabled = JSON.parse(raw)
      }
    } catch (_) {}

    // Se não for teste forçado, valida evento na lista
    if (!body.is_test && eventsEnabled.length > 0 && !eventsEnabled.includes(eventType)) {
      continue
    }

    // Preparar telefone (mascarado ou completo conforme config)
    const maskPhone = intRec.getBool('mask_phone')
    let phoneOut = String(leadData.whatsapp || leadData.telefone || leadData.phone || '')
    if (maskPhone && phoneOut.length >= 8) {
      const digits = phoneOut.replace(/\D/g, '')
      if (digits.length >= 10) {
        const ddd = digits.slice(0, 2)
        const last2 = digits.slice(-2)
        phoneOut = '(' + ddd + ') 9****-**' + last2
      } else {
        phoneOut = '****-**' + digits.slice(-2)
      }
    }

    const payloadToSend = {
      event: eventType,
      source_app: 'Portal Comunidade MudarCurso',
      timestamp: new Date().toISOString(),
      is_test: Boolean(body.is_test),
      lead: {
        id: leadData.id || '',
        nome: leadData.nome || leadData.name || '',
        email: leadData.email || '',
        whatsapp: phoneOut,
        score: typeof leadData.score === 'number' ? leadData.score : undefined,
        score_tier: leadData.score_tier || undefined,
        curso_interesse:
          leadData.curso_interesse || leadData.material_interesse || leadData.course || '',
        origem: leadData.origem || leadData.source || '',
        utm_source: leadData.utm_source || '',
        utm_medium: leadData.utm_medium || '',
        utm_campaign: leadData.utm_campaign || '',
        valor: leadData.valor || leadData.amount || undefined,
      },
    }

    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': 'MudarCurso-CRM-Sync/1.0',
    }

    // Header de autorização se configurado
    const authHeader = intRec.getString('auth_header_name')
    const authPrefix = intRec.getString('auth_header_prefix')
    // Pode buscar segredo de ambiente CRM_API_KEY ou usar chave enviada em body.api_key se teste
    let apiSecret = ''
    try {
      apiSecret = $os.getenv('CRM_API_KEY') || ''
    } catch (_) {}
    if (body.api_key && body.is_test) {
      apiSecret = String(body.api_key)
    }

    if (authHeader && apiSecret) {
      headers[authHeader] = authPrefix ? authPrefix + ' ' + apiSecret : apiSecret
    }

    let success = false
    let statusCode = 0
    let responseBody = ''
    let errorMsg = ''

    try {
      const res = $http.send({
        url: endpoint,
        method: 'POST',
        headers: headers,
        body: JSON.stringify(payloadToSend),
        timeout: 15,
      })
      statusCode = res.statusCode
      success = statusCode >= 200 && statusCode < 300
      responseBody = String(res.body || '').slice(0, 500)
      if (!success) {
        errorMsg = 'HTTP ' + statusCode + ': ' + responseBody
      }
    } catch (httpErr) {
      statusCode = 500
      success = false
      errorMsg = String(httpErr)
    }

    // Atualiza contadores e log na coleção
    try {
      intRec.set('last_sync_at', new Date().toISOString())
      intRec.set('last_sync_status', success ? 'success' : 'error')
      intRec.set(
        'last_sync_message',
        success
          ? 'Envio realizado com sucesso (HTTP ' + statusCode + ')'
          : 'Erro no envio: ' + errorMsg.slice(0, 200),
      )
      if (success) {
        intRec.set('success_count', (intRec.getInt('success_count') || 0) + 1)
      } else {
        intRec.set('error_count', (intRec.getInt('error_count') || 0) + 1)
      }
      intRec.set('last_payload_sample', JSON.stringify(payloadToSend))
      $app.save(intRec)
    } catch (saveErr) {
      console.warn('[CRM Sync] Erro ao atualizar status na coleção:', saveErr)
    }

    results.push({
      integration_id: intRec.id,
      integration_name: intRec.getString('name'),
      endpoint: endpoint,
      status_code: statusCode,
      success: success,
      error: errorMsg || null,
    })
  }

  return c.json(200, {
    success: true,
    dispatched: results.length,
    results: results,
  })
})
