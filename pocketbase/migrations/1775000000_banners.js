// Migration: cria a coleção `banners` (banners internos do portal).
// Idempotente: findCollectionByNameOrId LANÇA quando a coleção não existe,
// então a checagem de existência precisa de try/catch (nunca `if (find...)`).
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('banners')
      return // já existe — no-op
    } catch (_) {
      // não existe: criar abaixo
    }

    const collection = new Collection({
      name: 'banners',
      type: 'base',
      fields: [
        { type: 'text', name: 'title', required: true, max: 200 },
        { type: 'url', name: 'image_url' },
        { type: 'url', name: 'link_url' },
        {
          type: 'select',
          name: 'position',
          values: ['topo', 'sidebar', 'feed'],
          maxSelect: 1,
        },
        { type: 'bool', name: 'active' },
        { type: 'number', name: 'sort' },
      ],
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.role = 'admin' || @request.auth.role = 'admin_master'",
      updateRule: "@request.auth.role = 'admin' || @request.auth.role = 'admin_master'",
      deleteRule: "@request.auth.role = 'admin' || @request.auth.role = 'admin_master'",
    })

    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('banners')
      app.delete(collection)
    } catch (_) {
      // nada a remover
    }
  },
)
