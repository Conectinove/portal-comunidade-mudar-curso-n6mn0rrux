migrate(
  (app) => {
    try {
      const userSettings = app.findCollectionByNameOrId('user_settings')
      if (userSettings && !userSettings.fields.getByName('dashboard_layout')) {
        userSettings.fields.add(
          new JSONField({
            name: 'dashboard_layout',
          }),
        )
        app.save(userSettings)
      }
    } catch (err) {
      console.warn('[migration 1772620002] Aviso ao adicionar dashboard_layout:', err)
    }
  },
  (app) => {
    try {
      const userSettings = app.findCollectionByNameOrId('user_settings')
      if (userSettings && userSettings.fields.getByName('dashboard_layout')) {
        userSettings.fields.removeByName('dashboard_layout')
        app.save(userSettings)
      }
    } catch (_) {}
  },
)
