migrate(
  (app) => {
    // 1. Atualizar registro da Suri AI em integrations_settings com o token fornecido pelo usuário
    try {
      const record = app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (record) {
        // Grava o token da Suri oficial fornecido pelo usuário via painel Suri
        record.set('token', 'a806a8f7-2383-4f87-9922-5eda2810f1a5')
        record.set('identifier', 'cb11960664')
        record.set('endpoint', 'https://cb11960664.api.suri.ai/')
        record.set('phone', '556992680811')
        record.set('is_active', true)
        app.save(record)
      } else {
        const col = app.findCollectionByNameOrId('integrations_settings')
        const newRec = new Record(col)
        newRec.set('provider', 'suri')
        newRec.set('identifier', 'cb11960664')
        newRec.set('token', 'a806a8f7-2383-4f87-9922-5eda2810f1a5')
        newRec.set('endpoint', 'https://cb11960664.api.suri.ai/')
        newRec.set('phone', '556992680811')
        newRec.set('is_active', true)
        newRec.set('extra_config', {
          channel: 'WhatsApp',
          channel_id: 'wp464492136747879',
          channel_name: 'WhatsApp 01',
          provider_name: 'Suri',
          business_account_id: '1447402467266684',
          phone_number_id: '464492136747879',
        })
        app.save(newRec)
      }
    } catch (err) {
      console.warn('Erro ao atualizar token na migração 0090:', err)
      throw err
    }
  },
  (app) => {
    try {
      const record = app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
      if (record) {
        record.set('token', '')
        app.save(record)
      }
    } catch (_) {}
  },
)
