migrate(
  (app) => {
    // 0092: Testar endpoints /api/message, /api/user, /api/users e ver estrutura de retorno
    const endpoint = 'https://cb11960664.api.suri.ai'
    const token = 'a806a8f7-2383-4f87-9922-5eda2810f1a5'
    const cleanPhone = '556992680811'
    const testMsg =
      '✅ Teste de conexão do Portal Comunidade MudarCurso — integração Suri AI funcionando!'

    const tests = [
      {
        name: 'GET /api/users',
        url: endpoint + '/api/users',
        method: 'GET',
        body: null,
      },
      {
        name: 'GET /api/user?phone=' + cleanPhone,
        url: endpoint + '/api/user?phone=' + cleanPhone,
        method: 'GET',
        body: null,
      },
      {
        name: 'POST /api/message',
        url: endpoint + '/api/message',
        method: 'POST',
        body: {
          phone: cleanPhone,
          message: testMsg,
          text: testMsg,
        },
      },
      {
        name: 'POST /api/v1/message',
        url: endpoint + '/api/v1/message',
        method: 'POST',
        body: {
          phone: cleanPhone,
          message: testMsg,
        },
      },
    ]

    const testResults = []
    let sentSuccess = false

    for (const t of tests) {
      try {
        const req = {
          url: t.url,
          method: t.method,
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: 'Bearer ' + token,
          },
          timeout: 15,
        }
        if (t.body) req.body = JSON.stringify(t.body)
        const res = $http.send(req)
        let bodyParsed = null
        try {
          bodyParsed = res.json
        } catch (_) {
          bodyParsed = res.body
        }
        testResults.push({
          name: t.name,
          status: res.statusCode,
          data: bodyParsed,
        })
        if (t.method === 'POST' && res.statusCode >= 200 && res.statusCode < 300) {
          sentSuccess = true
        }
      } catch (err) {
        testResults.push({
          name: t.name,
          status: 0,
          error: String(err),
        })
      }
    }

    // Grava em whatsapp_messages
    try {
      const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
      const rec = new Record(msgCol)
      rec.set('provider', 'suri')
      rec.set('direction', 'outbound')
      rec.set('sender', cleanPhone)
      rec.set('recipient', cleanPhone)
      rec.set('text', testMsg)
      rec.set('channel', 'WhatsApp')
      rec.set('event_type', 'api_discovery')
      rec.set('status', sentSuccess ? 'sent' : 'failed')
      rec.set('raw_payload', testResults)
      app.save(rec)
    } catch (_) {}
  },
  (app) => {},
)
