migrate(
  (app) => {
    const userSettings = app.findCollectionByNameOrId('user_settings')

    if (!userSettings.fields.getByName('brand_glow_tone')) {
      userSettings.fields.add(
        new SelectField({
          name: 'brand_glow_tone',
          values: ['violet', 'pink'],
          maxSelect: 1,
        }),
      )
    }

    if (!userSettings.fields.getByName('push_enabled')) {
      userSettings.fields.add(
        new BoolField({
          name: 'push_enabled',
        }),
      )
    }

    if (!userSettings.fields.getByName('color_theme')) {
      userSettings.fields.add(
        new TextField({
          name: 'color_theme',
        }),
      )
    }

    if (!userSettings.fields.getByName('font_size')) {
      userSettings.fields.add(
        new TextField({
          name: 'font_size',
        }),
      )
    }

    app.save(userSettings)
  },
  (app) => {
    const userSettings = app.findCollectionByNameOrId('user_settings')
    userSettings.fields.removeByName('brand_glow_tone')
    userSettings.fields.removeByName('push_enabled')
    userSettings.fields.removeByName('color_theme')
    userSettings.fields.removeByName('font_size')
    app.save(userSettings)
  },
)
