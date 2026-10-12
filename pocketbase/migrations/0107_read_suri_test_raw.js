migrate(
  (app) => {
    // 0107: lê o registro 0105 com query SQL direta (o getter de json falhou em 0106)
    // e grava um resumo legível por tentativa + erro integral.
    try {
      const rows = app
        .db()
        .newQuery(
          "SELECT raw_payload FROM whatsapp_messages WHERE event_type = 'real_send_test_0105' ORDER BY created DESC LIMIT 1",
        )
        .execute()
      let payloadText = ''
      for (const row of rows) {
        payloadText = row.getString('raw_payload') || ''
      }
      if (!payloadText) {
        console.log('0107: registro 0105 não encontrado')
        return
      }
      // O campo json vem como texto JSON — extrai os pares "step":"...","status":N
      // e o readable_error com regex (sem depender de parser completo).
      const stepRe = /\{[^{}]*?"step":"([^"]+)"[^{}]*?"status":([0-9]+)[^{}]*?\}/g
      const lines = []
      let m
      while ((m = stepRe.exec(payloadText)) !== null) {
        lines.push(m[1] + '=' + m[2])
      }
      if (lines.length === 0) {
        const nameRe = /"step":"([a-z0-9_]+)"/g
        while ((m = nameRe.exec(payloadText)) !== null) lines.push(m[1])
      }
      let errText = ''
      const errMatch = payloadText.match(/"readable_error":"([\s\S]*?)","(?:steps|response)/)
      if (errMatch) errText = errMatch[1].slice(0, 600)

      const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
      const out = new Record(msgCol)
      out.set('provider', 'suri')
      out.set('direction', 'outbound')
      out.set('sender', '556992680811')
      out.set('recipient', '5569992680811')
      out.set('text', 'Resumo 0107: ' + lines.join(' | ').slice(0, 400))
      out.set('channel', 'WhatsApp')
      out.set('event_type', 'real_send_test_0107_summary')
      out.set('status', 'tested')
      out.set('raw_payload', { statuses: lines.join('|'), error: errText })
      app.save(out)
      console.log('0107 RESUMO: ' + lines.join(' | ') + ' :: ' + errText)
    } catch (e) {
      console.warn('0107 falhou: ' + String(e))
    }
  },
  (app) => {},
)
