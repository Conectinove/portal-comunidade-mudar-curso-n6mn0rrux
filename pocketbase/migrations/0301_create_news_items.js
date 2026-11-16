/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração idempotente: cria a coleção `news_items` (notícias do portal).
 * Publicadas em /gestao (aba "Notícias") e exibidas ao vivo no /comunidade.
 * Campos em inglês (title/content/published) + destaque/criado_por.
 * Leitura pública (listRule/viewRule ''), escrita autenticada.
 */
migrate(
  (app) => {
    try {
      const existing = app.findCollectionByNameOrId('news_items')
      if (existing) {
        console.log('0301: coleção news_items já existe, nada a fazer')
        return
      }
    } catch (_) {
      /* não existe ainda — criar */
    }

    const newsCol = new Collection({
      name: 'news_items',
      type: 'base',
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
        },
        {
          name: 'content',
          type: 'text',
          required: false,
        },
        {
          name: 'published',
          type: 'bool',
          required: false,
        },
        {
          name: 'destaque',
          type: 'bool',
          required: false,
        },
        {
          name: 'criado_por',
          type: 'relation',
          required: false,
          collectionId: '_pb_users_auth_',
          maxSelect: 1,
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE INDEX idx_news_items_published ON news_items (published)',
        'CREATE INDEX idx_news_items_created ON news_items (created DESC)',
      ],
    })

    app.save(newsCol)
    console.log('0301: coleção news_items criada')
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('news_items')
      app.delete(col)
    } catch (e) {
      /* coleção ausente */
    }
  },
)
