migrate(
  (app) => {
    // 0109: grava resumo por tentativa do teste 0105 com payload 100% ASCII curto
    // (0106/0108 falharam silenciosamente — provavelmente limite/parse de json).
    try {
      const rows = app
        .db()
        .newQuery(
          "SELECT raw_payload FROM whatsapp_messages WHERE event_type = 'real_send_test_0105' ORDER BY created DESC LIMIT 1",
        )
        .execute()
      let payloadText = 'SEM_REGISTRO_0105'
      for (const row of rows) {
        payloadText = String(row.getString('raw_payload') || 'SEM_VALOR')
      }
      if (payloadText.length > 100000) payloadText = payloadText.substring(0, 100000)

      const pairsRe = /"step":"([a-z0-9_]+)"[^}]{0,200}?"status":([0-9]+)/g
      const lines = []
      let m
      while ((m = pairsRe.exec(payloadText)) !== null) {
        lines.push(m[1] + '=' + m[2])
      }
      if (lines.length === 0) lines.push('SEM_PARES')

      let errText = ''
      const errIdx = payloadText.indexOf('stringToEscape')
      if (errIdx === -1) {
        const rIdx = payloadText.indexOf('readable_error')
        if (rIdx !== -1) errText = payloadText.substring(rIdx, rIdx + 200)
      } else {
        errText = payloadText.substring(Math.max(0, errIdx - 80), errIdx + 80)
      }
      // sanitiza: só ASCII imprimível
      errText = errText.replace(/[^ -~]/g, ' ').slice(0, 160)

      const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
      const out = new Record(msgCol)
      out.set('provider', 'suri')
      out.set('direction', 'outbound')
      out.set('sender', '556992680811')
      out.set('recipient', '5569992680811')
      out.set('text', ('RESUMO0109 ' + lines.join('|')).slice(0, 340))
      out.set('channel', 'WhatsApp')
      out.set('event_type', 'test_0109')
      out.set('status', 'tested')
      out.set('raw_payload', { s: lines.join('|'), e: errText })
      app.save(out)
      console.log('0109 RESUMO: ' + lines.join('|') + ' :: ' + errText)
    } catch (e) {
      console.warn('0109 falhou: ' + String(e))
    }
  },
  (app) => {},
)
