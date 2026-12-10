// 1775000312 — Corretiva: garante a coleção goodbarber_settings no live.
// As migrações 1775000020 e 1775000100 estão marcadas como aplicadas, mas a
// coleção não persistiu no banco (mesmo padrão do saga dos banners). Recria
// de forma idempotente com TODOS os campos esperados pelos hooks:
// token, webzine_id, base_url, builder_base_url, description, myapp_api_key.
migrate(
  (app) => {
    let col
    try {
      col = app.findCollectionByNameOrId('goodbarber_settings')
    } catch (_) {
      col = new Collection({
        name: 'goodbarber_settings',
        type: 'base',
        // Nenhuma regra de API: leitura/escrita só via hooks/superuser.
        // O Admin Master acessa tudo pelo proxy em /backend/v1/goodbarber/*,
        // que valida o papel e nunca devolve a chave crua.
        listRule: null,
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
        fields: [
          { name: 'token', type: 'text' },
          { name: 'webzine_id', type: 'text' },
          { name: 'base_url', type: 'text' },
          { name: 'builder_base_url', type: 'text' },
          { name: 'myapp_api_key', type: 'text' },
          { name: 'description', type: 'text' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(col)
      return
    }
    // Coleção existe: garante cada campo faltante.
    let dirty = false
    ;[
      'token',
      'webzine_id',
      'base_url',
      'builder_base_url',
      'myapp_api_key',
      'description',
    ].forEach((fieldName) => {
      if (!col.fields.getByName(fieldName)) {
        col.fields.add(new TextField({ name: fieldName, required: false }))
        dirty = true
      }
    })
    if (dirty) app.save(col)
  },
  (app) => {
    // down: não remove nada — a coleção pode conter a chave real do usuário.
  },
)
