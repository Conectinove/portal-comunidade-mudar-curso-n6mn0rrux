migrate(
  (app) => {
    const badges = app.findCollectionByNameOrId('badges')
    badges.listRule = "@request.auth.id != ''"
    badges.viewRule = "@request.auth.id != ''"
    app.save(badges)
  },
  (app) => {
    const badges = app.findCollectionByNameOrId('badges')
    badges.listRule = "@request.auth.id != '' && user = @request.auth.id"
    badges.viewRule = "@request.auth.id != '' && user = @request.auth.id"
    app.save(badges)
  },
)
