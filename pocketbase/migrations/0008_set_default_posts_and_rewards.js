migrate(
  (app) => {
    // Garantir que todos os posts existentes e sem status fiquem como 'publicado'
    try {
      const records = app.findRecordsByFilter(
        'posts',
        "status = '' || status = null",
        'created',
        500,
        0,
      )
      for (const r of records) {
        r.set('status', 'publicado')
        app.save(r)
      }
    } catch (e) {
      console.log('Erro ao atualizar status dos posts:', e)
    }

    // Garantir que todas as recompensas fiquem ativas com estoque padrão
    try {
      const rewards = app.findRecordsByFilter(
        'rewards',
        'stock = null || stock = 0',
        'created',
        100,
        0,
      )
      for (const rw of rewards) {
        if (!rw.getInt('stock')) rw.set('stock', 100)
        rw.set('active', true)
        app.save(rw)
      }
    } catch (_) {}
  },
  (app) => {},
)
