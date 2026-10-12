migrate(
  (app) => {
    // 0099: TESTE REAL de envio WhatsApp via fluxo oficial da Suri AI
    // (1) POST /api/contacts -> contactId; (2) envio por contactId; fallback /flow/hook.
    // Espelha exatamente a lógica nova do hook /backend/v1/suri/send.
    const targetPhone = '556992680811'
    const testMsg =
      '👋 Teste real do Portal Comunidade MudarCurso via fluxo oficial Suri AI (contatos + envio).'

    let token = ''
    let endpoint = ''
    let channelId = 'wp464492136747879'
    try {
      const rec = app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (rec) {
        token = (rec.getString('token') || '').trim()
        endpoint = (rec.getString('endpoint') || '').trim()
        const extra = JSON.parse(rec.getString('extra_config') || '{}')
        if (extra && extra.channel_id) channelId = extra.channel_id
      }
    } catch (_) {}
    if (!endpoint) endpoint = 'https://cb11960664.api.suri.ai'
    while (endpoint.endsWith('/')) endpoint = endpoint.slice(0, -1)
    if (token.toLowerCase().startsWith('bearer ')) token = token.slice(7).trim()

    const steps = []
    let contactId = null
    let sendSuccess = false
    let lastStatusCode = 0
    let lastResponse = null
    let readableError = ''

    function parseRes(res) {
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
      if (strData.includes('131026') || strData.toLowerCase().includes('not a valid whatsapp')) {
        return 'O número informado não possui WhatsApp ativo.'
      }
      if (data.error && typeof data.error === 'string') return data.error
      if (data.message && typeof data.message === 'string') return data.message
      return 'Código HTTP ' + status + ': ' + strData.slice(0, 160)
    }

    // ETAPA 1: obter/criar contato
    try {
      const cRes = $http.send({
        url: endpoint + '/api/contacts',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify({
          name: 'Portal MudarCurso',
          phone: targetPhone,
          channelId: channelId,
          channelType: 1,
        }),
        timeout: 15,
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

    // ETAPA 2: envio por contactId
    const attempts = []
    if (contactId) {
      const cid = encodeURIComponent(contactId)
      attempts.push({
        name: 'contacts_contactId_message',
        url: endpoint + '/api/contacts/' + cid + '/message',
        body: { text: testMsg, message: testMsg },
      })
      attempts.push({
        name: 'contacts_contactId_messages',
        url: endpoint + '/api/contacts/' + cid + '/messages',
        body: { text: testMsg, message: testMsg },
      })
      attempts.push({
        name: 'contacts_contactId_text',
        url: endpoint + '/api/contacts/' + cid + '/text',
        body: { text: testMsg },
      })
    }
    attempts.push({
      name: 'flow_hook_structured',
      url: endpoint + '/flow/hook?type=1000&channelId=' + encodeURIComponent(channelId),
      body: {
        phone: targetPhone,
        telefone: targetPhone,
        message: testMsg,
        mensagem: testMsg,
        data: { customer: { phone: targetPhone, name: 'Portal MudarCurso' } },
      },
    })

    for (const a of attempts) {
      try {
        const res = $http.send({
          url: a.url,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: 'Bearer ' + token,
          },
          body: JSON.stringify(a.body),
          timeout: 20,
        })
        const data = parseRes(res)
        lastStatusCode = res.statusCode
        lastResponse = data
        steps.push({ step: a.name, url: a.url, status: res.statusCode, response: data })
        if (res.statusCode >= 200 && res.statusCode < 300) {
          sendSuccess = true
          break
        } else {
          readableError = extractHumanError(data, res.statusCode)
        }
      } catch (aErr) {
        steps.push({ step: a.name, error: String(aErr) })
        readableError = 'Erro de requisição: ' + String(aErr)
      }
    }

    try {
      const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
      const rec = new Record(msgCol)
      rec.set('provider', 'suri')
      rec.set('direction', 'outbound')
      rec.set('sender', targetPhone)
      rec.set('recipient', targetPhone)
      rec.set('text', testMsg)
      rec.set('channel', 'WhatsApp')
      rec.set('event_type', 'real_send_test_0099')
      rec.set('status', sendSuccess ? 'sent' : 'failed')
      rec.set('raw_payload', {
        contact_id: contactId,
        status_code: lastStatusCode,
        readable_error: readableError,
        steps: steps,
        response: lastResponse,
      })
      app.save(rec)
    } catch (logErr) {
      console.warn('0099: falha ao gravar log de teste:', logErr)
    }

    console.log(
      '0099 TESTE REAL SURI: success=' +
        sendSuccess +
        ' contactId=' +
        contactId +
        ' status=' +
        lastStatusCode +
        ' error=' +
        readableError,
    )
  },
  (app) => {},
)
