migrate(
  (app) => {
    // 1. Limpar usuários temporários de probe
    try {
      const probeUsers = app.findRecordsByFilter(
        '_pb_users_auth_',
        "name = '__PROBE_ASAAS_NOW__'",
        'created',
        50,
        0,
      )
      for (const u of probeUsers) {
        app.delete(u)
      }
    } catch (_) {}

    // 2. Buscar o nome ou razão da conta Asaas para preencher asaas_config
    try {
      const keyRec = app.findFirstRecordByData('asaas_config', 'key', 'api_key')
      const apiKey = keyRec.getString('value')
      if (apiKey) {
        const custRes = $http.send({
          url: 'https://api.asaas.com/v3/customers?limit=1',
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            access_token: apiKey,
          },
          timeout: 15,
        })
        const configCol = app.findCollectionByNameOrId('asaas_config')
        const statusItem = {
          key: 'status',
          value: custRes.statusCode === 200 ? 'connected' : 'error',
          description: 'Status da conexão com a API do Asaas em produção',
        }
        try {
          const ex = app.findFirstRecordByData('asaas_config', 'key', 'status')
          ex.set('value', statusItem.value)
          app.save(ex)
        } catch (_) {
          const r = new Record(configCol)
          r.set('key', statusItem.key)
          r.set('value', statusItem.value)
          r.set('description', statusItem.description)
          app.save(r)
        }
      }
    } catch (_) {}
  },
  () => {},
)
