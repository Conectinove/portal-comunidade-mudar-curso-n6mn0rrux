migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const userSettingsCol = app.findCollectionByNameOrId('user_settings')

    // 1. Campo de telefone opcional no usuário (users)
    if (!usersCol.fields.getByName('phone')) {
      usersCol.fields.add(
        new TextField({
          name: 'phone',
          required: false,
          max: 30,
        }),
      )
      app.save(usersCol)
    }

    // 2. Toggle de notificação por WhatsApp nas configurações do usuário (user_settings)
    // Desligado por padrão (opt-in)
    if (!userSettingsCol.fields.getByName('notify_whatsapp')) {
      userSettingsCol.fields.add(
        new BoolField({
          name: 'notify_whatsapp',
          required: false,
        }),
      )
      app.save(userSettingsCol)
    }

    // 3. Coleção interna protegida 'whatsapp_config' para armazenar credenciais e configurações WATI
    // API fechada (list/view/create/update/delete nulos para superuser/hooks only)
    try {
      app.findCollectionByNameOrId('whatsapp_config')
    } catch (_) {
      const configCol = new Collection({
        name: 'whatsapp_config',
        type: 'base',
        listRule: null,
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'key', type: 'text', required: true },
          { name: 'value', type: 'text', required: false, max: 2000 },
          { name: 'description', type: 'text', required: false, max: 500 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_whatsapp_config_key ON whatsapp_config (key)'],
      })
      app.save(configCol)
    }

    // 4. Salvar credenciais WATI na coleção whatsapp_config de forma segura
    const configCol = app.findCollectionByNameOrId('whatsapp_config')
    const credentials = [
      {
        key: 'endpoint',
        value: 'https://live-mt-server.wati.io/10212619',
        description: 'Endpoint da API WATI',
      },
      {
        key: 'access_token',
        value:
          'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1bmlxdWVfbmFtZSI6InJvbmFsZG9jb25lY3Rpbm92ZUBnbWFpbC5jb20iLCJuYW1laWQiOiJyb25hbGRvY29uZWN0aW5vdmVAZ21haWwuY29tIiwiZW1haWwiOiJyb25hbGRvY29uZWN0aW5vdmVAZ21haWwuY29tIiwiYXV0aF90aW1lIjoiMDkvMDgvMjAyNiAwOTo1Njo0NiIsInRlbmFudF9pZCI6IjEwMjEyNjE5IiwiZGJfbmFtZSI6Im10LXByb2QtVGVuYW50cyIsImh0dHA6Ly9zY2hlbWFzLm1pY3Jvc29mdC5jb20vd3MvMjAwOC8wNi9pZGVudGl0eS9jbGFpbXMvcm9sZSI6IkFETUlOSVNUUkFUT1IiLCJleHAiOjI1MzQwMjMwMDgwMCwiaXNzIjoiQ2xhcmVfQUkiLCJhdWQiOiJDbGFyZV9BSSJ9.nzPviaqlBiWJTbLO4cELeTrFZkmuZgi6v19QIohFyhs',
        description: 'Token JWT de acesso da API WATI',
      },
      {
        key: 'profile_name',
        value: 'Donna Simpática',
        description: 'Nome do perfil WATI cadastrado',
      },
      {
        key: 'sender_phone',
        value: '+556992686170',
        description: 'Número do WhatsApp remetente',
      },
      {
        key: 'phone_number_id',
        value: '1238595032673922',
        description: 'Identificação do número de telefone WATI',
      },
      {
        key: 'bsuid',
        value: 'BR.3315415158637582',
        description: 'BSUID Meta / WATI',
      },
      {
        key: 'contact_attribute',
        value: 'whatsapp_14798024855',
        description: 'Atributo de contato WATI',
      },
    ]

    for (const cred of credentials) {
      try {
        const existing = app.findFirstRecordByData('whatsapp_config', 'key', cred.key)
        existing.set('value', cred.value)
        existing.set('description', cred.description)
        app.save(existing)
      } catch (_) {
        const rec = new Record(configCol)
        rec.set('key', cred.key)
        rec.set('value', cred.value)
        rec.set('description', cred.description)
        app.save(rec)
      }
    }
  },
  (app) => {
    try {
      const configCol = app.findCollectionByNameOrId('whatsapp_config')
      app.delete(configCol)
    } catch (_) {}

    try {
      const userSettingsCol = app.findCollectionByNameOrId('user_settings')
      if (userSettingsCol.fields.getByName('notify_whatsapp')) {
        userSettingsCol.fields.removeByName('notify_whatsapp')
        app.save(userSettingsCol)
      }
    } catch (_) {}

    try {
      const usersCol = app.findCollectionByNameOrId('users')
      if (usersCol.fields.getByName('phone')) {
        usersCol.fields.removeByName('phone')
        app.save(usersCol)
      }
    } catch (_) {}
  },
)
