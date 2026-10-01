migrate(
  (app) => {
    // 1. events: leitura pública para visitantes (listRule e viewRule vazias "")
    // create, update, delete permanecem null (ou seja, apenas superusuários / hooks autorizados; nenhuma escrita pública)
    const events = app.findCollectionByNameOrId('events')
    events.listRule = ''
    events.viewRule = ''
    app.save(events)

    // 2. important_dates: leitura pública para visualização de datas importantes na lateral de eventos
    const importantDates = app.findCollectionByNameOrId('important_dates')
    importantDates.listRule = ''
    importantDates.viewRule = ''
    app.save(importantDates)
  },
  (app) => {
    try {
      const events = app.findCollectionByNameOrId('events')
      events.listRule = "@request.auth.id != ''"
      events.viewRule = "@request.auth.id != ''"
      app.save(events)
    } catch (_) {}

    try {
      const importantDates = app.findCollectionByNameOrId('important_dates')
      importantDates.listRule = "@request.auth.id != ''"
      importantDates.viewRule = "@request.auth.id != ''"
      app.save(importantDates)
    } catch (_) {}
  },
)
