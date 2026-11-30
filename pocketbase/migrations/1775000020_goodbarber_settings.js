// Coleção de configuração da integração GoodBarber Classic — registro único.
// O token do back office do GoodBarber fica AQUI, no servidor: nunca no frontend.
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('goodbarber_settings')
    } catch (_) {
      const collection = new Collection({
        name: 'goodbarber_settings',
        type: 'base',
        // Nenhuma regra de API: leitura/escrita só via hooks/superuser.
        // O Admin Master acessa tudo pelo proxy em /backend/v1/goodbarber/*,
        // que valida o papel e nunca devolve o token cru.
        listRule: null,
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'token', type: 'text' },
          { name: 'webzine_id', type: 'text' },
          { name: 'base_url', type: 'text' },
          { name: 'description', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(collection)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('goodbarber_settings')
      app.delete(col)
    } catch (_) {}
  },
)
