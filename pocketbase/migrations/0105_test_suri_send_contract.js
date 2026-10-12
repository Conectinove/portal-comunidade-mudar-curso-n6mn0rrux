migrate(
  (app) => {
    // 0105: Teste REAL de envio + sonda do contrato "Enviar mensagem" da Suri
    // (Postman collection "Suri" UUxz9mt5, âncora 31654c0c-ccd2-4252-871d-ef2180ab6ed7).
    // Objetivo: descobrir o PATH + payload exato e disparar para 5569992680811.
    const targetPhone = '5569992680811'
    const testMsg = '👋 Teste 0105 do Portal Comunidade MudarCurso via Suri AI.'

    let token = ''
    let endpoint = ''
    let channelId = 'wp464492136747879'
    let customWebhookUrl = ''
    try {
      const rec = app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (rec) {
        token = (rec.getString('token') || '').trim()
        endpoint = (rec.getString('endpoint') || '').trim()
        const extra = JSON.parse(rec.getString('extra_config') || '{}') || {}
        if (extra.channel_id) channelId = extra.channel_id
        if (extra.custom_webhook_url) customWebhookUrl = String(extra.custom_webhook_url).trim()
      }
    } catch (_) {}
    if (!endpoint) endpoint = 'https://cb11960664.api.suri.ai'
    while (endpoint.endsWith('/')) endpoint = endpoint.slice(0, -1)
    if (token.toLowerCase().startsWith('bearer ')) token = token.slice(7).trim()

    const steps = []
    function parseRes(res) {
      try {
        return res.json
      } catch (_) {
        return { body: res.body }
      }
    }

    const authH = () => ({
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: 'Bearer ' + token,
    })

    // ETAPA 1: obter/criar contato
    let contactId = null
    let contactShape = null
    try {
      const cRes = $http.send({
        url: endpoint + '/api/contacts',
        method: 'POST',
        headers: authH(),
        body: JSON.stringify({
          name: 'Portal MudarCurso',
          phone: targetPhone,
          channelId: channelId,
          channelType: 1,
        }),
        timeout: 12,
      })
      const cData = parseRes(cRes)
      steps.push({ step: 'import_contact', status: cRes.statusCode, data: cData })
      if (cRes.statusCode >= 200 && cRes.statusCode < 300) {
        if (typeof cData === 'string') contactId = cData
        else if (cData && cData.data)
          contactId = typeof cData.data === 'string' ? cData.data : cData.data.id || cData.data.Id
        else if (cData && cData.id) contactId = cData.id
      }
    } catch (cErr) {
      steps.push({ step: 'import_contact', error: String(cErr) })
    }

    // 1b: inspecionar o formato do contato criado (pode revelar campos exigidos no envio)
    if (contactId) {
      try {
        const gRes = $http.send({
          url: endpoint + '/api/contacts/' + encodeURIComponent(contactId),
          method: 'GET',
          headers: { Accept: 'application/json', Authorization: 'Bearer ' + token },
          timeout: 12,
        })
        contactShape = parseRes(gRes)
        steps.push({ step: 'get_contact', status: gRes.statusCode, data: contactShape })
      } catch (gErr) {
        steps.push({ step: 'get_contact', error: String(gErr) })
      }
    }

    // ETAPA 2: matriz de contratos plausíveis para o "Enviar mensagem"
    const cid = contactId ? encodeURIComponent(contactId) : null
    const attempts = []
    if (cid) {
      attempts.push({
        name: 'm1_c_message_type_text',
        url: endpoint + '/api/contacts/' + cid + '/message',
        body: { type: 'text', text: testMsg },
      })
      attempts.push({
        name: 'm2_c_message_text_only',
        url: endpoint + '/api/contacts/' + cid + '/message',
        body: { text: testMsg },
      })
      attempts.push({
        name: 'm3_c_message_message_field',
        url: endpoint + '/api/contacts/' + cid + '/message',
        body: { message: testMsg },
      })
      attempts.push({
        name: 'm4_c_message_type_1',
        url: endpoint + '/api/contacts/' + cid + '/message',
        body: { type: 1, text: testMsg },
      })
      attempts.push({
        name: 'm5_c_messages_array',
        url: endpoint + '/api/contacts/' + cid + '/messages',
        body: { messages: [{ type: 'text', text: testMsg }] },
      })
      attempts.push({
        name: 'm6_api_messages_type_text',
        url: endpoint + '/api/messages',
        body: { contactId: contactId, type: 'text', text: testMsg },
      })
      attempts.push({
        name: 'm7_api_messages_message_type1',
        url: endpoint + '/api/messages',
        body: { contactId: contactId, message: testMsg, type: 1 },
      })
      attempts.push({
        name: 'm8_api_message_singular',
        url: endpoint + '/api/message',
        body: { contactId: contactId, text: testMsg },
      })
      attempts.push({
        name: 'm9_c_send',
        url: endpoint + '/api/contacts/' + cid + '/send',
        body: { text: testMsg },
      })
      attempts.push({
        name: 'm10_messages_send',
        url: endpoint + '/api/messages/send',
        body: { contactId: contactId, text: testMsg },
      })
      attempts.push({
        name: 'm11_c_message_phone_text',
        url: endpoint + '/api/contacts/' + cid + '/message',
        body: { phone: targetPhone, text: testMsg },
      })
      attempts.push({
        name: 'm12_c_message_channelid_text',
        url: endpoint + '/api/contacts/' + cid + '/message',
        body: { channelId: channelId, text: testMsg },
      })
    }
    // Fallback documentado: webhook customizado de fluxo (URL inteira, se configurada)
    if (customWebhookUrl) {
      attempts.push({
        name: 'w0_custom_webhook_url',
        url: customWebhookUrl,
        noAuth: true,
        body: {
          phone: targetPhone,
          telefone: targetPhone,
          whatsapp: targetPhone,
          number: targetPhone,
          name: 'Portal MudarCurso',
          message: testMsg,
          mensagem: testMsg,
          data: { customer: { phone: targetPhone, name: 'Portal MudarCurso' }, phone: targetPhone },
          customer: { phone: targetPhone, name: 'Portal MudarCurso' },
        },
      })
    }
    attempts.push({
      name: 'w1_flow_hook_all_paths',
      url: endpoint + '/flow/hook?type=1000&channelId=' + encodeURIComponent(channelId),
      noAuth: true,
      body: {
        phone: targetPhone,
        telefone: targetPhone,
        whatsapp: targetPhone,
        number: targetPhone,
        name: 'Portal MudarCurso',
        message: testMsg,
        mensagem: testMsg,
        data: { customer: { phone: targetPhone, name: 'Portal MudarCurso' }, phone: targetPhone },
        customer: { phone: targetPhone, name: 'Portal MudarCurso' },
      },
    })

    let sendSuccess = false
    let lastStatusCode = 0
    let lastResponse = null
    let lastUrl = ''
    let readableError = ''
    for (const a of attempts) {
      try {
        const headers = a.noAuth
          ? { 'Content-Type': 'application/json', Accept: 'application/json' }
          : authH()
        const res = $http.send({
          url: a.url,
          method: 'POST',
          headers: headers,
          body: JSON.stringify(a.body),
          timeout: 10,
        })
        const data = parseRes(res)
        lastStatusCode = res.statusCode
        lastResponse = data
        lastUrl = a.url
        steps.push({ step: a.name, url: a.url, status: res.statusCode, response: data })
        if (res.statusCode >= 200 && res.statusCode < 300) {
          sendSuccess = true
          break
        } else {
          readableError = JSON.stringify(data).slice(0, 200)
        }
      } catch (aErr) {
        steps.push({ step: a.name, url: a.url, error: String(aErr) })
        readableError = 'Erro de requisição: ' + String(aErr)
      }
    }

    try {
      const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
      const rec = new Record(msgCol)
      rec.set('provider', 'suri')
      rec.set('direction', 'outbound')
      rec.set('sender', '556992680811')
      rec.set('recipient', targetPhone)
      rec.set('text', testMsg)
      rec.set('channel', 'WhatsApp')
      rec.set('event_type', 'real_send_test_0105')
      rec.set('status', sendSuccess ? 'sent' : 'failed')
      rec.set('raw_payload', {
        contact_id: contactId,
        status_code: lastStatusCode,
        last_url: lastUrl,
        readable_error: readableError,
        response: lastResponse,
        steps: steps,
        used_custom_webhook: Boolean(customWebhookUrl),
      })
      app.save(rec)
    } catch (logErr) {
      console.warn('0105: falha ao gravar log de teste:', logErr)
    }

    console.log(
      '0105 TESTE REAL SURI: success=' +
        sendSuccess +
        ' contactId=' +
        contactId +
        ' status=' +
        lastStatusCode +
        ' lastUrl=' +
        lastUrl +
        ' error=' +
        readableError,
    )
  },
  (app) => {},
)
