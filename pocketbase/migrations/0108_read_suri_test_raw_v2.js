migrate(
  (app) => {
    // 0108: extrai os pares step/status do teste 0105 usando REGEX no texto cru
    // (get de campo json não devolve valor parseável na JSVM desta instância).
    try {
      const rows = app
        .db()
        .newQuery(
          "SELECT raw_payload FROM whatsapp_messages WHERE event_type = 'real_send_test_0105' ORDER BY created DESC LIMIT 1",
        )
        .execute()
      let payloadText = ''
      for (const row of rows) {
        payloadText = String(row.getString('raw_payload') || '')
      }
      if (!payloadText) {
        payloadText = 'SEM_REGISTRO_0105'
      }

      // Pares "step":"nome","status":NN (ordem dos campos no JSON gravado)
      const pairsRe = /"step":"([a-z0-9_]+)","url":"([^"]*)","status":([0-9]+)/g
      const lines = []
      let m
      while ((m = pairsRe.exec(payloadText)) !== null) {
        const shortUrl = String(m[2]).replace('https://cb11960664.api.suri.ai', '')
        lines.push(m[1] + '=' + m[3])
      }
      if (lines.length === 0) {
        const nameRe = /"step":"([a-z0-9_]+)"/g
        while ((m = nameRe.exec(payloadText)) !== null) lines.push(m[1] + '?')
      }

      // readable_error integral (até 600 chars) — pega do fim do campo
      let errText = ''
      const errIdx = payloadText.indexOf('"readable_error":"')
      if (errIdx !== -1) {
        errText = payloadText.substring(errIdx + 18, errIdx + 618)
      }

      const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
      const out = new Record(msgCol)
      out.set('provider', 'suri')
      out.set('direction', 'outbound')
      out.set('sender', '556992680811')
      out.set('recipient', '5569992680811')
      out.set('text', 'Resumo 0108: ' + lines.join(' | ').slice(0, 350))
      out.set('channel', 'WhatsApp')
      out.set('event_type', 'real_send_test_0108_summary')
      out.set('status', 'tested')
      out.set('raw_payload', { statuses: lines.join('|'), error: errText })
      app.save(out)
      console.log('0108 RESUMO: ' + lines.join(' | ') + ' :: ' + errText)
    } catch (e) {
      console.warn('0108 falhou: ' + String(e))
    }
  },
  (app) => {},
)
