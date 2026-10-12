migrate(
  (app) => {
    // 0110: reexecuta a MATRIZ de envio (mesma de 0105), agora gravando UM REGISTRO
    // POR TENTATIVA em whatsapp_messages (text curto ASCII: nome=status:trecho).
    const targetPhone = '5569992680811'
    const testMsg = 'Teste 0110 portal MudarCurso via Suri.'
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
        out.set('event_type', 'test_0110_' + name)
        out.set('status', status >= 200 && status < 300 ? 'sent' : 'failed')
        out.set('raw_payload', { st: status })
        app.save(out)
      } catch (_) {}
    }

    // 1) contato
    let contactId = null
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
        timeout: 12,
      })
      const cData = (() => {
        try {
          return cRes.json
        } catch (_) {
          return { body: cRes.body }
        }
      })()
      logAttempt('contact', cRes.statusCode, JSON.stringify(cData).slice(0, 250))
      if (cRes.statusCode >= 200 && cRes.statusCode < 300) {
        if (typeof cData === 'string') contactId = cData
        else if (cData && cData.data)
          contactId = typeof cData.data === 'string' ? cData.data : cData.data.id || cData.data.Id
        else if (cData && cData.id) contactId = cData.id
      }
    } catch (cErr) {
      logAttempt('contact_err', 0, String(cErr).slice(0, 200))
    }

    const attempts = []
    const cid = contactId ? encodeURIComponent(contactId) : null
    if (cid) {
      attempts.push({
        n: 'a1',
        u: endpoint + '/api/contacts/' + cid + '/message',
        b: { type: 'text', text: testMsg },
      })
      attempts.push({
        n: 'a2',
        u: endpoint + '/api/contacts/' + cid + '/message',
        b: { text: testMsg },
      })
      attempts.push({
        n: 'a3',
        u: endpoint + '/api/contacts/' + cid + '/message',
        b: { message: testMsg },
      })
      attempts.push({
        n: 'a4',
        u: endpoint + '/api/contacts/' + cid + '/message',
        b: { type: 1, text: testMsg },
      })
      attempts.push({
        n: 'a5',
        u: endpoint + '/api/messages',
        b: { contactId: contactId, type: 'text', text: testMsg },
      })
      attempts.push({
        n: 'a6',
        u: endpoint + '/api/contacts/' + cid + '/text',
        b: { text: testMsg },
      })
    }
    attempts.push({
      n: 'f1',
      u: endpoint + '/flow/hook?type=1000&channelId=' + encodeURIComponent(channelId),
      b: {
        phone: targetPhone,
        telefone: targetPhone,
        message: testMsg,
        data: { customer: { phone: targetPhone, name: 'Portal MudarCurso' }, phone: targetPhone },
        customer: { phone: targetPhone, name: 'Portal MudarCurso' },
      },
    })

    for (const a of attempts) {
      try {
        const res = $http.send({
          url: a.u,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            Authorization: 'Bearer ' + token,
          },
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
