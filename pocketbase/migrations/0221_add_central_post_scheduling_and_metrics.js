/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    // 1. Adicionar campos scheduled_at e contadores de engajamento em central_posts
    try {
      const centralPosts = app.findCollectionByNameOrId('central_posts')
      if (centralPosts) {
        let dirty = false

        if (!centralPosts.fields.getByName('scheduled_at')) {
          centralPosts.fields.add(
            new DateField({
              name: 'scheduled_at',
              required: false,
            }),
          )
          dirty = true
        }

        if (!centralPosts.fields.getByName('views_count')) {
          centralPosts.fields.add(
            new NumberField({
              name: 'views_count',
              required: false,
              min: 0,
            }),
          )
          dirty = true
        }

        if (!centralPosts.fields.getByName('shares_count')) {
          centralPosts.fields.add(
            new NumberField({
              name: 'shares_count',
              required: false,
              min: 0,
            }),
          )
          dirty = true
        }

        if (!centralPosts.fields.getByName('ad_clicks_count')) {
          centralPosts.fields.add(
            new NumberField({
              name: 'ad_clicks_count',
              required: false,
              min: 0,
            }),
          )
          dirty = true
        }

        if (!centralPosts.fields.getByName('product_clicks_count')) {
          centralPosts.fields.add(
            new NumberField({
              name: 'product_clicks_count',
              required: false,
              min: 0,
            }),
          )
          dirty = true
        }

        if (!centralPosts.fields.getByName('read_complete_count')) {
          centralPosts.fields.add(
            new NumberField({
              name: 'read_complete_count',
              required: false,
              min: 0,
            }),
          )
          dirty = true
        }

        if (dirty) {
          app.save(centralPosts)
        }
      }
    } catch (err) {
      console.log('Erro ao atualizar campos de central_posts:', err)
    }

    // 2. Criar coleção central_post_events para rastreamento analítico em tempo real
    try {
      let eventsCol
      try {
        eventsCol = app.findCollectionByNameOrId('central_post_events')
      } catch {
        eventsCol = null
      }

      if (!eventsCol) {
        const centralPosts = app.findCollectionByNameOrId('central_posts')
        const newCol = new Collection({
          name: 'central_post_events',
          type: 'base',
          listRule: '',
          viewRule: '',
          createRule: '', // Público pode registrar visualizações e cliques
          updateRule: "@request.auth.id != ''",
          deleteRule: "@request.auth.role = 'admin_master'",
          fields: [
            new RelationField({
              name: 'post',
              collectionId: centralPosts.id,
              cascadeDelete: false,
              maxSelect: 1,
              required: true,
            }),
            new SelectField({
              name: 'event_type',
              required: true,
              values: ['view', 'share', 'ad_click', 'product_click', 'read_complete'],
            }),
            new TextField({
              name: 'source',
              required: false,
            }),
            new TextField({
              name: 'channel',
              required: false,
            }),
            new NumberField({
              name: 'scroll_depth',
              required: false,
              min: 0,
              max: 100,
            }),
            new TextField({
              name: 'visitor_id',
              required: false,
            }),
            new JSONField({
              name: 'metadata',
              required: false,
            }),
          ],
          indexes: [
            'CREATE INDEX idx_cpe_post ON central_post_events (post)',
            'CREATE INDEX idx_cpe_event_type ON central_post_events (event_type)',
            'CREATE INDEX idx_cpe_created ON central_post_events (created DESC)',
          ],
        })
        app.save(newCol)
      }
    } catch (err) {
      console.log('Erro ao criar central_post_events:', err)
    }
  },
  (app) => {
    // Reverter coleção
    try {
      const col = app.findCollectionByNameOrId('central_post_events')
      if (col) app.delete(col)
    } catch {}
  },
)
