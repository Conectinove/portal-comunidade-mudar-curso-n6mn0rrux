/**
 * Hook de Integração e Sincronização com CRM Externo
 * Rotas:
 *   - POST /backend/v1/crm/dispatch  (disparo de eventos com suporte a método, headers, mapeamento, formatações e gravação em crm_logs)
 *   - POST /backend/v1/crm/ping      (teste real de conectividade com medição de tempo e erro amigável)
 *   - POST /backend/v1/crm/resend    (reenvio de um payload a partir do crm_logs)
 *
 * Suporta RD Station, HubSpot, Pipedrive, ActiveCampaign, Webhooks genéricos.
 * Nota: todas as funções utilitárias residem inline em cada callback para conformidade com a JSVM do PocketBase.
 */

// -------------------------------------------------------------
// 1. ROTA DE DISPARO (POST /backend/v1/crm/dispatch)
// -------------------------------------------------------------
routerAdd('POST', '/backend/v1/crm/dispatch', (c) => {
  const reqInfo = c.requestInfo()
  const body = (reqInfo && reqInfo.body) || {}

  const eventType = String(body.event_type || 'lead_novo').trim()
  const rawData = body.payload || body.lead || {}

  if (!rawData || typeof rawData !== 'object') {
    return c.badRequestError('Payload do lead/evento é obrigatório.')
  }

  // Inline helper: mascarar telefone
  const maskPhoneFn = (phone) => {
    const str = String(phone || '').trim()
    if (!str) return ''
    const digits = str.replace(/\D/g, '')
    if (digits.length >= 10) {
      const ddd = digits.slice(0, 2)
      const last2 = digits.slice(-2)
      return '(' + ddd + ') 9****-**' + last2
    }
    if (digits.length >= 4) {
      return '****-**' + digits.slice(-2)
    }
    return str
  }

  // Inline helper: codificar form urlencoded
  const encodeFormFn = (data, prefix) => {
    const pairs = []
    for (const key in data) {
      if (!Object.prototype.hasOwnProperty.call(data, key)) continue
      const val = data[key]
      const fullKey = prefix ? prefix + '[' + key + ']' : key
      if (val !== null && typeof val === 'object') {
        pairs.push(encodeFormFn(val, fullKey))
      } else if (val !== undefined) {
        pairs.push(encodeURIComponent(fullKey) + '=' + encodeURIComponent(String(val)))
      }
    }
    return pairs.filter(Boolean).join('&')
  }

  let integrations = []
  try {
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

    // Telefone
    const maskPhone = intRec.getBool('mask_phone')
    const rawPhone = String(rawData.whatsapp || rawData.telefone || rawData.phone || '')
    const phoneOut = maskPhone ? maskPhoneFn(rawPhone) : rawPhone

    // Dados base unificados
    const eventDate = rawData.data || rawData.date || rawData.created_at || new Date().toISOString()
    const baseFields = {
      id: rawData.id || '',
      nome: rawData.nome || rawData.name || '',
      email: rawData.email || '',
      whatsapp: phoneOut,
      evento: rawData.evento || eventType,
      valor:
        rawData.valor !== undefined
          ? rawData.valor
          : rawData.amount !== undefined
            ? rawData.amount
            : undefined,
      data: eventDate,
      score: typeof rawData.score === 'number' ? rawData.score : undefined,
      score_tier: rawData.score_tier || undefined,
      curso_interesse:
        rawData.curso_interesse ||
        rawData.material_interesse ||
        rawData.curso ||
        rawData.course ||
        '',
      origem: rawData.origem || rawData.source || '',
      utm_source: rawData.utm_source || '',
      utm_medium: rawData.utm_medium || '',
      utm_campaign: rawData.utm_campaign || '',
      // Novos campos de contexto para outros eventos
      quiz_resultado: rawData.quiz_resultado || undefined,
      avaliacao_nota: rawData.avaliacao_nota || rawData.rating || undefined,
      post_titulo: rawData.post_titulo || undefined,
      matricula_id: rawData.matricula_id || undefined,
      certificate_code: rawData.certificate_code || rawData.code || undefined,
      // Dimensão de segmentação de público
      segmento_id: rawData.segmento_id || rawData.segment_id || undefined,
      segmento_nome: rawData.segmento_nome || rawData.segment_name || undefined,
      segmento_tipo: rawData.segmento_tipo || rawData.segment_type || undefined,
    }

    // Aplicar mapeamento de campos se configurado
    let fieldMapping = {}
    try {
      const rawMap = intRec.get('field_mapping')
      if (rawMap && typeof rawMap === 'object') {
        fieldMapping = rawMap
      } else if (typeof rawMap === 'string' && rawMap) {
        fieldMapping = JSON.parse(rawMap)
      }
    } catch (_) {}

    const mappedData = {}
    for (const k in baseFields) {
      if (baseFields[k] !== undefined) {
        const destKey = fieldMapping[k] || k
        mappedData[destKey] = baseFields[k]
      }
    }

    // Formatar payload conforme payload_format
    const payloadFormat = intRec.getString('payload_format') || 'flat_json' // flat_json | nested_crm | form_urlencoded
    let finalBody = ''
    let contentType = 'application/json'

    if (payloadFormat === 'flat_json') {
      const flatPayload = {
        event: eventType,
        source_app: 'Portal Comunidade MudarCurso',
        timestamp: new Date().toISOString(),
        is_test: Boolean(body.is_test),
        ...mappedData,
      }
      finalBody = JSON.stringify(flatPayload)
      contentType = 'application/json'
    } else if (payloadFormat === 'form_urlencoded') {
      const formPayload = {
        event: eventType,
        source_app: 'Portal Comunidade MudarCurso',
        timestamp: new Date().toISOString(),
        is_test: Boolean(body.is_test) ? '1' : '0',
        ...mappedData,
      }
      finalBody = encodeFormFn(formPayload)
      contentType = 'application/x-www-form-urlencoded'
    } else {
      const nestedPayload = {
        event_type: eventType,
        event_family: 'lead_or_student',
        timestamp: new Date().toISOString(),
        source: 'Portal Comunidade MudarCurso',
        is_test: Boolean(body.is_test),
        lead: mappedData,
      }
      finalBody = JSON.stringify(nestedPayload)
      contentType = 'application/json'
    }

    // Configurar método HTTP (POST ou PUT)
    const httpMethod = intRec.getString('http_method') || 'POST'

    // Montar headers
    const headers = {
      'Content-Type': contentType,
      Accept: 'application/json',
      'User-Agent': 'MudarCurso-CRM-Sync/2.0',
    }

    // Header de autorização padrão
    const authHeader = intRec.getString('auth_header_name')
    const authPrefix = intRec.getString('auth_header_prefix')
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

    // Headers personalizados adicionais [{ name: "...", value: "..." }]
    try {
      let customHeaders = intRec.get('custom_headers')
      if (typeof customHeaders === 'string' && customHeaders) {
        customHeaders = JSON.parse(customHeaders)
      }
      if (Array.isArray(customHeaders)) {
        for (let h = 0; h < customHeaders.length; h++) {
          const item = customHeaders[h]
          if (item && item.name && item.value) {
            headers[item.name] = item.value
          }
        }
      }
    } catch (_) {}

    let success = false
    let statusCode = 0
    let responseBody = ''
    let errorMsg = ''
    const startTime = Date.now()

    try {
      const res = $http.send({
        url: endpoint,
        method: httpMethod,
        headers: headers,
        body: finalBody,
        timeout: 15,
      })
      statusCode = res.statusCode
      success = statusCode >= 200 && statusCode < 300
      responseBody = String(res.body || '').slice(0, 1000)
      if (!success) {
        errorMsg = 'HTTP ' + statusCode + ': ' + responseBody.slice(0, 300)
      }
    } catch (httpErr) {
      statusCode = 500
      success = false
      errorMsg = String(httpErr)
    }
    const responseTimeMs = Date.now() - startTime

    // 1. Atualizar contadores na coleção crm_integrations
    try {
      intRec.set('last_sync_at', new Date().toISOString())
      intRec.set('last_sync_status', success ? 'success' : 'error')
      intRec.set(
        'last_sync_message',
        success
          ? 'Envio realizado com sucesso (HTTP ' + statusCode + ', ' + responseTimeMs + 'ms)'
          : 'Erro no envio: ' + errorMsg.slice(0, 200),
      )
      if (success) {
        intRec.set('success_count', (intRec.getInt('success_count') || 0) + 1)
      } else {
        intRec.set('error_count', (intRec.getInt('error_count') || 0) + 1)
      }
      intRec.set('last_payload_sample', finalBody.slice(0, 2000))
      $app.save(intRec)
    } catch (saveErr) {
      console.warn('[CRM Sync] Erro ao atualizar status na coleção:', saveErr)
    }

    // 2. Gravar registro detalhado na coleção crm_logs
    try {
      const logsCol = $app.findCollectionByNameOrId('crm_logs')
      if (logsCol) {
        const log = new Record(logsCol)
        log.set('integration_id', intRec.id)
        log.set('integration_name', intRec.getString('name'))
        log.set('event_type', eventType)
        log.set('endpoint_url', endpoint)
        log.set('http_method', httpMethod)
        log.set('status', success ? 'success' : 'error')
        log.set('status_code', statusCode)
        log.set('response_time_ms', responseTimeMs)
        log.set('payload_sent', finalBody.slice(0, 3000))
        log.set('response_body', responseBody)
        log.set('error_message', errorMsg)
        log.set('is_test', Boolean(body.is_test))
        log.set('is_resend', Boolean(body.is_resend))
        $app.save(log)
      }
    } catch (logErr) {
      console.warn('[CRM Sync] Erro ao salvar crm_logs:', logErr)
    }

    results.push({
      integration_id: intRec.id,
      integration_name: intRec.getString('name'),
      endpoint: endpoint,
      http_method: httpMethod,
      status_code: statusCode,
      response_time_ms: responseTimeMs,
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

// -------------------------------------------------------------
// 2. ROTA DE PING / TESTE DE CONECTIVIDADE (POST /backend/v1/crm/ping)
// -------------------------------------------------------------
routerAdd('POST', '/backend/v1/crm/ping', (c) => {
  const reqInfo = c.requestInfo()
  const body = (reqInfo && reqInfo.body) || {}

  const endpoint = String(body.endpoint_url || '').trim()
  if (!endpoint || !endpoint.startsWith('http')) {
    return c.badRequestError('URL do endpoint inválida. Use https://...')
  }

  const httpMethod = String(body.http_method || 'POST').toUpperCase()
  const authHeader = String(body.auth_header_name || '').trim()
  const authPrefix = String(body.auth_header_prefix || '').trim()
  const apiKey = String(body.api_key || '').trim()

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': 'MudarCurso-CRM-Ping/2.0',
  }

  if (authHeader && apiKey) {
    headers[authHeader] = authPrefix ? authPrefix + ' ' + apiKey : apiKey
  }

  // Headers personalizados adicionais
  if (Array.isArray(body.custom_headers)) {
    for (let i = 0; i < body.custom_headers.length; i++) {
      const h = body.custom_headers[i]
      if (h && h.name && h.value) {
        headers[h.name] = h.value
      }
    }
  }

  const pingPayload = JSON.stringify({
    ping: true,
    event: 'ping_test',
    source: 'Portal Comunidade MudarCurso',
    timestamp: new Date().toISOString(),
    message: 'Teste de conectividade MudarCurso CRM',
  })

  const startTime = Date.now()
  let statusCode = 0
  let success = false
  let responseBody = ''
  let errorFriendly = ''
  let responseTimeMs = 0

  try {
    const res = $http.send({
      url: endpoint,
      method: httpMethod === 'PUT' ? 'PUT' : 'POST',
      headers: headers,
      body: pingPayload,
      timeout: 10,
    })
    statusCode = res.statusCode
    responseTimeMs = Date.now() - startTime
    responseBody = String(res.body || '').slice(0, 500)
    success = statusCode >= 200 && statusCode < 300

    if (success) {
      errorFriendly = 'Conexão estabelecida com sucesso! O servidor do CRM respondeu prontamente.'
    } else if (statusCode === 401 || statusCode === 403) {
      errorFriendly =
        'Falha de autenticação (HTTP ' +
        statusCode +
        '). Verifique a chave de API ou cabeçalhos de autorização.'
    } else if (statusCode === 404) {
      errorFriendly =
        'Endpoint não encontrado (HTTP 404). Verifique se o caminho da URL do webhook está correto.'
    } else if (statusCode >= 500) {
      errorFriendly =
        'O servidor do CRM retornou erro interno (HTTP ' +
        statusCode +
        '). Verifique a estabilidade do serviço externo.'
    } else {
      errorFriendly =
        'CRM respondeu com status HTTP ' + statusCode + ': ' + responseBody.slice(0, 150)
    }
  } catch (err) {
    statusCode = 0
    responseTimeMs = Date.now() - startTime
    success = false
    const errStr = String(err)
    if (errStr.includes('timeout')) {
      errorFriendly =
        'Tempo limite esgotado (timeout de 10s). O webhook do CRM demorou a responder.'
    } else if (errStr.includes('no such host') || errStr.includes('connect:')) {
      errorFriendly = 'Não foi possível alcançar o servidor. Verifique o domínio da URL.'
    } else {
      errorFriendly = 'Erro de rede: ' + errStr
    }
  }

  return c.json(200, {
    success: success,
    status_code: statusCode,
    response_time_ms: responseTimeMs,
    friendly_message: errorFriendly,
    response_sample: responseBody,
  })
})

// -------------------------------------------------------------
// 3. ROTA DE REENVIO DE LOG (POST /backend/v1/crm/resend)
// -------------------------------------------------------------
routerAdd('POST', '/backend/v1/crm/resend', (c) => {
  const reqInfo = c.requestInfo()
  const body = (reqInfo && reqInfo.body) || {}
  const logId = String(body.log_id || '').trim()

  if (!logId) {
    return c.badRequestError('ID do log é obrigatório.')
  }

  let logRecord = null
  try {
    logRecord = $app.findRecordById('crm_logs', logId)
  } catch (_) {
    return c.notFoundError('Registro de log não encontrado.')
  }

  const endpoint = logRecord.getString('endpoint_url')
  const httpMethod = logRecord.getString('http_method') || 'POST'
  const eventType = logRecord.getString('event_type') || 'lead_novo'
  const rawPayload = logRecord.get('payload_sent')

  let payloadStr = ''
  if (typeof rawPayload === 'string') {
    payloadStr = rawPayload
  } else if (rawPayload) {
    payloadStr = JSON.stringify(rawPayload)
  } else {
    return c.badRequestError('Log não contém payload gravado para reenvio.')
  }

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'User-Agent': 'MudarCurso-CRM-Resend/2.0',
    'X-MudarCurso-Resend': 'true',
  }

  // Tentar buscar integração associada para recuperar credenciais
  try {
    const intId = logRecord.getString('integration_id')
    if (intId) {
      const intRec = $app.findRecordById('crm_integrations', intId)
      if (intRec) {
        const authHeader = intRec.getString('auth_header_name')
        const authPrefix = intRec.getString('auth_header_prefix')
        const apiSecret = $os.getenv('CRM_API_KEY') || ''
        if (authHeader && apiSecret) {
          headers[authHeader] = authPrefix ? authPrefix + ' ' + apiSecret : apiSecret
        }
      }
    }
  } catch (_) {}

  const startTime = Date.now()
  let statusCode = 0
  let success = false
  let responseBody = ''
  let errorMsg = ''

  try {
    const res = $http.send({
      url: endpoint,
      method: httpMethod === 'PUT' ? 'PUT' : 'POST',
      headers: headers,
      body: payloadStr,
      timeout: 15,
    })
    statusCode = res.statusCode
    success = statusCode >= 200 && statusCode < 300
    responseBody = String(res.body || '').slice(0, 1000)
    if (!success) {
      errorMsg = 'HTTP ' + statusCode + ': ' + responseBody.slice(0, 300)
    }
  } catch (err) {
    statusCode = 500
    success = false
    errorMsg = String(err)
  }
  const responseTimeMs = Date.now() - startTime

  // Criar novo registro de log para o reenvio
  try {
    const logsCol = $app.findCollectionByNameOrId('crm_logs')
    if (logsCol) {
      const newLog = new Record(logsCol)
      newLog.set('integration_id', logRecord.getString('integration_id'))
      newLog.set('integration_name', logRecord.getString('integration_name'))
      newLog.set('event_type', eventType)
      newLog.set('endpoint_url', endpoint)
      newLog.set('http_method', httpMethod)
      newLog.set('status', success ? 'success' : 'error')
      newLog.set('status_code', statusCode)
      newLog.set('response_time_ms', responseTimeMs)
      newLog.set('payload_sent', payloadStr)
      newLog.set('response_body', responseBody)
      newLog.set('error_message', errorMsg)
      newLog.set('is_test', false)
      newLog.set('is_resend', true)
      $app.save(newLog)
    }
  } catch (saveLogErr) {
    console.warn('[CRM Sync] Erro ao salvar log de reenvio:', saveLogErr)
  }

  return c.json(200, {
    success: success,
    status_code: statusCode,
    response_time_ms: responseTimeMs,
    error: errorMsg || null,
    message: success ? 'Evento reenviado com sucesso!' : 'Falha no reenvio do evento.',
  })
})
