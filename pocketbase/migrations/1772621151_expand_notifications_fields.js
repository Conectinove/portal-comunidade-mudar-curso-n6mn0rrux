/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    try {
      const notifications = app.findCollectionByNameOrId('notifications')
      let changed = false

      // Se o campo type não existir, adiciona
      if (!notifications.fields.getByName('type')) {
        notifications.fields.add(
          new TextField({
            name: 'type',
            required: false,
          }),
        )
        changed = true
      }

      // Se o campo link não existir, adiciona
      if (!notifications.fields.getByName('link')) {
        notifications.fields.add(
          new TextField({
            name: 'link',
            required: false,
          }),
        )
        changed = true
      }

      // Se create rule estiver restrita, permite usuários autenticados criarem para disparos legítimos
      if (!notifications.createRule || notifications.createRule === '') {
        notifications.createRule = '@request.auth.id != ""'
        changed = true
      }

      if (changed) {
        app.save(notifications)
      }
    } catch (err) {
      console.log('Migração 1772621151: Erro ou coleção notifications já configurada:', err)
    }
  },
  (app) => {
    // rollback opcional no-op
  },
)
