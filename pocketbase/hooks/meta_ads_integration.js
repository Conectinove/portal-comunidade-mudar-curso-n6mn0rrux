/// <reference path="../pb_data/types.d.ts" />

/**
 * Endpoints e Rotas Server-Side para Facebook Ads (Meta Pixel e Conversions API - CAPI).
 * Garante segurança total:
 * - O access_token NUNCA é retornado ao cliente.
 * - Teste de integração executa chamada server-side na Graph API (v18.0).
 * - Disparo de eventos server-side (POST /v18.0/{pixel_id}/events) com hash SHA-256 de e-mail e dados anonimizados.
 *
 * REGRA DO POCKETBASE: Cada callback possui escopo isolado na pool JSVM.
 * Nenhuma declaração top-level deve ser referenciada dentro de callbacks.
 */

// 1. GET /backend/v1/meta-ads/status - Status público mascarado (sem token)
routerAdd('GET', '/backend/v1/meta-ads/status', (e) => {
  let pixelId = ($os.getenv('META_PIXEL_ID') || $os.getenv('FACEBOOK_PIXEL_ID') || '').trim()
  let accessToken = (
    $os.getenv('META_ACCESS_TOKEN') ||
    $os.getenv('FACEBOOK_ACCESS_TOKEN') ||
    $os.getenv('META_CAPI_TOKEN') ||
    ''
  ).trim()
  let testEventCode = ($os.getenv('META_TEST_EVENT_CODE') || '').trim()
  let isActive = true

  try {
    const rec = $app.findFirstRecordByData('integrations_settings', 'provider', 'meta_ads')
    if (rec) {
      if (!pixelId && rec.getString('identifier')) pixelId = rec.getString('identifier').trim()
      if (!accessToken && rec.getString('token')) accessToken = rec.getString('token').trim()
      if (rec.getBool('is_active') === false) isActive = false
      const extra = JSON.parse(rec.getString('extra_config') || '{}') || {}
      if (extra && extra.test_event_code && !testEventCode) {
        testEventCode = String(extra.test_event_code).trim()
      }
      if (extra && extra.pixel_id && !pixelId) {
        pixelId = String(extra.pixel_id).trim()
      }
    }
  } catch (_) {}

  const isConfigured = Boolean(pixelId && accessToken)

  let maskedPixel = ''
  if (pixelId) {
    if (pixelId.length > 5) {
      maskedPixel = `${pixelId.slice(0, 3)}•••••${pixelId.slice(-2)}`
    } else {
      maskedPixel = '•••••'
    }
  }

  return e.json(200, {
    configured: isConfigured,
    enabled: Boolean(isActive && isConfigured),
    pixel_id_masked: maskedPixel,
    has_access_token: Boolean(accessToken),
    has_test_code: Boolean(testEventCode),
    test_event_code: testEventCode || '',
  })
})

// 2. POST /backend/v1/meta-ads/settings - Salvar configurações (Apenas Admin Master)
routerAdd(
  'POST',
  '/backend/v1/meta-ads/settings',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) return e.unauthorizedError('Autenticação necessária')
    const role = authRecord.getString('role')
    if (role !== 'admin' && role !== 'admin_master') {
      return e.forbiddenError('Apenas administradores podem configurar o Facebook Ads.')
    }

    const body = e.requestInfo().body || {}
    const pixelId = String(body.pixel_id || '')
      .trim()
      .replace(/\D/g, '')
    const accessToken = String(body.access_token || '').trim()
    const testEventCode = String(body.test_event_code || '').trim()
    const isActive = body.is_active !== false

    try {
      const col = $app.findCollectionByNameOrId('integrations_settings')
      let rec = null
      try {
        rec = $app.findFirstRecordByData('integrations_settings', 'provider', 'meta_ads')
      } catch (_) {}

      const extraConfig = {
        test_event_code: testEventCode,
        pixel_id: pixelId,
        updated_at: new Date().toISOString(),
      }

      if (rec) {
        rec.set('identifier', pixelId)
        if (accessToken) {
          rec.set('token', accessToken)
        }
        rec.set('is_active', isActive)
        rec.set('extra_config', JSON.stringify(extraConfig))
        $app.save(rec)
      } else {
        const newRec = new Record(col)
        newRec.set('provider', 'meta_ads')
        newRec.set('name', 'Facebook Ads / Meta Pixel & CAPI')
        newRec.set('identifier', pixelId)
        newRec.set('token', accessToken)
        newRec.set('is_active', isActive)
        newRec.set('extra_config', JSON.stringify(extraConfig))
        $app.save(newRec)
      }

      return e.json(200, {
        success: true,
        message: 'Configurações do Facebook Ads salvas com sucesso.',
      })
    } catch (err) {
      return e.json(500, { error: 'Falha ao salvar configurações: ' + String(err) })
    }
  },
  $apis.requireAuth(),
)

// 3. POST /backend/v1/meta-ads/test - Testar integração via Graph API server-side
routerAdd(
  'POST',
  '/backend/v1/meta-ads/test',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) return e.unauthorizedError('Autenticação necessária')
    const role = authRecord.getString('role')
    if (role !== 'admin' && role !== 'admin_master') {
      return e.forbiddenError('Apenas administradores.')
    }

    let pixelId = ($os.getenv('META_PIXEL_ID') || $os.getenv('FACEBOOK_PIXEL_ID') || '').trim()
    let accessToken = (
      $os.getenv('META_ACCESS_TOKEN') ||
      $os.getenv('FACEBOOK_ACCESS_TOKEN') ||
      $os.getenv('META_CAPI_TOKEN') ||
      ''
    ).trim()

    try {
      const rec = $app.findFirstRecordByData('integrations_settings', 'provider', 'meta_ads')
      if (rec) {
        if (!pixelId && rec.getString('identifier')) pixelId = rec.getString('identifier').trim()
        if (!accessToken && rec.getString('token')) accessToken = rec.getString('token').trim()
        const extra = JSON.parse(rec.getString('extra_config') || '{}') || {}
        if (extra && extra.pixel_id && !pixelId) {
          pixelId = String(extra.pixel_id).trim()
        }
      }
    } catch (_) {}

    if (!pixelId || !accessToken) {
      return e.json(200, {
        success: false,
        connected: false,
        message: 'Pixel ID e Access Token são obrigatórios. Salve ambos antes de testar.',
      })
    }

    const start = Date.now()
    const graphUrl = `https://graph.facebook.com/v18.0/${encodeURIComponent(pixelId)}?fields=name,creation_time&access_token=${encodeURIComponent(accessToken)}`

    try {
      const res = $http.send({
        url: graphUrl,
        method: 'GET',
        headers: { Accept: 'application/json' },
        timeout: 15,
      })
      const responseTimeMs = Date.now() - start
      let data = {}
      try {
        data = res.json || {}
      } catch (_) {
        data = { raw: res.body }
      }

      if (res.statusCode >= 200 && res.statusCode < 300) {
        return e.json(200, {
          success: true,
          connected: true,
          pixel_id: pixelId,
          pixel_name: data.name || 'Pixel Meta Verificado',
          creation_time: data.creation_time || null,
          response_time_ms: responseTimeMs,
          message: `Conexão bem-sucedida com a Meta Graph API! Pixel "${data.name || pixelId}" validado em ${responseTimeMs}ms.`,
        })
      }

      // Erro amigável
      const metaErr = data.error || {}
      let friendlyError = ''
      if (metaErr.code === 190) {
        friendlyError =
          'Access Token inválido ou expirado. Gere um novo token no Gerenciador de Eventos da Meta.'
      } else if (metaErr.code === 100) {
        friendlyError = 'Pixel ID não encontrado ou não pertence a esta conta/Business Manager.'
      } else if (metaErr.code === 200 || metaErr.code === 10) {
        friendlyError =
          'Sem permissão para acessar este Pixel. Verifique as permissões de Conversions API no Token.'
      } else {
        friendlyError = metaErr.message || `Erro HTTP ${res.statusCode} na Graph API.`
      }

      return e.json(200, {
        success: false,
        connected: false,
        status_code: res.statusCode,
        response_time_ms: responseTimeMs,
        error_code: metaErr.code,
        message: friendlyError,
        raw_error: metaErr.message || JSON.stringify(data),
      })
    } catch (httpErr) {
      return e.json(200, {
        success: false,
        connected: false,
        status_code: 500,
        response_time_ms: Date.now() - start,
        message: 'Falha de conexão com a Meta Graph API: ' + String(httpErr),
      })
    }
  },
  $apis.requireAuth(),
)

// 4. POST /backend/v1/meta-ads/track - Disparo de eventos via Conversions API (CAPI)
routerAdd('POST', '/backend/v1/meta-ads/track', (e) => {
  let pixelId = ($os.getenv('META_PIXEL_ID') || $os.getenv('FACEBOOK_PIXEL_ID') || '').trim()
  let accessToken = (
    $os.getenv('META_ACCESS_TOKEN') ||
    $os.getenv('FACEBOOK_ACCESS_TOKEN') ||
    $os.getenv('META_CAPI_TOKEN') ||
    ''
  ).trim()
  let testEventCode = ($os.getenv('META_TEST_EVENT_CODE') || '').trim()
  let isActive = true

  try {
    const rec = $app.findFirstRecordByData('integrations_settings', 'provider', 'meta_ads')
    if (rec) {
      if (!pixelId && rec.getString('identifier')) pixelId = rec.getString('identifier').trim()
      if (!accessToken && rec.getString('token')) accessToken = rec.getString('token').trim()
      if (rec.getBool('is_active') === false) isActive = false
      const extra = JSON.parse(rec.getString('extra_config') || '{}') || {}
      if (extra && extra.test_event_code && !testEventCode) {
        testEventCode = String(extra.test_event_code).trim()
      }
      if (extra && extra.pixel_id && !pixelId) {
        pixelId = String(extra.pixel_id).trim()
      }
    }
  } catch (_) {}

  if (!isActive || !pixelId || !accessToken) {
    return e.json(200, {
      tracked: false,
      reason: 'meta_ads_not_configured_or_inactive',
    })
  }

  let body = {}
  try {
    body = e.requestInfo().body || {}
  } catch (_) {}

  const eventName = String(body.event_name || '').trim()
  if (!eventName) {
    return e.badRequestError('event_name é obrigatório.')
  }

  // Hash SHA-256 obrigatório dos dados do usuário (PII)
  const userEmail = String(body.email || body.user_email || '')
    .trim()
    .toLowerCase()
  const userPhone = String(body.phone || body.whatsapp || '').replace(/\D/g, '')

  let emHash = ''
  let phHash = ''
  if (userEmail) {
    try {
      emHash = $security.sha256(userEmail)
    } catch (_) {}
  }
  if (userPhone) {
    try {
      phHash = $security.sha256(userPhone)
    } catch (_) {}
  }

  const eventTime = Math.floor(Date.now() / 1000)
  const eventId = String(
    body.event_id || `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  )

  const eventData = {
    event_name: eventName,
    event_time: eventTime,
    event_id: eventId,
    action_source: 'website',
    event_source_url: String(body.event_source_url || 'https://mudarcurso.com.br'),
    user_data: {
      client_user_agent: e.requestInfo().headers['user-agent'] || undefined,
      client_ip_address: e.realIP() || undefined,
    },
    custom_data: {},
  }

  if (emHash) eventData.user_data.em = [emHash]
  if (phHash) eventData.user_data.ph = [phHash]

  // Parâmetros customizados
  if (body.value !== undefined) {
    eventData.custom_data.value = Number(body.value) || 0
    eventData.custom_data.currency = String(body.currency || 'BRL').toUpperCase()
  }
  if (body.content_name) eventData.custom_data.content_name = String(body.content_name)
  if (body.content_category) eventData.custom_data.content_category = String(body.content_category)
  if (body.order_id) eventData.custom_data.order_id = String(body.order_id)

  const payload = {
    data: [eventData],
  }

  // test_event_code opcional para ver em tempo real no Events Manager
  const testCode = testEventCode || body.test_event_code
  if (testCode) {
    payload.test_event_code = testCode
  }

  const endpoint = `https://graph.facebook.com/v18.0/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(accessToken)}`

  try {
    const res = $http.send({
      url: endpoint,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      timeout: 10,
    })

    const isOk = res.statusCode >= 200 && res.statusCode < 300
    let resData = {}
    try {
      resData = res.json || {}
    } catch (_) {}

    return e.json(200, {
      tracked: isOk,
      status_code: res.statusCode,
      event_name: eventName,
      event_id: eventId,
      events_received: resData.events_received || 0,
      fbtrace_id: resData.fbtrace_id || null,
    })
  } catch (trackErr) {
    console.warn('[Meta CAPI] Falha ao disparar evento:', trackErr)
    return e.json(200, {
      tracked: false,
      error: String(trackErr),
    })
  }
})
