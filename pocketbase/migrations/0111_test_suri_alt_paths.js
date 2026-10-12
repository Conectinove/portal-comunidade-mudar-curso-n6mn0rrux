migrate(
  (app) => {
    // 0111: varre PATHS alternativos do endpoint "Enviar mensagem" (a1 de 0110 deu
    // 404 → o path /api/contacts/{id}/message NÃO existe nesta instância).
    const targetPhone = '5569992680811'
    const testMsg = 'Teste 0111 portal MudarCurso via Suri.'
    let token = ''
    let endpoint = 'https://cb11960664.api.suri.ai'
    let channelId = 'wp464492136747879'
    try {
      const rec = app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (rec) {
        token = (rec.getString('token') || '').trim()
        const ep = (rec.getString('endpoint') || '').trim()
        if (ep) endpoint = ep
        const extra = JSON.parse(rec.getString('extra_config') || '{}') || {}
        if (extra.channel_id) channelId = extra.channel_id
      }
    } catch (_) {}
    while (endpoint.endsWith('/')) endpoint = endpoint.slice(0, -1)
    if (token.toLowerCase().startsWith('bearer ')) token = token.slice(7).trim()

    const cid = encodeURIComponent('wp464492136747879:5569992680811')
    const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
    function logAttempt(name, status, body) {
      try {
        const out = new Record(msgCol)
        out.set('provider', 'suri')
        out.set('direction', 'outbound')
        out.set('sender', '556992680811')
        out.set('recipient', targetPhone)
        out.set(
          'text',
          (name + ' st=' + status + ' ' + String(body)).replace(/[^ -~]/g, ' ').slice(0, 340),
        )
        out.set('channel', 'WhatsApp')
        out.set('event_type', 'test_0111_' + name)
        out.set('status', status >= 200 && status < 300 ? 'sent' : 'failed')
        out.set('raw_payload', { st: status })
        app.save(out)
      } catch (_) {}
    }

    const attempts = [
      { n: 'b1', u: endpoint + '/api/messages/' + cid, b: { text: testMsg } },
      { n: 'b2', u: endpoint + '/api/message/' + cid, b: { text: testMsg } },
      {
        n: 'b3',
        u: endpoint + '/api/contacts/' + cid + '/messages',
        b: { messages: [{ type: 'text', text: testMsg }] },
      },
      { n: 'b4', u: endpoint + '/api/contacts/' + cid + '/send', b: { text: testMsg } },
      {
        n: 'b5',
        u: endpoint + '/api/sendmessage',
        b: { contactId: 'wp464492136747879:5569992680811', text: testMsg },
      },
      {
        n: 'b6',
        u: endpoint + '/api/send',
        b: { contactId: 'wp464492136747879:5569992680811', text: testMsg },
      },
      {
        n: 'b7',
        u: endpoint + '/api/whatsapp/send',
        b: { contactId: 'wp464492136747879:5569992680811', text: testMsg },
      },
      {
        n: 'b8',
        u: endpoint + '/api/v1/messages',
        b: { contactId: 'wp464492136747879:5569992680811', text: testMsg },
      },
      {
        n: 'b9',
        u: endpoint + '/api/contacts/' + cid + '/message',
        b: { type: 'text', text: testMsg },
        noAuth: true,
      },
    ]

    for (const a of attempts) {
      try {
        const h = { 'Content-Type': 'application/json', Accept: 'application/json' }
        if (!a.noAuth) h['Authorization'] = 'Bearer ' + token
        const res = $http.send({
          url: a.u,
          method: 'POST',
          headers: h,
          body: JSON.stringify(a.b),
          timeout: 10,
        })
        const data = (() => {
          try {
            return res.json
          } catch (_) {
            return { body: res.body }
          }
        })()
        logAttempt(a.n, res.statusCode, JSON.stringify(data).slice(0, 250))
      } catch (aErr) {
        logAttempt(a.n + '_err', 0, String(aErr).slice(0, 200))
      }
    }
  },
  (app) => {},
)
