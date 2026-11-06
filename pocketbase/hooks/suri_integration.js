// pocketbase/hooks/suri_integration.js
// Centraliza a integração do portal Comunidade MudarCurso com o gateway Suri AI (WhatsApp).
// Regra PocketBase JSVM: todas as funções utilitárias devem ser declaradas INLINE dentro de cada callback.

// 1. GET /backend/v1/suri/settings
routerAdd(
  'GET',
  '/backend/v1/suri/settings',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) return e.unauthorizedError('Autenticação necessária')
    const userRole = authRecord.getString('role')
    if (userRole !== 'admin' && userRole !== 'admin_master') {
      return e.forbiddenError('Apenas administradores podem visualizar configurações de integração')
    }

    let identifier = ($os.getenv('SURI_IDENTIFIER') || '').trim()
    let token = ($os.getenv('SURI_TOKEN') || $os.getenv('SURI_API_TOKEN') || '').trim()
    let endpoint = ($os.getenv('SURI_ENDPOINT') || '').trim()
    let phone = ($os.getenv('SURI_PHONE') || '').trim()
    let isActive = true
    let extraConfig = {}

    try {
      const record = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (record) {
        if (!identifier && record.getString('identifier')) {
          identifier = record.getString('identifier').trim()
        } else if (record.getString('identifier')) {
          identifier = record.getString('identifier').trim()
        }
        if (!token && record.getString('token')) {
          token = record.getString('token').trim()
        } else if (record.getString('token')) {
          token = record.getString('token').trim()
        }
        if (!endpoint && record.getString('endpoint')) {
          endpoint = record.getString('endpoint').trim()
        } else if (record.getString('endpoint')) {
          endpoint = record.getString('endpoint').trim()
        }
        if (!phone && record.getString('phone')) {
          phone = record.getString('phone').trim()
        } else if (record.getString('phone')) {
          phone = record.getString('phone').trim()
        }
        isActive = record.getBool('is_active')
        try {
          extraConfig = JSON.parse(record.getString('extra_config') || '{}') || {}
        } catch (_) {}
      }
    } catch (_) {}

    if (!identifier) identifier = 'cb11960664'
    if (!endpoint) endpoint = 'https://cb11960664.api.suri.ai/'
    if (!phone) phone = '556992680811'

    let maskedToken = ''
    if (token && token.trim().length > 0) {
      const t = token.trim()
      maskedToken = t.length <= 8 ? '****' : t.slice(0, 4) + '…' + t.slice(-4)
    }

    const pbBase =
      ($os.getenv('VITE_POCKETBASE_URL') || '').trim() ||
      'https://portal-comunidade-mudar-curso-93990.shrd00.internal.goskip.dev'
    const cleanPbBase = pbBase.replace(/\/+$/, '')
    const webhookUrl = cleanPbBase + '/backend/v1/suri/webhook'

    return e.json(200, {
      success: true,
      data: {
        provider: 'suri',
        identifier: identifier,
        endpoint: endpoint,
        phone: phone,
        has_token: Boolean(token && token.length > 5),
        masked_token: maskedToken,
        is_active: isActive,
        webhook_url: webhookUrl,
        extra_config: extraConfig,
      },
    })
  },
  $apis.requireAuth(),
)

// 2. POST /backend/v1/suri/settings
routerAdd(
  'POST',
  '/backend/v1/suri/settings',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) return e.unauthorizedError('Autenticação necessária')
    const userRole = authRecord.getString('role')
    if (userRole !== 'admin' && userRole !== 'admin_master') {
      return e.forbiddenError('Apenas administradores podem alterar configurações de integração')
    }

    const body = e.requestInfo().body || {}
    let record
    try {
      record = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
    } catch (_) {
      const col = $app.findCollectionByNameOrId('integrations_settings')
      record = new Record(col)
      record.set('provider', 'suri')
    }

    if (body.identifier !== undefined) {
      record.set('identifier', String(body.identifier || '').trim())
    }
    // Apenas sobrescreve o token se um novo valor for enviado (e não for a máscara)
    if (body.token !== undefined) {
      const newToken = String(body.token || '').trim()
      if (newToken && !newToken.includes('…') && !newToken.includes('****')) {
        record.set('token', newToken)
      } else if (newToken === '') {
        record.set('token', '')
      }
    }
    if (body.endpoint !== undefined) {
      record.set('endpoint', String(body.endpoint || '').trim())
    }
    if (body.phone !== undefined) {
      record.set('phone', String(body.phone || '').trim())
    }
    if (body.is_active !== undefined) {
      record.set('is_active', Boolean(body.is_active))
    }
    if (body.extra_config !== undefined && typeof body.extra_config === 'object') {
      record.set('extra_config', body.extra_config)
    }

    try {
      $app.save(record)
    } catch (saveErr) {
      console.warn('Erro ao salvar integrations_settings (suri):', saveErr)
      return e.json(500, {
        success: false,
        error: 'Falha ao salvar configurações no banco de dados: ' + String(saveErr),
      })
    }

    const savedToken = record.getString('token') || ''
    let maskedToken = ''
    if (savedToken && savedToken.trim().length > 0) {
      const t = savedToken.trim()
      maskedToken = t.length <= 8 ? '****' : t.slice(0, 4) + '…' + t.slice(-4)
    }

    return e.json(200, {
      success: true,
      message: 'Configurações da Suri salvas com sucesso!',
      data: {
        identifier: record.getString('identifier'),
        endpoint: record.getString('endpoint'),
        phone: record.getString('phone'),
        has_token: Boolean(savedToken && savedToken.length > 5),
        masked_token: maskedToken,
        is_active: record.getBool('is_active'),
      },
    })
  },
  $apis.requireAuth(),
)

// 3. POST /backend/v1/suri/test - Valida a conexão com a API da Suri (ex: GET /api/departments ou /api/attendants)
routerAdd(
  'POST',
  '/backend/v1/suri/test',
  (e) => {
    const authRecord = e.auth
    const body = e.requestInfo().body || {}
    // Permite chamada interna ou com autenticação
    if (!authRecord && body.internal_key !== 'mudarcurso_internal_probe_2026') {
      return e.unauthorizedError('Autenticação necessária')
    }
    let identifier = ($os.getenv('SURI_IDENTIFIER') || '').trim()
    let token = ($os.getenv('SURI_TOKEN') || $os.getenv('SURI_API_TOKEN') || '').trim()
    let endpoint = ($os.getenv('SURI_ENDPOINT') || '').trim()

    try {
      const record = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (record) {
        if (!identifier && record.getString('identifier'))
          identifier = record.getString('identifier').trim()
        if (!token && record.getString('token')) token = record.getString('token').trim()
        if (!endpoint && record.getString('endpoint'))
          endpoint = record.getString('endpoint').trim()
      }
    } catch (_) {}

    if (!endpoint) endpoint = 'https://cb11960664.api.suri.ai/'

    // Permite testar com credenciais passadas na hora (antes de salvar) ou salvas
    let testToken = token
    if (body.token && !String(body.token).includes('…') && !String(body.token).includes('****')) {
      testToken = String(body.token).trim()
    }
    let testEndpoint = endpoint
    if (body.endpoint) {
      testEndpoint = String(body.endpoint).trim()
    }
    while (testEndpoint.endsWith('/')) {
      testEndpoint = testEndpoint.slice(0, -1)
    }

    if (!testToken) {
      return e.json(200, {
        success: false,
        status_code: 400,
        message: 'Token de autenticação não configurado. Insira o token da Suri para testar.',
      })
    }

    if (!testEndpoint) {
      return e.json(200, {
        success: false,
        status_code: 400,
        message: 'Endpoint da Suri não configurado.',
      })
    }

    // Normaliza Bearer token
    let cleanToken = testToken.trim()
    if (cleanToken.toLowerCase().startsWith('bearer ')) {
      cleanToken = cleanToken.slice(7).trim()
    }

    // Se o body tiver probe_action='probe_all', roda descoberta e salva em whatsapp_messages
    if (body.probe_action === 'probe_all') {
      const pChannelId = 'wp464492136747879'
      const pPhone = '556992680811'
      const pTestMsg =
        '👋 Olá! Teste de integração do Portal Comunidade MudarCurso via Suri AI realizado com sucesso! 🚀📚'
      const probeList = []

      function doTest(name, method, u, b, h) {
        try {
          const r = $http.send({
            url: u,
            method: method,
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              ...(h || {}),
            },
            body: b ? (typeof b === 'string' ? b : JSON.stringify(b)) : undefined,
            timeout: 15,
          })
          let d = null
          try {
            d = r.json
          } catch (_) {
            d = r.body
          }
          probeList.push({ name: name, status: r.statusCode, url: u, data: d })
          return { status: r.statusCode, data: d }
        } catch (err) {
          probeList.push({ name: name, status: 0, url: u, error: String(err) })
          return { status: 0, error: String(err) }
        }
      }

      const authH = { Authorization: 'Bearer ' + cleanToken }
      doTest('channels', 'GET', testEndpoint + '/api/channels', null, authH)
      doTest('contacts', 'GET', testEndpoint + '/api/contacts', null, authH)
      doTest('contacts_query', 'GET', testEndpoint + '/api/contacts?phone=' + pPhone, null, authH)
      const impRes = doTest(
        'import_contact',
        'POST',
        testEndpoint + '/api/contacts',
        {
          name: 'Aluno Comunidade',
          phone: pPhone,
          channelId: pChannelId,
          channelType: 1,
        },
        authH,
      )

      let cid = null
      if (impRes && impRes.data) {
        if (typeof impRes.data === 'string') cid = impRes.data
        else if (impRes.data.data && impRes.data.data.id) cid = impRes.data.data.id
        else if (impRes.data.id) cid = impRes.data.id
      }

      if (cid) {
        doTest(
          'msg_cid_message',
          'POST',
          testEndpoint + '/api/contacts/' + cid + '/message',
          { text: pTestMsg },
          authH,
        )
        doTest(
          'msg_cid_messages',
          'POST',
          testEndpoint + '/api/contacts/' + cid + '/messages',
          { text: pTestMsg },
          authH,
        )
        doTest(
          'msg_cid_body',
          'POST',
          testEndpoint + '/api/messages',
          { contactId: cid, text: pTestMsg },
          authH,
        )
      }

      // Variações flow/hook
      doTest(
        'flow_standard',
        'POST',
        testEndpoint + '/flow/hook?type=1000&channelId=' + pChannelId,
        {
          phone: pPhone,
          telefone: pPhone,
          message: pTestMsg,
        },
      )
      doTest(
        'flow_query_phone',
        'POST',
        testEndpoint + '/flow/hook?type=1000&channelId=' + pChannelId + '&phone=' + pPhone,
        {
          message: pTestMsg,
        },
      )
      doTest(
        'flow_data_customer',
        'POST',
        testEndpoint + '/flow/hook?type=1000&channelId=' + pChannelId,
        {
          data: { customer: { phone: pPhone, name: 'Aluno' } },
          message: pTestMsg,
        },
      )

      try {
        const msgCol = $app.findCollectionByNameOrId('whatsapp_messages')
        const rec = new Record(msgCol)
        rec.set('provider', 'suri')
        rec.set('direction', 'outbound')
        rec.set('sender', pPhone)
        rec.set('recipient', pPhone)
        rec.set('text', 'Probe de Endpoints via /backend/v1/suri/test')
        rec.set('channel', 'WhatsApp')
        rec.set('event_type', 'probe_runtime')
        rec.set('status', 'tested')
        rec.set('raw_payload', probeList)
        $app.save(rec)
      } catch (_) {}

      return e.json(200, {
        success: true,
        probes: probeList,
      })
    }

    // Se foi passado custom_webhook_url (ou existe salvo no banco), o teste de conexão testa
    // prioritariamente o disparo do webhook customizado do fluxo da Suri (ping de teste).
    let testCustomWebhookUrl = String(body.custom_webhook_url || '').trim()
    if (!testCustomWebhookUrl) {
      try {
        const rRec = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
        if (rRec) {
          const extra = JSON.parse(rRec.getString('extra_config') || '{}') || {}
          if (extra.custom_webhook_url)
            testCustomWebhookUrl = String(extra.custom_webhook_url).trim()
        }
      } catch (_) {}
    }

    const isCustomWebhookConfigured = Boolean(
      testCustomWebhookUrl &&
      testCustomWebhookUrl.startsWith('http') &&
      (testCustomWebhookUrl.includes('/flow/') ||
        testCustomWebhookUrl.includes('hook') ||
        testCustomWebhookUrl.includes('webhook') ||
        testCustomWebhookUrl.includes('?type=') ||
        testCustomWebhookUrl.includes('api.suri.ai/flow')),
    )

    if (isCustomWebhookConfigured) {
      // Dispara ping de teste pelo Webhook Customizado do fluxo da Suri
      try {
        const pingPhone = '556992680811'
        const pingPayload = {
          ping: true,
          event: 'connection_test',
          phone: pingPhone,
          telefone: pingPhone,
          whatsapp: pingPhone,
          number: pingPhone,
          name: 'Teste de Conexão Portal',
          nome: 'Teste de Conexão Portal',
          message: 'Ping de teste de conexão do Portal MudarCurso via Suri AI.',
          mensagem: 'Ping de teste de conexão do Portal MudarCurso via Suri AI.',
          text: 'Ping de teste de conexão do Portal MudarCurso via Suri AI.',
          data: {
            customer: { phone: pingPhone, name: 'Teste de Conexão Portal' },
            phone: pingPhone,
          },
          customer: { phone: pingPhone, name: 'Teste de Conexão Portal' },
        }

        console.log(
          '[Suri Diagnostic] Testando conexão com Webhook Customizado:',
          testCustomWebhookUrl,
        )
        const resWeb = $http.send({
          url: testCustomWebhookUrl,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(pingPayload),
          timeout: 15,
        })

        let webData = null
        try {
          webData = resWeb.json
        } catch (_) {
          webData = { body: resWeb.body }
        }

        console.log(
          '[Suri Diagnostic] Resposta HTTP ' + resWeb.statusCode + ' do Webhook Customizado:',
          JSON.stringify(webData || ''),
        )

        if (resWeb.statusCode >= 200 && resWeb.statusCode < 300) {
          return e.json(200, {
            success: true,
            status_code: resWeb.statusCode,
            message:
              'Webhook Customizado respondeu ' +
              resWeb.statusCode +
              ' — conexão OK e ativa no portal da Suri!',
            endpoint_tested: testCustomWebhookUrl,
            data: webData,
          })
        } else {
          const bodyStr = JSON.stringify(webData || '')
          let humanMsg =
            'URL respondeu ' +
            resWeb.statusCode +
            ' — verifique se o webhook está ativo no portal da Suri.'
          if (resWeb.statusCode === 404) {
            humanMsg =
              'URL respondeu 404 — verifique se o webhook está ativo no portal da Suri (Fluxos → Webhooks) e se o fluxo foi publicado.'
          } else if (bodyStr.includes('stringToEscape')) {
            humanMsg =
              'A Suri recebeu a requisição mas retornou stringToEscape: o webhook do portal precisa apontar para o fluxo correto e mapear o telefone (use "phone" ou "data.customer.phone").'
          }
          return e.json(200, {
            success: false,
            status_code: resWeb.statusCode,
            message: humanMsg,
            endpoint_tested: testCustomWebhookUrl,
            data: webData,
          })
        }
      } catch (pingErr) {
        console.error(
          '[Suri Diagnostic] Falha ao disparar teste para Webhook Customizado:',
          pingErr,
        )
        return e.json(200, {
          success: false,
          status_code: 500,
          message: 'Falha ao contatar a URL do Webhook Customizado: ' + String(pingErr),
          endpoint_tested: testCustomWebhookUrl,
        })
      }
    }

    // Se o Webhook Customizado ainda não está configurado, valida a API base com as credenciais
    const targetUrl = testEndpoint + '/api/attendants'
    try {
      const res = $http.send({
        url: targetUrl,
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer ' + cleanToken,
        },
        timeout: 15,
      })

      let resData = null
      try {
        resData = res.json
      } catch (_) {
        resData = { body: res.body }
      }

      if (res.statusCode >= 200 && res.statusCode < 300) {
        return e.json(200, {
          success: true,
          status_code: res.statusCode,
          message:
            'API Suri autenticada com sucesso! Para disparos de mensagem, configure a URL do Webhook Customizado do fluxo.',
          endpoint_tested: targetUrl,
          data: resData,
        })
      } else if (res.statusCode === 401 || res.statusCode === 403) {
        return e.json(200, {
          success: false,
          status_code: res.statusCode,
          message:
            'Falha de autenticação na Suri: Token inválido ou não autorizado (HTTP ' +
            res.statusCode +
            ').',
          endpoint_tested: targetUrl,
          data: resData,
        })
      } else {
        // Tenta endpoint alternativo /api/departments se /api/attendants der outro status
        try {
          const resDep = $http.send({
            url: testEndpoint + '/api/departments',
            method: 'GET',
            headers: {
              Accept: 'application/json',
              Authorization: 'Bearer ' + cleanToken,
            },
            timeout: 15,
          })
          if (resDep.statusCode >= 200 && resDep.statusCode < 300) {
            let depData = null
            try {
              depData = resDep.json
            } catch (_) {
              depData = { body: resDep.body }
            }
            return e.json(200, {
              success: true,
              status_code: resDep.statusCode,
              message:
                'Conexão com a Suri AI estabelecida com sucesso! (via /api/departments). Configure o Webhook Customizado para envio de mensagens.',
              endpoint_tested: testEndpoint + '/api/departments',
              data: depData,
            })
          }
        } catch (_) {}

        return e.json(200, {
          success: false,
          status_code: res.statusCode,
          message: 'A API da Suri respondeu com código HTTP ' + res.statusCode,
          endpoint_tested: targetUrl,
          data: resData,
        })
      }
    } catch (httpErr) {
      console.warn('Erro ao conectar na API da Suri:', httpErr)
      return e.json(200, {
        success: false,
        status_code: 500,
        message: 'Não foi possível contatar o endpoint da Suri: ' + String(httpErr),
      })
    }
  },
  $apis.requireAuth(),
)

// 4. POST /backend/v1/suri/send - Envia mensagem de texto via API da Suri
routerAdd(
  'POST',
  '/backend/v1/suri/send',
  (e) => {
    const authRecord = e.auth
    const body = e.requestInfo().body || {}

    if (!authRecord) {
      return e.unauthorizedError('Autenticação necessária')
    }
    const userRole = authRecord.getString('role')
    if (userRole !== 'admin' && userRole !== 'admin_master') {
      return e.forbiddenError('Apenas administradores podem disparar mensagens via Suri')
    }

    let token = ($os.getenv('SURI_TOKEN') || $os.getenv('SURI_API_TOKEN') || '').trim()
    let endpoint = ($os.getenv('SURI_ENDPOINT') || '').trim()
    let defaultPhone = ($os.getenv('SURI_PHONE') || '').trim()

    try {
      const record = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (record) {
        if (!token && record.getString('token')) token = record.getString('token').trim()
        if (!endpoint && record.getString('endpoint'))
          endpoint = record.getString('endpoint').trim()
        if (!defaultPhone && record.getString('phone'))
          defaultPhone = record.getString('phone').trim()
      }
    } catch (_) {}

    if (!endpoint) endpoint = 'https://cb11960664.api.suri.ai/'
    while (endpoint.endsWith('/')) {
      endpoint = endpoint.slice(0, -1)
    }

    if (!token) {
      return e.json(400, {
        success: false,
        configured: false,
        error: 'Suri AI não configurada. Cadastre o token em Gestão → Integrações.',
      })
    }

    let targetPhone = String(body.phone || defaultPhone || '556992680811').trim()
    let cleanPhone = targetPhone.replace(/\D/g, '')
    if (!cleanPhone) {
      return e.badRequestError('Informe um número de telefone com DDD válido.')
    }
    if (cleanPhone.length === 10 || cleanPhone.length === 11) {
      cleanPhone = '55' + cleanPhone
    }

    const messageText = String(body.message || '').trim()
    if (!messageText) {
      return e.badRequestError('O texto da mensagem não pode ser vazio.')
    }

    let cleanToken = token.trim()
    if (cleanToken.toLowerCase().startsWith('bearer ')) {
      cleanToken = cleanToken.slice(7).trim()
    }

    let channelId = 'wp464492136747879'
    let customWebhookUrl = ''
    try {
      const rec = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (rec) {
        const extra = JSON.parse(rec.getString('extra_config') || '{}') || {}
        if (extra && extra.channel_id) channelId = extra.channel_id
        if (extra && extra.custom_webhook_url)
          customWebhookUrl = String(extra.custom_webhook_url).trim()
      }
    } catch (_) {}

    if (!customWebhookUrl) {
      try {
        const suriAppRec = $app.findFirstRecordByData(
          'app_settings',
          'key',
          'suri_custom_webhook_url',
        )
        if (suriAppRec) {
          customWebhookUrl = String(suriAppRec.getString('value_text') || '').trim()
        }
      } catch (_) {}
    }

    const contactName = String(body.name || 'Aluno Comunidade').trim()
    let sendSuccess = false
    let lastResponse = null
    let lastStatusCode = 0
    let usedUrl = ''
    let contactId = null
    let readableErrorMessage = ''
    const stepsLog = []

    function parseResponse(res) {
      try {
        return res.json
      } catch (_) {
        return { body: res.body }
      }
    }

    function extractHumanError(data, status) {
      if (!data) return status ? 'HTTP ' + status : 'Erro de comunicação com a Suri'
      const strData = JSON.stringify(data)
      if (
        strData.includes('131047') ||
        strData.toLowerCase().includes('24 hour') ||
        strData.toLowerCase().includes('24h') ||
        strData.toLowerCase().includes('window')
      ) {
        return 'Janela de 24 horas da Meta encerrada. O cliente deve enviar uma mensagem para o número conectado primeiro.'
      }
      if (strData.toLowerCase().includes('not a valid whatsapp') || strData.includes('131026')) {
        return 'O número informado não possui WhatsApp ativo.'
      }
      if (data.error && typeof data.error === 'string') return data.error
      if (data.message && typeof data.message === 'string') return data.message
      if (data.errorMessage) return String(data.errorMessage)
      return 'Código HTTP ' + status + ': ' + strData.slice(0, 160)
    }

    // O envio real na Suri AI só funciona via "Webhook Customizado" (Fluxos → Webhooks).
    // Endpoints legados (/api/v1/messages, /api/messages, POST /api/contacts para envio) retornam 404 e NÃO servem para disparo.
    // O disparo deve usar APENAS o path /flow/hook da URL em extra_config.custom_webhook_url.
    // Se custom_webhook_url estiver ausente/vazia ou não contiver /flow/hook, NÃO tente enviar:
    // registre status 'aguardando_webhook' com mensagem explicativa em português.
    const isFullCustomWebhookUrl = Boolean(
      customWebhookUrl &&
      customWebhookUrl.startsWith('http') &&
      customWebhookUrl !== 'https://api.suri.ai' &&
      customWebhookUrl !== 'https://api.suri.ai/' &&
      (customWebhookUrl.includes('/flow/hook') ||
        customWebhookUrl.includes('/flow/') ||
        customWebhookUrl.includes('hook')),
    )

    if (!isFullCustomWebhookUrl) {
      const pendingMsg =
        'Configuração pendente: crie o Webhook Customizado no portal da Suri e cole a URL'
      usedUrl = customWebhookUrl || endpoint

      // Gravar auditoria em suri_logs
      try {
        const suriLogsCol = $app.findCollectionByNameOrId('suri_logs')
        if (suriLogsCol) {
          const suriLog = new Record(suriLogsCol)
          suriLog.set('direction', 'outbound')
          suriLog.set('event', 'send_attempt')
          suriLog.set('channel_id', channelId || '')
          suriLog.set('phone', cleanPhone)
          suriLog.set('status', 'aguardando_webhook')
          suriLog.set('status_code', 422)
          suriLog.set('payload_summary', String(messageText || '').slice(0, 300))
          suriLog.set('error_message', pendingMsg)
          suriLog.set('conversation_ref', 'wa_' + cleanPhone)
          suriLog.set('raw_payload', {
            endpoint: usedUrl,
            status: 'aguardando_webhook',
            error: pendingMsg,
          })
          $app.save(suriLog)
        }
      } catch (_) {}

      // Gravar em notification_logs para visibilidade em Gestão > Notificações
      try {
        const notifLogsCol = $app.findCollectionByNameOrId('notification_logs')
        if (notifLogsCol) {
          const nLog = new Record(notifLogsCol)
          if (authRecord && authRecord.id) nLog.set('user', authRecord.id)
          nLog.set('channel', 'whatsapp')
          nLog.set('event_type', String(body.event_type || 'mensagem_direta').slice(0, 100))
          nLog.set(
            'recipient_masked',
            cleanPhone ? cleanPhone.slice(0, 4) + '****' + cleanPhone.slice(-2) : '',
          )
          nLog.set('status', 'skipped')
          nLog.set('status_code', 422)
          nLog.set('title', 'WhatsApp Suri: ' + (body.title || 'Disparo Direto'))
          nLog.set('message_snippet', String(messageText || '').slice(0, 250))
          nLog.set('error_message', pendingMsg)
          nLog.set('metadata', {
            delivery_status: 'aguardando_webhook',
            readable_status: 'aguardando_webhook',
            reason: 'custom_webhook_url ausente ou inválida',
          })
          $app.save(nLog)
        }
      } catch (_) {}

      return e.json(200, {
        success: false,
        configured: false,
        status: 'aguardando_webhook',
        phone: cleanPhone,
        status_code: 422,
        error: pendingMsg,
        message: pendingMsg,
      })
    }

    // Se custom_webhook_url está configurada, disparar APENAS via POST na URL do webhook
    usedUrl = customWebhookUrl
    try {
      const webhookPayload = {
        phone: cleanPhone,
        telefone: cleanPhone,
        whatsapp: cleanPhone,
        number: cleanPhone,
        name: contactName,
        nome: contactName,
        message: messageText,
        mensagem: messageText,
        text: messageText,
        data: {
          customer: { phone: cleanPhone, name: contactName },
          phone: cleanPhone,
          event: body.event_type || 'mensagem_direta',
        },
        customer: { phone: cleanPhone, name: contactName },
      }

      console.log(
        '[Suri Disparo] Enviando via Webhook Customizado /flow/hook para URL:',
        customWebhookUrl,
      )
      const res = $http.send({
        url: customWebhookUrl,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(webhookPayload),
        timeout: 20,
      })
      lastStatusCode = res.statusCode
      lastResponse = parseResponse(res)
      console.log(
        '[Suri Disparo] Resposta HTTP ' + res.statusCode + ' da Suri:',
        JSON.stringify(lastResponse || ''),
      )
      stepsLog.push({
        step: 'custom_webhook',
        url: customWebhookUrl,
        status: res.statusCode,
        response: lastResponse,
      })

      if (res.statusCode >= 200 && res.statusCode < 300) {
        sendSuccess = true
      } else {
        readableErrorMessage = extractHumanError(lastResponse, res.statusCode)
      }
    } catch (reqErr) {
      console.error('[Suri Disparo] Exceção na requisição HTTP para a Suri:', reqErr)
      lastResponse = { error: String(reqErr) }
      stepsLog.push({ step: 'custom_webhook', error: String(reqErr) })
      readableErrorMessage = 'Erro de requisição: ' + String(reqErr)
    }

    // Registrar em notification_logs o resultado real do disparo
    try {
      const notifLogsCol = $app.findCollectionByNameOrId('notification_logs')
      if (notifLogsCol) {
        const nLog = new Record(notifLogsCol)
        if (authRecord && authRecord.id) nLog.set('user', authRecord.id)
        nLog.set('channel', 'whatsapp')
        nLog.set('event_type', String(body.event_type || 'mensagem_direta').slice(0, 100))
        nLog.set(
          'recipient_masked',
          cleanPhone ? cleanPhone.slice(0, 4) + '****' + cleanPhone.slice(-2) : '',
        )
        nLog.set('status', sendSuccess ? 'success' : 'error')
        nLog.set('status_code', lastStatusCode || (sendSuccess ? 200 : 500))
        nLog.set('title', 'WhatsApp Suri: ' + (body.title || 'Disparo Direto'))
        nLog.set('message_snippet', String(messageText || '').slice(0, 250))
        if (!sendSuccess) {
          nLog.set(
            'error_message',
            String(readableErrorMessage || 'Falha no envio via Suri AI').slice(0, 300),
          )
        }
        nLog.set('metadata', {
          delivery_status: sendSuccess ? 'sucesso' : 'erro',
          readable_status: sendSuccess ? 'sucesso' : 'erro',
          endpoint: usedUrl,
          status_code: lastStatusCode,
        })
        $app.save(nLog)
      }
    } catch (_) {}

    // O erro "stringToEscape" indica que a Suri não encontrou o telefone no caminho
    // configurado (ou que o Webhook Customizado ainda não existe no portal).
    const responseStr = JSON.stringify(lastResponse || '') + JSON.stringify(stepsLog || [])
    const needsWebhookSetup =
      !sendSuccess &&
      (responseStr.indexOf('stringToEscape') !== -1 ||
        responseStr.indexOf('string to escape') !== -1)
    if (needsWebhookSetup) {
      readableErrorMessage =
        'A Suri não encontrou o telefone no webhook Customizado. ' +
        'Crie o Webhook Customizado no portal da Suri (Fluxos → Webhooks → Customizado, ' +
        'canal WhatsApp 01), defina o Caminho do telefone no JSON (ex.: data.customer.phone) ' +
        'e cole no painel a URL completa gerada pela Suri (campo "URL do Webhook Customizado").'
    }

    // Registrar o disparo na coleção whatsapp_messages
    try {
      const msgCol = $app.findCollectionByNameOrId('whatsapp_messages')
      const savedMsgRecord = new Record(msgCol)
      savedMsgRecord.set('provider', 'suri')
      savedMsgRecord.set('direction', 'outbound')
      savedMsgRecord.set('sender', defaultPhone || 'Suri Portal')
      savedMsgRecord.set('recipient', cleanPhone)
      savedMsgRecord.set('text', messageText)
      savedMsgRecord.set('channel', 'WhatsApp')
      savedMsgRecord.set('event_type', 'message')
      savedMsgRecord.set('status', sendSuccess ? 'sent' : 'failed')
      savedMsgRecord.set('raw_payload', {
        endpoint: usedUrl,
        status_code: lastStatusCode,
        contact_id: contactId,
        readable_error: readableErrorMessage,
        steps: stepsLog,
        response: lastResponse,
      })
      $app.save(savedMsgRecord)
    } catch (saveLogErr) {
      console.warn('Erro ao gravar log de whatsapp_messages:', saveLogErr)
    }

    // Registrar auditoria dedicada em suri_logs (sem credenciais/token)
    try {
      const suriLogsCol = $app.findCollectionByNameOrId('suri_logs')
      if (suriLogsCol) {
        const suriLog = new Record(suriLogsCol)
        suriLog.set('direction', 'outbound')
        suriLog.set('event', 'send_attempt')
        suriLog.set('channel_id', channelId || '')
        suriLog.set('phone', cleanPhone)
        suriLog.set('status', sendSuccess ? 'ok' : 'erro')
        suriLog.set('status_code', lastStatusCode || (sendSuccess ? 200 : 400))
        suriLog.set('payload_summary', String(messageText || '').slice(0, 300))
        suriLog.set(
          'error_message',
          sendSuccess ? '' : String(readableErrorMessage || 'Falha no envio'),
        )
        suriLog.set('conversation_ref', 'wa_' + cleanPhone)
        suriLog.set('raw_payload', {
          endpoint: usedUrl,
          statusCode: lastStatusCode,
          success: sendSuccess,
          error: readableErrorMessage || null,
        })
        $app.save(suriLog)
      }
    } catch (suriLogErr) {
      console.warn('Erro ao gravar log em suri_logs:', suriLogErr)
    }

    if (sendSuccess) {
      return e.json(200, {
        success: true,
        configured: true,
        phone: cleanPhone,
        contact_id: contactId,
        status_code: lastStatusCode,
        message: 'Mensagem enviada com sucesso via Suri AI!',
        suri_response: lastResponse,
      })
    } else {
      const finalMsg = readableErrorMessage || 'Falha ao enviar mensagem pela Suri AI.'
      return e.json(200, {
        success: false,
        configured: true,
        phone: cleanPhone,
        contact_id: contactId,
        status_code: lastStatusCode,
        error: finalMsg,
        suri_response: lastResponse,
        steps: stepsLog,
      })
    }
  },
  $apis.requireAuth(),
)
// 5. GET /backend/v1/suri/webhook - Handshake oficial da Suri
// Retorna 200 com o Identificador no body texto
routerAdd('GET', '/backend/v1/suri/webhook', (e) => {
  let identifier = ($os.getenv('SURI_IDENTIFIER') || '').trim()
  try {
    const record = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
    if (record && record.getString('identifier')) {
      identifier = record.getString('identifier').trim()
    }
  } catch (_) {}
  if (!identifier) identifier = 'cb11960664'

  return e.string(200, identifier)
})

// 6. POST /backend/v1/suri/webhook - Recebimento de eventos da Suri
// Responde 200 rápido e grava mensagens e status em whatsapp_messages
// Além disso, se for mensagem de texto recebida de usuário, roteia para o Assistente IA (Frente 3)
routerAdd('POST', '/backend/v1/suri/webhook', (e) => {
  let rawBody = {}
  try {
    rawBody = e.requestInfo().body || {}
  } catch (_) {}

  let senderPhone = ''
  let messageText = ''
  let contactName = 'Aluno'

  try {
    const msgCol = $app.findCollectionByNameOrId('whatsapp_messages')
    const rec = new Record(msgCol)
    rec.set('provider', 'suri')
    rec.set('direction', 'inbound')

    const eventType = String(rawBody.type || rawBody.event || 'message')
    const contact = rawBody.contact || rawBody.user || rawBody.sender || {}
    senderPhone = String(
      contact.phone || contact.phoneNumber || rawBody.phone || rawBody.from || '',
    )
    contactName = String(contact.name || rawBody.name || 'Aluno').trim()
    const messageObj = rawBody.message || rawBody.data || {}
    messageText = String(
      typeof messageObj === 'string'
        ? messageObj
        : messageObj.text || messageObj.body || messageObj.content || rawBody.text || '',
    )

    rec.set('sender', senderPhone || 'Desconhecido')
    rec.set('recipient', 'Portal MudarCurso')
    rec.set('text', messageText || '[Evento ' + eventType + ']')
    rec.set('channel', 'WhatsApp')
    rec.set('event_type', eventType)
    rec.set('status', 'received')
    rec.set('raw_payload', rawBody)

    $app.save(rec)

    // Auditoria dedicada em suri_logs
    try {
      const suriLogsCol = $app.findCollectionByNameOrId('suri_logs')
      if (suriLogsCol) {
        const suriLog = new Record(suriLogsCol)
        suriLog.set('direction', 'inbound')
        suriLog.set('event', eventType.includes('status') ? 'delivery_status' : 'message_received')
        suriLog.set('channel_id', String(rawBody.channelId || rawBody.channel_id || ''))
        suriLog.set('phone', senderPhone || '')
        suriLog.set('status', 'ok')
        suriLog.set('status_code', 200)
        suriLog.set('payload_summary', String(messageText || `[Evento ${eventType}]`).slice(0, 300))
        suriLog.set('conversation_ref', senderPhone ? 'wa_' + senderPhone.replace(/\D/g, '') : '')
        // Não logar tokens nem credenciais (Object.assign compatível com goja)
        let safeBody = {}
        try {
          safeBody = JSON.parse(JSON.stringify(rawBody || {}))
        } catch (_) {
          safeBody = {}
        }
        delete safeBody.token
        delete safeBody.authorization
        delete safeBody.apiKey
        suriLog.set('raw_payload', safeBody)
        $app.save(suriLog)
      }
    } catch (suriInErr) {
      console.warn('Erro ao gravar inbound em suri_logs:', suriInErr)
    }
  } catch (saveErr) {
    console.warn('Erro ao gravar evento de webhook da Suri:', saveErr)
  }

  // Roteamento para Assistente IA no WhatsApp (Frente 3) via chamada HTTP local ao endpoint /incoming
  if (senderPhone && messageText && messageText.trim() && !messageText.startsWith('[Evento')) {
    try {
      $http.send({
        url: 'http://127.0.0.1:8090/backend/v1/assistente-whatsapp/incoming',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: senderPhone,
          text: messageText,
          name: contactName,
        }),
        timeout: 10,
      })
    } catch (asstErr) {
      console.warn('[Suri Webhook] Falha ao acionar endpoint de incoming da IA:', asstErr)
    }
  }
  // Responder 200 rápido com JSON seguro
  return e.json(200, {
    received: true,
    provider: 'suri',
    timestamp: new Date().toISOString(),
  })
})
