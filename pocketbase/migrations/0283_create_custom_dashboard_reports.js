/// <reference path="../types.d.ts" />

migrate(
  (app) => {
    try {
      const usersCol = app.findCollectionByNameOrId('users')

      let reportsCol
      try {
        reportsCol = app.findCollectionByNameOrId('custom_dashboard_reports')
      } catch {
        reportsCol = null
      }

      if (!reportsCol) {
        const collection = new Collection({
          name: 'custom_dashboard_reports',
          type: 'base',
          listRule: "@request.auth.id != ''",
          viewRule: "@request.auth.id != ''",
          createRule: "@request.auth.id != ''",
          updateRule: "@request.auth.id != ''",
          deleteRule: "@request.auth.id != ''",
          fields: [
            {
              name: 'name',
              type: 'text',
              required: true,
            },
            {
              name: 'period',
              type: 'text',
              required: true,
            },
            {
              name: 'metrics',
              type: 'json',
            },
            {
              name: 'created_by',
              type: 'relation',
              collectionId: usersCol.id,
              cascadeDelete: false,
              maxSelect: 1,
            },
            {
              name: 'notes',
              type: 'text',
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
            'CREATE INDEX idx_custom_reports_created ON custom_dashboard_reports (created DESC)',
          ],
        })
        app.save(collection)
      }
    } catch (err) {
      console.warn('Erro ao criar coleção custom_dashboard_reports:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('custom_dashboard_reports')
      if (col) app.delete(col)
    } catch {}
  },
)
