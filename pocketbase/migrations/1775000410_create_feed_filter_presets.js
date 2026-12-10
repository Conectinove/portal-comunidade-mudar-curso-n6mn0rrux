/// <reference path="../pb_data/types.d.ts" />
// 1775000410 — Coleção feed_filter_presets: presets de filtros do feed por usuário.
// (Reaplicada: mesma coleção já existe no live como 1775000409; idempotente — cria só se não existir.)
// "filters" é um objeto plain (JSON) com a combinação de filtros ativos do feed.

migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('feed_filter_presets')
      // já existe — nada a fazer
    } catch {
      const collection = new Collection({
        name: 'feed_filter_presets',
        type: 'base',
        listRule: 'user = @request.auth.id',
        viewRule: 'user = @request.auth.id',
        createRule: 'user = @request.auth.id && @request.body.user = @request.auth.id',
        updateRule: 'user = @request.auth.id',
        deleteRule: 'user = @request.auth.id',
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            maxSelect: 1,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
          },
          {
            name: 'name',
            type: 'text',
            required: true,
            min: 1,
            max: 60,
          },
          {
            name: 'filters',
            type: 'json',
            maxSize: 2000000,
          },
        ],
      })
      app.save(collection)
    }
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('feed_filter_presets')
      app.delete(c)
    } catch {
      // não existe — nada a reverter
    }
  },
)
