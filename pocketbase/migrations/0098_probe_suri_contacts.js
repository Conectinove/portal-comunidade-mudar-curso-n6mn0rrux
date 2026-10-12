migrate(
  (app) => {
    // 0098: Discovery de endpoints da Suri (canais, contatos e mensagens)
    const endpoint = 'https://cb11960664.api.suri.ai'
    const token = 'a806a8f7-2383-4f87-9922-5eda2810f1a5'
    const channelId = 'wp464492136747879'
    const targetPhone = '556992680811'
    const testMsg = '👋 Olá! Teste do Portal Comunidade MudarCurso via Suri AI!'

    const probes = [
      { name: 'GET /api/channels', method: 'GET', url: endpoint + '/api/channels' },
      { name: 'GET /api/contacts', method: 'GET', url: endpoint + '/api/contacts' },
      {
        name: 'GET /api/contacts?phone=' + targetPhone,
        method: 'GET',
        url: endpoint + '/api/contacts?phone=' + targetPhone,
      },
      {
        name: 'POST /api/contacts (import)',
        method: 'POST',
        url: endpoint + '/api/contacts',
        body: {
          name: 'Comunidade MudarCurso Teste',
          phone: targetPhone,
          channelId: channelId,
          channelType: 1,
          gender: 0,
        },
      },
    ]

    const probeResults = []
    let contactId = null

    for (const p of probes) {
      try {
        const req = {
          url: p.url,
          method: p.method,
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: 'Bearer ' + token,
          },
          timeout: 15,
        }
        if (p.body) req.body = JSON.stringify(p.body)
        const res = $http.send(req)
        let bodyParsed = null
        try {
          bodyParsed = res.json
        } catch (_) {
          bodyParsed = res.body
        }
        probeResults.push({
          name: p.name,
          status: res.statusCode,
          data: bodyParsed,
        })

        // Se retornou data no import ou contacts
        if (p.name.includes('import') && res.statusCode >= 200 && res.statusCode < 300) {
          if (bodyParsed && bodyParsed.data) {
            contactId = typeof bodyParsed.data === 'string' ? bodyParsed.data : bodyParsed.data.id
          }
        } else if (p.name === 'GET /api/contacts' && bodyParsed && Array.isArray(bodyParsed.data)) {
          const found = bodyParsed.data.find(
            (c) => c && (c.phone === targetPhone || String(c.id).includes(targetPhone)),
          )
          if (found) {
            contactId = found.id
          }
        }
      } catch (err) {
        probeResults.push({
          name: p.name,
          status: 0,
          error: String(err),
        })
      }
    }

    // Agora testamos candidatos para "Enviar mensagem":
    // 1) Se achamos contactId, testamos /api/messages ou /api/contacts/:id/messages ou /api/contacts/:id/message
    const candidateContactId = contactId || 'wpcb11960664:556992680811'
    const msgCandidates = [
      {
        name: 'POST /api/contacts/' + encodeURIComponent(candidateContactId) + '/message',
        url: endpoint + '/api/contacts/' + encodeURIComponent(candidateContactId) + '/message',
        method: 'POST',
        body: { text: testMsg, message: testMsg },
      },
      {
        name: 'POST /api/contacts/' + encodeURIComponent(candidateContactId) + '/messages',
        url: endpoint + '/api/contacts/' + encodeURIComponent(candidateContactId) + '/messages',
        method: 'POST',
        body: { text: testMsg, message: testMsg },
      },
      {
        name: 'POST /api/contacts/' + encodeURIComponent(candidateContactId) + '/sendmessage',
        url: endpoint + '/api/contacts/' + encodeURIComponent(candidateContactId) + '/sendmessage',
        method: 'POST',
        body: { text: testMsg, message: testMsg },
      },
      {
        name: 'POST /api/contacts/sendmessage',
        url: endpoint + '/api/contacts/sendmessage',
        method: 'POST',
        body: { contactId: candidateContactId, text: testMsg, message: testMsg },
      },
      {
        name: 'POST /api/messages/send',
        url: endpoint + '/api/messages/send',
        method: 'POST',
        body: {
          contactId: candidateContactId,
          phone: targetPhone,
          text: testMsg,
          message: testMsg,
        },
      },
      {
        name: 'POST /api/messages (with contactId)',
        url: endpoint + '/api/messages',
        method: 'POST',
        body: {
          contactId: candidateContactId,
          phone: targetPhone,
          text: testMsg,
          message: testMsg,
        },
      },
      {
        name: 'POST /api/contacts/' + encodeURIComponent(candidateContactId) + '/text',
        url: endpoint + '/api/contacts/' + encodeURIComponent(candidateContactId) + '/text',
        method: 'POST',
        body: { text: testMsg },
      },
    ]

    for (const mc of msgCandidates) {
      try {
        const res = $http.send({
          url: mc.url,
          method: mc.method,
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: 'Bearer ' + token,
          },
          body: JSON.stringify(mc.body),
          timeout: 15,
        })
        let bodyParsed = null
        try {
          bodyParsed = res.json
        } catch (_) {
          bodyParsed = res.body
        }
        probeResults.push({
          name: mc.name,
          status: res.statusCode,
          data: bodyParsed,
        })
      } catch (err) {
        probeResults.push({
          name: mc.name,
          status: 0,
          error: String(err),
        })
      }
    }

    try {
      const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
      const rec = new Record(msgCol)
      rec.set('provider', 'suri')
      rec.set('direction', 'outbound')
      rec.set('sender', targetPhone)
      rec.set('recipient', targetPhone)
      rec.set('text', 'Probe de endpoints Suri 0098: contactId=' + String(contactId))
      rec.set('channel', 'WhatsApp')
      rec.set('event_type', 'probe_0098')
      rec.set('status', 'tested')
      rec.set('raw_payload', probeResults)
      app.save(rec)
    } catch (_) {}
  },
  (app) => {},
)
