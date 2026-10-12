migrate(
  (app) => {
    // 0092: Testar disparo via Flow webhook da Suri (conforme manual oficial)
    const endpoint = 'https://cb11960664.api.suri.ai'
    const channelId = 'wp464492136747879'
    const targetPhone = '556992680811'
    const testMsg =
      '✅ Teste de conexão do Portal Comunidade MudarCurso — integração Suri AI funcionando!'

    const flowEndpoints = [
      {
        url: `${endpoint}/flow/hook?type=1000&channelId=${channelId}`,
        body: {
          phone: targetPhone,
          telefone: targetPhone,
          message: testMsg,
          mensagem: testMsg,
          customer: { phone: targetPhone, name: 'Admin Comunidade' },
        },
      },
      {
        url: `${endpoint}/api/flow/hook?type=1000&channelId=${channelId}`,
        body: {
          phone: targetPhone,
          telefone: targetPhone,
          message: testMsg,
        },
      },
    ]

    const flowResults = []
    let flowSuccess = false

    for (const f of flowEndpoints) {
      try {
        const res = $http.send({
          url: f.url,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(f.body),
          timeout: 15,
        })
        let bodyParsed = null
        try {
          bodyParsed = res.json
        } catch (_) {
          bodyParsed = res.body
        }
        flowResults.push({
          url: f.url,
          status: res.statusCode,
          data: bodyParsed,
        })
        if (res.statusCode >= 200 && res.statusCode < 300) {
          flowSuccess = true
          break
        }
      } catch (err) {
        flowResults.push({
          url: f.url,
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
      rec.set('text', testMsg)
      rec.set('channel', 'WhatsApp')
      rec.set('event_type', 'flow_hook_test')
      rec.set('status', flowSuccess ? 'sent' : 'tested')
      rec.set('raw_payload', flowResults)
      app.save(rec)
    } catch (_) {}
  },
  (app) => {},
)
