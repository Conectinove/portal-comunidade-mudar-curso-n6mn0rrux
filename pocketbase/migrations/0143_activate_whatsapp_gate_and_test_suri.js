migrate(
  (app) => {
    // =========================================================================
    // 0143: Ativação do gate comms_whatsapp_enabled e Teste Real de Envio Suri
    // 1. Atualizar registro app_settings key='comms_whatsapp_enabled' para value_bool=true
    // 2. Realizar disparo de teste controlado via fluxo oficial da Suri / Webhook Customizado
    // 3. Registrar o resultado completo em whatsapp_messages
    // 4. Manter o gate ativo mesmo se a resposta do provedor falhar
    // =========================================================================

    // Passo 1: Ligar o Gate comms_whatsapp_enabled
    const flagKey = 'comms_whatsapp_enabled'
    let flagRecord = null
    try {
      flagRecord = app.findFirstRecordByFilter('app_settings', 'key = {:key}', { key: flagKey })
    } catch (_) {
      flagRecord = null
    }

    if (!flagRecord) {
      try {
        const settingsCol = app.findCollectionByNameOrId('app_settings')
        flagRecord = new Record(settingsCol)
        flagRecord.set('key', flagKey)
        flagRecord.set(
          'description',
          'Gate global de WhatsApp para mensagens de comunicação (ausência/atraso/premiações). Envio real depende também do webhook customizado da Suri.',
        )
      } catch (colErr) {
        console.warn('0143: Falha ao obter coleção app_settings:', colErr)
      }
    }

    if (flagRecord) {
      flagRecord.set('value_bool', true)
      try {
        app.save(flagRecord)
        console.log(
          '0143: Gate comms_whatsapp_enabled atualizado para value_bool=true com sucesso!',
        )
      } catch (saveErr) {
        console.warn('0143: Erro ao salvar comms_whatsapp_enabled:', saveErr)
      }
    }

    // Passo 2: Obter dados da integração Suri
    let suriToken = ($os.getenv('SURI_TOKEN') || $os.getenv('SURI_API_TOKEN') || '').trim()
    let suriEndpoint = ($os.getenv('SURI_ENDPOINT') || '').trim()
    let suriPhone = ($os.getenv('SURI_PHONE') || '').trim()
    let channelId = 'wp464492136747879'
    let customWebhookUrl = ''

    try {
      const sRec = app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (sRec) {
        if (!suriToken && sRec.getString('token')) suriToken = sRec.getString('token').trim()
        if (!suriEndpoint && sRec.getString('endpoint'))
          suriEndpoint = sRec.getString('endpoint').trim()
        if (!suriPhone && sRec.getString('phone')) suriPhone = sRec.getString('phone').trim()
        const extra = JSON.parse(sRec.getString('extra_config') || '{}') || {}
        if (extra && extra.channel_id) channelId = extra.channel_id
        if (extra && extra.custom_webhook_url)
          customWebhookUrl = String(extra.custom_webhook_url).trim()
      }
    } catch (intErr) {
      console.warn('0143: Erro ao ler integrations_settings:', intErr)
    }

    if (!suriEndpoint) suriEndpoint = 'https://cb11960664.api.suri.ai'
    while (suriEndpoint.endsWith('/')) suriEndpoint = suriEndpoint.slice(0, -1)
    if (!suriPhone) suriPhone = '556992680811'

    let cleanToken = suriToken
    if (cleanToken.toLowerCase().startsWith('bearer ')) {
      cleanToken = cleanToken.slice(7).trim()
    }

    // Destinatário de teste controlado (o próprio número da instituição/integração)
    const testRecipient = '556992680811'
    const testMessageText =
      '🔔 Teste de ativação do canal WhatsApp Comunidade MudarCurso via Suri AI. Data: ' +
      new Date().toISOString()

    const parseJson = (res) => {
      try {
        return res.json
      } catch (_) {
        return { body: res.body }
      }
    }

    const steps = []
    let contactId = null
    let contactReadableError = ''

    // Etapa 2.1: Obter/criar contato via POST /api/contacts
    try {
      const cRes = $http.send({
        url: suriEndpoint + '/api/contacts',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: 'Bearer ' + cleanToken,
        },
        body: JSON.stringify({
          name: 'Comunidade MudarCurso Admin',
          phone: testRecipient,
          channelId: channelId,
          channelType: 1,
        }),
        timeout: 15,
      })
      const cData = parseJson(cRes)
      steps.push({
        step: 'import_contact',
        url: suriEndpoint + '/api/contacts',
        status: cRes.statusCode,
        response: cData,
      })

      if (cRes.statusCode >= 200 && cRes.statusCode < 300) {
        if (typeof cData === 'string') contactId = cData
        else if (cData && cData.data) {
          contactId = typeof cData.data === 'string' ? cData.data : cData.data.id || cData.data.Id
        } else if (cData && cData.id) {
          contactId = cData.id
        }
      } else {
        contactReadableError = JSON.stringify(cData).slice(0, 160)
      }
    } catch (cEx) {
      steps.push({
        step: 'import_contact',
        error: String(cEx),
      })
      contactReadableError = 'Exceção HTTP: ' + String(cEx)
    }

    // Etapa 2.2: Tentativas de envio seguindo a matriz exata do hook de broadcast / suri_integration
    const sendAttempts = []

    // 1. Webhook customizado configurado em extra_config
    if (customWebhookUrl) {
      sendAttempts.push({
        name: 'custom_webhook_configured',
        url: customWebhookUrl,
        noAuth: true,
        body: {
          phone: testRecipient,
          telefone: testRecipient,
          whatsapp: testRecipient,
          number: testRecipient,
          name: 'Comunidade MudarCurso Admin',
          nome: 'Comunidade MudarCurso Admin',
          message: testMessageText,
          mensagem: testMessageText,
          text: testMessageText,
          data: {
            customer: { phone: testRecipient, name: 'Comunidade MudarCurso Admin' },
            phone: testRecipient,
          },
          customer: { phone: testRecipient, name: 'Comunidade MudarCurso Admin' },
        },
      })
    }

    // 2. Se contactId retornado, tenta endpoints REST oficiais documentados
    if (contactId) {
      sendAttempts.push({
        name: 'contacts_contactId_message',
        url: suriEndpoint + '/api/contacts/' + encodeURIComponent(contactId) + '/message',
        noAuth: false,
        body: { type: 'text', text: testMessageText },
      })
      sendAttempts.push({
        name: 'messages_api_contactId',
        url: suriEndpoint + '/api/messages',
        noAuth: false,
        body: { contactId: contactId, type: 'text', text: testMessageText },
      })
    }

    // 3. Fallback clássico /flow/hook da Suri
    sendAttempts.push({
      name: 'flow_hook_all_paths',
      url: suriEndpoint + '/flow/hook?type=1000&channelId=' + encodeURIComponent(channelId),
      noAuth: true,
      body: {
        phone: testRecipient,
        telefone: testRecipient,
        whatsapp: testRecipient,
        number: testRecipient,
        name: 'Comunidade MudarCurso Admin',
        nome: 'Comunidade MudarCurso Admin',
        message: testMessageText,
        mensagem: testMessageText,
        text: testMessageText,
        data: {
          customer: { phone: testRecipient, name: 'Comunidade MudarCurso Admin' },
          phone: testRecipient,
        },
        customer: { phone: testRecipient, name: 'Comunidade MudarCurso Admin' },
      },
    })

    let sendSuccess = false
    let lastStatusCode = 0
    let lastResponse = null
    let lastUrl = ''
    let readableError = ''

    for (const attempt of sendAttempts) {
      try {
        const attemptHeaders = {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        }
        if (!attempt.noAuth) {
          attemptHeaders['Authorization'] = 'Bearer ' + cleanToken
        }

        const res = $http.send({
          url: attempt.url,
          method: 'POST',
          headers: attemptHeaders,
          body: JSON.stringify(attempt.body),
          timeout: 20,
        })

        const resData = parseJson(res)
        lastStatusCode = res.statusCode
        lastResponse = resData
        lastUrl = attempt.url

        steps.push({
          step: attempt.name,
          url: attempt.url,
          status: res.statusCode,
          response: resData,
        })

        if (res.statusCode >= 200 && res.statusCode < 300) {
          sendSuccess = true
          readableError = ''
          break
        } else {
          readableError =
            'HTTP ' +
            res.statusCode +
            ': ' +
            (typeof resData === 'string' ? resData : JSON.stringify(resData)).slice(0, 160)
        }
      } catch (attErr) {
        steps.push({
          step: attempt.name,
          url: attempt.url,
          error: String(attErr),
        })
        readableError = 'Exceção HTTP: ' + String(attErr)
      }
    }

    // Passo 3: Registrar em whatsapp_messages
    try {
      const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
      const logRec = new Record(msgCol)
      logRec.set('provider', 'suri')
      logRec.set('direction', 'outbound')
      logRec.set('sender', suriPhone)
      logRec.set('recipient', testRecipient)
      logRec.set('text', testMessageText)
      logRec.set('channel', 'WhatsApp')
      logRec.set('event_type', 'activation_test_0143')
      logRec.set('status', sendSuccess ? 'sent' : 'failed')
      logRec.set('raw_payload', {
        test_type: 'activation_test_0143',
        gate_active: true,
        contact_id: contactId,
        send_success: sendSuccess,
        status_code: lastStatusCode,
        last_url: lastUrl,
        readable_error: readableError,
        steps: steps,
        response: lastResponse,
      })
      app.save(logRec)
      console.log(
        '0143: Registro gravado em whatsapp_messages com status=' +
          (sendSuccess ? 'sent' : 'failed'),
      )
    } catch (msgErr) {
      console.warn('0143: Erro ao gravar registro em whatsapp_messages:', msgErr)
    }

    console.log(
      '0143: Concluído teste real Suri. Gate ligado=true. Sucesso=' +
        sendSuccess +
        ' StatusCode=' +
        lastStatusCode +
        ' ContactId=' +
        contactId +
        ' LastUrl=' +
        lastUrl,
    )
  },
  (app) => {
    // Down: reverte gate para false se necessário
    try {
      const flag = app.findFirstRecordByFilter('app_settings', 'key = {:key}', {
        key: 'comms_whatsapp_enabled',
      })
      if (flag) {
        flag.set('value_bool', false)
        app.save(flag)
      }
    } catch (_) {}
  },
)
