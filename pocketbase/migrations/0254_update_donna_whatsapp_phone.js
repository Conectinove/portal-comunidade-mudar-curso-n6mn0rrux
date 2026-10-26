migrate(
  (app) => {
    // 1. Atualizar sender_phone em whatsapp_config de forma idempotente
    try {
      const records = app.findRecordsByFilter('whatsapp_config', 'key = "sender_phone"')
      for (const rec of records) {
        const val = rec.getString('value')
        if (val.includes('92686170')) {
          rec.set('value', '+556992680811')
          app.save(rec)
        }
      }
    } catch (_) {}

    // 2. Atualizar qualquer outro registro em whatsapp_config que tenha o número antigo
    try {
      const allWaConfig = app.findRecordsByFilter('whatsapp_config', 'value ~ "92686170"')
      for (const rec of allWaConfig) {
        let val = rec.getString('value')
        val = val.replace(/\+?55\s?69\s?9?9268-?6170/g, '+556992680811')
        val = val.replace(/69992686170/g, '556992680811')
        val = val.replace(/556992686170/g, '556992680811')
        rec.set('value', val)
        app.save(rec)
      }
    } catch (_) {}

    // 3. Atualizar integrations_settings (caso haja ocorrência remanescente)
    try {
      const integrations = app.findRecordsByFilter(
        'integrations_settings',
        'phone ~ "92686170" || extra_config ~ "92686170"',
      )
      for (const rec of integrations) {
        const phone = rec.getString('phone')
        if (phone.includes('92686170')) {
          rec.set('phone', '556992680811')
        }
        let extra = rec.getString('extra_config')
        if (extra && extra.includes('92686170')) {
          extra = extra.replace(/5569992686170/g, '556992680811')
          extra = extra.replace(/556992686170/g, '556992680811')
          extra = extra.replace(/69992686170/g, '556992680811')
          rec.set('extra_config', extra)
        }
        app.save(rec)
      }
    } catch (_) {}

    // 4. Atualizar app_settings se houver menção ao número antigo em value_text
    try {
      const appSettings = app.findRecordsByFilter('app_settings', 'value_text ~ "92686170"')
      for (const rec of appSettings) {
        let txt = rec.getString('value_text')
        txt = txt.replace(/5569992686170/g, '556992680811')
        txt = txt.replace(/556992686170/g, '556992680811')
        txt = txt.replace(/\+55\s?69\s?9?9268-?6170/g, '+55 69 99268-0811')
        rec.set('value_text', txt)
        app.save(rec)
      }
    } catch (_) {}
  },
  (app) => {
    // Reverter whatsapp_config sender_phone para o valor anterior se necessário
    try {
      const rec = app.findFirstRecordByData('whatsapp_config', 'key', 'sender_phone')
      if (rec && rec.getString('value') === '+556992680811') {
        rec.set('value', '+556992686170')
        app.save(rec)
      }
    } catch (_) {}
  },
)
