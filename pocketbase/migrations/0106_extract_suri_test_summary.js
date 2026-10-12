migrate(
  (app) => {
    // 0106: extrai um RESUMO compacto do teste 0105 (o raw_payload completo estoura
    // o limite de exibição da consulta). Grava um novo registro com payload pequeno:
    // lista "endpoint=status" por tentativa + o texto de erro integral (≤600 chars).
    try {
      const recs = app.findRecordsByFilter(
        'whatsapp_messages',
        "event_type = 'real_send_test_0105'",
        '-created',
        1,
        0,
      )
      if (recs && recs.length > 0) {
        let raw = recs[0].get('raw_payload')
        if (typeof raw === 'string') {
          try {
            raw = JSON.parse(raw)
          } catch (_) {
            raw = {}
          }
        }
        raw = raw || {}
        const steps = raw.steps || []
        const lines = []
        for (const s of steps) {
          if (s && s.step) {
            lines.push(s.step + '=' + (s.status !== undefined ? s.status : 'ERR'))
          }
        }
        const errText = String(raw.readable_error || '').slice(0, 600)
        const msgCol = app.findCollectionByNameOrId('whatsapp_messages')
        const out = new Record(msgCol)
        out.set('provider', 'suri')
        out.set('direction', 'outbound')
        out.set('sender', '556992680811')
        out.set('recipient', '5569992680811')
        out.set('text', 'Resumo 0105: ' + lines.join(' | '))
        out.set('channel', 'WhatsApp')
        out.set('event_type', 'real_send_test_0106_summary')
        out.set('status', 'tested')
        out.set('raw_payload', { statuses: lines.join('|'), error: errText })
        app.save(out)
        console.log('0106 RESUMO 0105: ' + lines.join(' | ') + ' :: ' + errText)
      }
    } catch (e) {
      console.warn('0106 falhou: ' + String(e))
    }
  },
  (app) => {},
)
