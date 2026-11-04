/// <reference path="../types.d.ts" />

migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('custom_dashboard_reports')
      if (!col) return

      let hasGroupByAuthor = false
      let hasBlocks = false

      for (const f of col.fields) {
        if (f.name === 'group_by_author') hasGroupByAuthor = true
        if (f.name === 'blocks') hasBlocks = true
      }

      if (!hasGroupByAuthor) {
        col.fields.add(
          new BoolField({
            name: 'group_by_author',
          }),
        )
      }

      if (!hasBlocks) {
        col.fields.add(
          new JSONField({
            name: 'blocks',
          }),
        )
      }

      app.save(col)
    } catch (err) {
      console.warn('Erro ao atualizar coleção custom_dashboard_reports:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('custom_dashboard_reports')
      if (!col) return
      col.fields.removeByName('group_by_author')
      col.fields.removeByName('blocks')
      app.save(col)
    } catch {}
  },
)
