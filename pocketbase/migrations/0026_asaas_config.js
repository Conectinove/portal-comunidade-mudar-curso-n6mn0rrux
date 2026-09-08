migrate(
  (app) => {
    // 1. Criar coleção asaas_config se não existir
    try {
      app.findCollectionByNameOrId('asaas_config')
    } catch (_) {
      const collection = new Collection({
        name: 'asaas_config',
        type: 'base',
        listRule: null, // Superusers / hooks apenas
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'key', type: 'text', required: true },
          { name: 'value', type: 'text' },
          { name: 'description', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_asaas_config_key ON asaas_config (key)'],
      })
      app.save(collection)
    }

    // 2. Salvar credenciais Asaas de produção na coleção asaas_config
    const configCol = app.findCollectionByNameOrId('asaas_config')
    const keyVal =
      '$aact_prod_000MzkwODA2MWY2OGM3MWRlMDU2NWM3MzJlNzZmNGZhZGY6OjFlNTA3YjBmLWNiYjQtNDJlZS1iM2MzLTg2MTcyZWE2NjM0Yjo6JGFhY2hfNjhjOTU1ODUtNmFiYy00Y2EwLTliODEtMTRhOWUwMjMzZGMx'

    const configs = [
      {
        key: 'api_key',
        value: keyVal,
        description: 'Chave de Produção API Asaas v3 ($aact_prod_...)',
      },
      {
        key: 'environment',
        value: 'production',
        description: 'Ambiente do Asaas (production ou sandbox)',
      },
      {
        key: 'api_base_url',
        value: 'https://api.asaas.com/v3',
        description: 'URL base da API Asaas v3',
      },
    ]

    for (const item of configs) {
      try {
        const existing = app.findFirstRecordByData('asaas_config', 'key', item.key)
        existing.set('value', item.value)
        existing.set('description', item.description)
        app.save(existing)
      } catch (_) {
        const rec = new Record(configCol)
        rec.set('key', item.key)
        rec.set('value', item.value)
        rec.set('description', item.description)
        app.save(rec)
      }
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('asaas_config')
      app.delete(col)
    } catch (_) {}
  },
)
