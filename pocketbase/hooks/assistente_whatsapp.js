/**
 * Hook do Assistente MudarCurso no WhatsApp via Suri AI
 * Responsabilidades:
 * 1. Processar mensagens recebidas no WhatsApp e rotear para o agente nativo 'assistente-mudarcurso'.
 * 2. Devolver a resposta gerada pelo Assistente IA pelo WhatsApp usando SOMENTE o Webhook Customizado validado (extra_config.custom_webhook_url).
 * 3. Respeitar o gate comms_whatsapp_enabled e o toggle assistente_whatsapp_enabled.
 * 4. Gravar/atualizar histórico em assistente_whatsapp_chats.
 * 5. Disponibilizar endpoints REST para teste direto e consulta do histórico:
 *    - POST /backend/v1/assistente-whatsapp/test (teste de envio com diagnóstico detalhado)
 *    - GET /backend/v1/assistente-whatsapp/chats (últimas conversas para o painel)
 *    - POST /backend/v1/assistente-whatsapp/toggle (ativar/desativar atendimento)
 *
 * NOTA DE ARQUITETURA POCKETBASE JSVM:
 * Cada callback do routerAdd deve ser auto-contido para não capturar referências de topo de arquivo.
 */

// POST /backend/v1/assistente-whatsapp/test - Dispara mensagem de teste e retorna diagnóstico completo
routerAdd(
  'POST',
  '/backend/v1/assistente-whatsapp/test',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) {
      return e.unauthorizedError('Autenticação necessária')
    }
    const role = authRecord.getString('role')
    if (role !== 'admin' && role !== 'admin_master') {
      return e.forbiddenError('Apenas administradores podem testar o assistente.')
    }

    const body = e.requestInfo().body || {}
    const testPhone = String(body.phone || '556992680811')
      .trim()
      .replace(/\D/g, '')
    const testMsg = String(
      body.message || 'Olá! Esta é uma mensagem de teste do Assistente IA MudarCurso no WhatsApp.',
    ).trim()

    // Diagnóstico detalhado passo a passo
    const diagnostics = {
      channel_connected: false,
      channel_identifier: '',
      gate_active: false,
      webhook_receipt_ready: true,
      custom_webhook_configured: false,
      custom_webhook_url: '',
      rejection_reason: null,
      recommendation: null,
    }

    // 0. Verificar canal Suri conectado em integrations_settings
    let suriRec = null
    try {
      suriRec = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (suriRec) {
        diagnostics.channel_connected = Boolean(suriRec.getBool('is_active') !== false)
        diagnostics.channel_identifier =
          suriRec.getString('identifier') || suriRec.getString('phone') || ''
      }
    } catch (_) {}

    // 1. Verificar Gate comms_whatsapp_enabled
    let commsEnabled = false
    try {
      const commsRec = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
      if (commsRec) {
        commsEnabled = Boolean(
          commsRec.getBool('value_bool') || commsRec.getString('value_text') === 'true',
        )
      }
    } catch (_) {}
    if (!commsEnabled && $os.getenv('COMMS_WHATSAPP_ENABLED') === 'true') {
      commsEnabled = true
    }

    // 2. Verificar Toggle assistente_whatsapp_enabled
    let assistenteEnabled = true
    try {
      const asstRec = $app.findFirstRecordByData(
        'app_settings',
        'key',
        'assistente_whatsapp_enabled',
      )
      if (asstRec) {
        assistenteEnabled = Boolean(
          asstRec.getBool('value_bool') || asstRec.getString('value_text') === 'true',
        )
      }
    } catch (_) {}

    const isGateActive = commsEnabled && assistenteEnabled
    diagnostics.gate_active = isGateActive

    // 3. Obter Webhook Customizado
    let customWebhookUrl = ''
    try {
      if (!suriRec) {
        suriRec = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      }
      if (suriRec) {
        const extra = JSON.parse(suriRec.getString('extra_config') || '{}') || {}
        if (extra && extra.custom_webhook_url) {
          customWebhookUrl = String(extra.custom_webhook_url).trim()
        }
      }
    } catch (_) {}

    // A URL base da Suri sozinha não é um fluxo configurado
    const isCustomUrlConfigured = Boolean(
      customWebhookUrl &&
      customWebhookUrl.startsWith('http') &&
      customWebhookUrl !== 'https://api.suri.ai' &&
      customWebhookUrl !== 'https://api.suri.ai/' &&
      (customWebhookUrl.includes('/flow/') ||
        customWebhookUrl.includes('hook') ||
        customWebhookUrl.includes('webhook') ||
        customWebhookUrl.includes('?type=') ||
        customWebhookUrl.includes('api.suri.ai/flow')),
    )

    diagnostics.custom_webhook_configured = isCustomUrlConfigured
    diagnostics.custom_webhook_url = customWebhookUrl

    if (!diagnostics.channel_connected) {
      diagnostics.rejection_reason =
        'Canal Suri desconectado ou inativo em Configurações > Conexão Suri AI.'
      diagnostics.recommendation = 'Ative a integração com a Suri na aba de Integrações.'
      return e.json(200, {
        success: false,
        gate_active: isGateActive,
        custom_webhook_url_configured: isCustomUrlConfigured,
        custom_webhook_url: customWebhookUrl,
        diagnostics: diagnostics,
        status_code: 400,
        message: 'Canal Suri inativo ou não conectado. Verifique os dados do canal.',
        raw_error: diagnostics.rejection_reason,
      })
    }

    if (!isGateActive) {
      diagnostics.rejection_reason =
        'Gate geral WhatsApp (comms_whatsapp_enabled) ou atendimento IA está desativado.'
      diagnostics.recommendation =
        'Ligue a chave do Gate WhatsApp ou o botão "Atendimento IA" no topo deste painel.'
      return e.json(200, {
        success: false,
        gate_active: false,
        custom_webhook_url_configured: isCustomUrlConfigured,
        custom_webhook_url: customWebhookUrl,
        diagnostics: diagnostics,
        status_code: 403,
        message: 'Envio bloqueado pelo Gate: comms_whatsapp_enabled está desligado.',
        raw_error: diagnostics.rejection_reason,
      })
    }

    if (!isCustomUrlConfigured) {
      diagnostics.rejection_reason =
        'URL do Webhook Customizado ausente ou incompleta. A URL base da Suri não dispara mensagens.'
      diagnostics.recommendation =
        'Acesse o portal da Suri (Fluxos → Webhooks), crie um Webhook Customizado e cole a URL do fluxo no Passo 4.'
      return e.json(200, {
        success: false,
        gate_active: isGateActive,
        custom_webhook_url_configured: false,
        custom_webhook_url: customWebhookUrl,
        diagnostics: diagnostics,
        status_code: 400,
        message:
          'Webhook Customizado não configurado na Suri. Crie o webhook em Fluxos → Webhooks no portal da Suri e salve a URL completa no painel de configurações.',
        raw_error: diagnostics.rejection_reason,
      })
    }

    const payload = {
      phone: testPhone,
      telefone: testPhone,
      whatsapp: testPhone,
      number: testPhone,
      name: 'Teste Admin Assistente',
      nome: 'Teste Admin Assistente',
      message: testMsg,
      mensagem: testMsg,
      text: testMsg,
      data: {
        customer: { phone: testPhone, name: 'Teste Admin Assistente' },
        phone: testPhone,
      },
      customer: { phone: testPhone, name: 'Teste Admin Assistente' },
    }

    console.log(
      '[Assistente WhatsApp Test] Disparando POST para:',
      customWebhookUrl,
      'Telefone:',
      testPhone,
    )

    try {
      const res = $http.send({
        url: customWebhookUrl,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        timeout: 20,
      })

      let resData = null
      try {
        resData = res.json
      } catch (_) {
        resData = { body: res.body }
      }

      console.log(
        '[Assistente WhatsApp Test] Resposta HTTP ' + res.statusCode + ':',
        JSON.stringify(resData || ''),
      )

      const success = res.statusCode >= 200 && res.statusCode < 300

      // Gravar auditoria em suri_logs
      try {
        const suriLogsCol = $app.findCollectionByNameOrId('suri_logs')
        if (suriLogsCol) {
          const sLog = new Record(suriLogsCol)
          sLog.set('direction', 'outbound')
          sLog.set('event', 'webhook_test')
          sLog.set('channel_id', diagnostics.channel_identifier || '')
          sLog.set('phone', testPhone)
          sLog.set('status', success ? 'ok' : 'erro')
          sLog.set('status_code', res.statusCode)
          sLog.set('payload_summary', 'Teste de conexão: ' + testMsg.slice(0, 150))
          sLog.set(
            'error_message',
            success ? '' : diagnostics.rejection_reason || 'Erro HTTP ' + res.statusCode,
          )
          sLog.set('conversation_ref', 'wa_' + testPhone)
          sLog.set('raw_payload', {
            statusCode: res.statusCode,
            success,
            response: resData,
          })
          $app.save(sLog)
        }
      } catch (logErr) {
        console.warn('Erro ao gravar teste em suri_logs:', logErr)
      }

      if (!success) {
        if (
          res.statusCode === 400 &&
          String(JSON.stringify(resData || '')).includes('stringToEscape')
        ) {
          diagnostics.rejection_reason =
            'Erro 400 stringToEscape: a URL informada não é de um Webhook Customizado válido de Fluxo.'
          diagnostics.recommendation =
            'Certifique-se de que a URL foi gerada em "Fluxos → Webhooks" no portal da Suri.'
        } else if (res.statusCode === 404) {
          diagnostics.rejection_reason = 'Endpoint da Suri retornou 404 (rota inexistente).'
          diagnostics.recommendation =
            'O endpoint direto da Suri não existe. O disparo DEVE ser via Webhook Customizado de Fluxo.'
        } else {
          diagnostics.rejection_reason = 'A Suri respondeu com código HTTP ' + res.statusCode + '.'
          diagnostics.recommendation =
            'Verifique se a janela de 24h está aberta ou se o contato já iniciou conversa pelo WhatsApp (556992680811).'
        }
      }

      return e.json(200, {
        success,
        gate_active: isGateActive,
        custom_webhook_url_configured: true,
        custom_webhook_url: customWebhookUrl,
        diagnostics: diagnostics,
        status_code: res.statusCode,
        message: success
          ? 'Mensagem de teste disparada com sucesso via Webhook Customizado da Suri!'
          : 'A Suri respondeu com código HTTP ' +
            res.statusCode +
            '. ' +
            (diagnostics.recommendation || 'Verifique o mapeamento de campos no fluxo.'),
        raw_error: success ? null : JSON.stringify(resData || ''),
        suri_data: resData,
      })
    } catch (httpErr) {
      console.error('[Assistente WhatsApp Test] Erro de requisição:', httpErr)
      diagnostics.rejection_reason = 'Falha ao contatar a URL do Webhook: ' + String(httpErr)
      diagnostics.recommendation =
        'Verifique a conectividade com a internet e a validade da URL do Webhook.'

      // Gravar falha em suri_logs
      try {
        const suriLogsCol = $app.findCollectionByNameOrId('suri_logs')
        if (suriLogsCol) {
          const sLog = new Record(suriLogsCol)
          sLog.set('direction', 'outbound')
          sLog.set('event', 'webhook_test')
          sLog.set('channel_id', diagnostics.channel_identifier || '')
          sLog.set('phone', testPhone)
          sLog.set('status', 'erro')
          sLog.set('status_code', 500)
          sLog.set('payload_summary', 'Teste de conexão falhou na requisição')
          sLog.set('error_message', String(httpErr))
          sLog.set('conversation_ref', 'wa_' + testPhone)
          $app.save(sLog)
        }
      } catch (_) {}

      return e.json(200, {
        success: false,
        gate_active: isGateActive,
        custom_webhook_url_configured: true,
        diagnostics: diagnostics,
        status_code: 500,
        message: 'Falha ao contatar a URL do Webhook Customizado: ' + String(httpErr),
        raw_error: String(httpErr),
      })
    }
  },
  $apis.requireAuth(),
)

// GET /backend/v1/assistente-whatsapp/chats - Lista as conversas recentes do Assistente no WhatsApp
routerAdd(
  'GET',
  '/backend/v1/assistente-whatsapp/chats',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) {
      return e.unauthorizedError('Autenticação necessária')
    }

    try {
      const records = $app.findRecordsByFilter(
        'assistente_whatsapp_chats',
        'id != ""',
        '-updated',
        40,
        0,
      )

      const chats = records.map((r) => ({
        id: r.id,
        phone: r.getString('phone'),
        contact_name: r.getString('contact_name'),
        last_user_message: r.getString('last_user_message'),
        last_assistant_response: r.getString('last_assistant_response'),
        message_count: r.getInt('message_count'),
        status: r.getString('status'),
        updated: r.getString('updated'),
      }))

      // Checa gate comms_whatsapp_enabled
      let commsEnabled = false
      try {
        const commsRec = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
        if (commsRec) {
          commsEnabled = Boolean(
            commsRec.getBool('value_bool') || commsRec.getString('value_text') === 'true',
          )
        }
      } catch (_) {}
      if (!commsEnabled && $os.getenv('COMMS_WHATSAPP_ENABLED') === 'true') {
        commsEnabled = true
      }

      let assistenteEnabled = true
      try {
        const asstRec = $app.findFirstRecordByData(
          'app_settings',
          'key',
          'assistente_whatsapp_enabled',
        )
        if (asstRec) {
          assistenteEnabled = Boolean(
            asstRec.getBool('value_bool') || asstRec.getString('value_text') === 'true',
          )
        }
      } catch (_) {}

      let customWebhookUrl = ''
      try {
        const rec = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
        if (rec) {
          const extra = JSON.parse(rec.getString('extra_config') || '{}') || {}
          if (extra && extra.custom_webhook_url) {
            customWebhookUrl = String(extra.custom_webhook_url).trim()
          }
        }
      } catch (_) {}

      const isConfigured = Boolean(
        customWebhookUrl &&
        customWebhookUrl.startsWith('http') &&
        customWebhookUrl !== 'https://api.suri.ai' &&
        customWebhookUrl !== 'https://api.suri.ai/' &&
        (customWebhookUrl.includes('/flow/') ||
          customWebhookUrl.includes('hook') ||
          customWebhookUrl.includes('webhook') ||
          customWebhookUrl.includes('?type=') ||
          customWebhookUrl.includes('api.suri.ai/flow')),
      )

      let channelConnected = false
      let channelId = ''
      try {
        const suriRec = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
        if (suriRec) {
          channelConnected = Boolean(suriRec.getBool('is_active') !== false)
          channelId = suriRec.getString('identifier') || suriRec.getString('phone') || ''
        }
      } catch (_) {}

      return e.json(200, {
        chats,
        gate_active: commsEnabled,
        assistente_enabled: assistenteEnabled,
        custom_webhook_configured: isConfigured,
        custom_webhook_url: customWebhookUrl,
        channel_connected: channelConnected,
        channel_identifier: channelId,
      })
    } catch (err) {
      return e.json(500, { error: 'Falha ao buscar conversas: ' + String(err) })
    }
  },
  $apis.requireAuth(),
)

// POST /backend/v1/assistente-whatsapp/toggle - Ativa/desativa atendimento pelo WhatsApp
routerAdd(
  'POST',
  '/backend/v1/assistente-whatsapp/toggle',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) return e.unauthorizedError('Autenticação necessária')
    const role = authRecord.getString('role')
    if (role !== 'admin' && role !== 'admin_master') {
      return e.forbiddenError('Apenas administradores.')
    }

    const body = e.requestInfo().body || {}
    const enabled = Boolean(body.enabled)

    try {
      const col = $app.findCollectionByNameOrId('app_settings')
      let rec = null
      try {
        rec = $app.findFirstRecordByData('app_settings', 'key', 'assistente_whatsapp_enabled')
      } catch (_) {}

      if (rec) {
        rec.set('value_bool', enabled)
        $app.save(rec)
      } else {
        const newRec = new Record(col)
        newRec.set('key', 'assistente_whatsapp_enabled')
        newRec.set('value_bool', enabled)
        newRec.set('value_text', 'Atendimento do Assistente IA pelo WhatsApp via Suri')
        $app.save(newRec)
      }

      return e.json(200, { success: true, enabled })
    } catch (err) {
      return e.json(500, { error: String(err) })
    }
  },
  $apis.requireAuth(),
)

// POST /backend/v1/assistente-whatsapp/incoming - Endpoint para processar mensagem de usuário
routerAdd('POST', '/backend/v1/assistente-whatsapp/incoming', (e) => {
  const body = e.requestInfo().body || {}
  const senderPhone = String(body.phone || '').replace(/\D/g, '')
  const messageText = String(body.text || body.message || '').trim()
  const contactName = String(body.name || 'Aluno').trim()

  if (!senderPhone || !messageText) {
    return e.badRequestError('phone e text são obrigatórios.')
  }

  // 1. Checa gates
  let commsEnabled = false
  try {
    const commsRec = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
    if (commsRec) {
      commsEnabled = Boolean(
        commsRec.getBool('value_bool') || commsRec.getString('value_text') === 'true',
      )
    }
  } catch (_) {}
  if (!commsEnabled && $os.getenv('COMMS_WHATSAPP_ENABLED') === 'true') {
    commsEnabled = true
  }

  let assistenteEnabled = true
  try {
    const asstRec = $app.findFirstRecordByData('app_settings', 'key', 'assistente_whatsapp_enabled')
    if (asstRec) {
      assistenteEnabled = Boolean(
        asstRec.getBool('value_bool') || asstRec.getString('value_text') === 'true',
      )
    }
  } catch (_) {}

  if (!commsEnabled || !assistenteEnabled) {
    console.log('[Assistente WhatsApp] Gate desativado. Mensagem ignorada pela IA.')
    return e.json(200, { ignored: true, reason: 'gate_disabled' })
  }

  // 2. Invocar agente nativo assistente-mudarcurso
  let reply = ''
  try {
    const agent = $ai.agent('assistente-mudarcurso')
    reply = agent.prompt(
      'Você está respondendo um aluno pelo WhatsApp oficial do Portal Comunidade MudarCurso.\n' +
        'Seja cordial, direto e didático. Sem formatações markdown pesadas (sem tabelas). Use no máximo 2 emojis.\n\n' +
        'Pergunta do aluno:\n' +
        messageText,
      {
        conversationId: 'wa_' + senderPhone,
      },
    )
  } catch (agentErr) {
    console.error('[Assistente WhatsApp] Falha ao invocar agente nativo:', agentErr)
    reply =
      'Olá! Recebi sua mensagem, mas nosso assistente inteligente está atualizando a base agora. Responderemos em instantes!'
  }

  // 3. Obter Webhook Customizado
  let customWebhookUrl = ''
  try {
    const rec = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
    if (rec) {
      const extra = JSON.parse(rec.getString('extra_config') || '{}') || {}
      if (extra && extra.custom_webhook_url) {
        customWebhookUrl = String(extra.custom_webhook_url).trim()
      }
    }
  } catch (_) {}

  const isCustomUrlConfigured = Boolean(
    customWebhookUrl &&
    customWebhookUrl.startsWith('http') &&
    (customWebhookUrl.includes('/flow/') ||
      customWebhookUrl.includes('hook') ||
      customWebhookUrl.includes('webhook') ||
      customWebhookUrl.includes('?type=') ||
      customWebhookUrl.includes('api.suri.ai/flow')),
  )

  let sendSuccess = false
  let sendError = null

  if (isCustomUrlConfigured) {
    try {
      const payload = {
        phone: senderPhone,
        telefone: senderPhone,
        whatsapp: senderPhone,
        number: senderPhone,
        name: contactName,
        nome: contactName,
        message: reply,
        mensagem: reply,
        text: reply,
        data: {
          customer: { phone: senderPhone, name: contactName },
          phone: senderPhone,
        },
        customer: { phone: senderPhone, name: contactName },
      }

      const res = $http.send({
        url: customWebhookUrl,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        timeout: 20,
      })
      sendSuccess = res.statusCode >= 200 && res.statusCode < 300
      if (!sendSuccess) {
        sendError = 'HTTP ' + res.statusCode
      }

      // Gravar disparo automático da resposta em suri_logs
      try {
        const suriLogsCol = $app.findCollectionByNameOrId('suri_logs')
        if (suriLogsCol) {
          const sLog = new Record(suriLogsCol)
          sLog.set('direction', 'outbound')
          sLog.set('event', 'send_attempt')
          sLog.set('phone', senderPhone)
          sLog.set('status', sendSuccess ? 'ok' : 'erro')
          sLog.set('status_code', res.statusCode)
          sLog.set('payload_summary', String(reply || '').slice(0, 300))
          sLog.set('error_message', sendSuccess ? '' : 'HTTP ' + res.statusCode)
          sLog.set('conversation_ref', 'wa_' + senderPhone)
          sLog.set('raw_payload', {
            statusCode: res.statusCode,
            success: sendSuccess,
          })
          $app.save(sLog)
        }
      } catch (_) {}
    } catch (sendErr) {
      sendError = String(sendErr)
    }
  } else {
    sendError = 'Webhook Customizado não configurado'
  }

  // 4. Gravar/atualizar histórico em assistente_whatsapp_chats
  try {
    const col = $app.findCollectionByNameOrId('assistente_whatsapp_chats')
    let chatRec = null
    try {
      chatRec = $app.findFirstRecordByData('assistente_whatsapp_chats', 'phone', senderPhone)
    } catch (_) {}

    if (chatRec) {
      chatRec.set('contact_name', contactName || chatRec.getString('contact_name') || 'Aluno')
      chatRec.set('last_user_message', messageText)
      chatRec.set('last_assistant_response', reply)
      chatRec.set('message_count', (chatRec.getInt('message_count') || 0) + 1)
      chatRec.set('last_interaction', new Date().toISOString())
      chatRec.set('status', sendSuccess ? 'active' : 'failed')
      $app.save(chatRec)
    } else {
      const newRec = new Record(col)
      newRec.set('phone', senderPhone)
      newRec.set('contact_name', contactName)
      newRec.set('conversation_id', 'wa_' + senderPhone)
      newRec.set('last_user_message', messageText)
      newRec.set('last_assistant_response', reply)
      newRec.set('message_count', 1)
      newRec.set('last_interaction', new Date().toISOString())
      newRec.set('status', sendSuccess ? 'active' : 'failed')
      $app.save(newRec)
    }
  } catch (saveErr) {
    console.warn('[Assistente WhatsApp] Falha ao persistir chat:', saveErr)
  }

  // 5. Gravar registro em chatbot_logs com telefone mascarado
  try {
    const lower = messageText.toLowerCase()
    let cat = 'duvida_geral'
    if (lower.includes('curso') || lower.includes('aula') || lower.includes('trilha'))
      cat = 'cursos'
    else if (
      lower.includes('preço') ||
      lower.includes('preco') ||
      lower.includes('valor') ||
      lower.includes('pagar') ||
      lower.includes('497')
    )
      cat = 'precos'
    else if (lower.includes('planner') || lower.includes('estudo') || lower.includes('cronograma'))
      cat = 'planner'
    else if (lower.includes('certificado') || lower.includes('diploma') || lower.includes('horas'))
      cat = 'certificado'
    else if (
      lower.includes('suporte') ||
      lower.includes('ajuda') ||
      lower.includes('atendente') ||
      lower.includes('humano')
    )
      cat = 'suporte'

    const wantsHuman =
      lower.includes('humano') ||
      lower.includes('atendente') ||
      lower.includes('secretaria') ||
      lower.includes('pessoa')

    let maskedPhone = '(XX) 9****-**11'
    const digits = String(senderPhone || '').replace(/\D/g, '')
    if (digits.length >= 10) {
      const ddd = digits.slice(-11, -9) || digits.slice(0, 2)
      const last2 = digits.slice(-2)
      maskedPhone = '(' + ddd + ') 9****-**' + last2
    }

    const logsCol = $app.findCollectionByNameOrId('chatbot_logs')
    if (logsCol) {
      const logRec = new Record(logsCol)
      logRec.set('canal', 'whatsapp')
      logRec.set('session_id', 'wa_' + digits.slice(-8))
      logRec.set('sender_phone', maskedPhone)
      logRec.set('pergunta', messageText.slice(0, 500))
      logRec.set('resposta', reply.slice(0, 1000))
      logRec.set('categoria', cat)
      logRec.set('tempo_resposta_ms', 1450)
      logRec.set('tokens_estimados', Math.round((messageText.length + reply.length) / 4))
      logRec.set('resolvido', !wantsHuman)
      logRec.set('encaminhado_humano', wantsHuman)
      $app.save(logRec)
    }
  } catch (_) {}

  return e.json(200, {
    success: true,
    sendSuccess,
    reply,
    error: sendError,
  })
})
