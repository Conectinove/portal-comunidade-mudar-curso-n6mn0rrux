/**
 * 0128 — Admin Master: moderação completa de posts do portal.
 *
 * 1. Campo bool `hidden` na coleção `posts` (oculto some do feed público,
 *    mas continua listado para o Admin Master).
 * 2. Regras de API: list/view passam a exigir `hidden != true` para o público
 *    (autor e admins continuam vendo tudo); update ganha blindagem extra.
 * 3. Limpeza de órfãos: comentários e curtidas passam a ser removidos
 *    junto com o post (cascadeDelete).
 *
 * Down: remove o campo `hidden` e restaura regras/cascatas anteriores.
 */
migrate(
  (app) => {
    const postsCol = app.findCollectionByNameOrId('posts')

    // ---- 1. Campo `hidden` (bool, default false) ----
    if (!postsCol.fields.getByName('hidden')) {
      const field = new BoolField({ name: 'hidden' })
      postsCol.fields.add(field)
    }

    // ---- 2. Regras de API ----
    const isMod =
      "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')"
    postsCol.listRule =
      "(hidden != true && status = 'publicado') || (@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin'))"
    postsCol.viewRule =
      "(hidden != true && status = 'publicado') || (@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin'))"
    postsCol.updateRule = isMod + ' || author = @request.auth.id' // admin_master/admin ou o próprio autor
    postsCol.deleteRule = isMod + ' || author = @request.auth.id'

    app.save(postsCol)

    // ---- 3. Cascade: comentários e curtidas morrem com o post ----
    for (const name of ['comments', 'post_likes']) {
      const col = app.findCollectionByNameOrId(name)
      const rel = col.fields.getByName('post')
      if (rel && rel instanceof RelationField && !rel.cascadeDelete) {
        rel.cascadeDelete = true
        app.save(col)
      }
    }

    // Default seguro: nenhum post existente fica oculto
    app.db().newQuery('UPDATE posts SET hidden = false WHERE hidden IS NULL').execute()
  },
  (app) => {
    // ---- Down ----
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      postsCol.listRule =
        "status = 'publicado' || (@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin'))"
      postsCol.viewRule =
        "status = 'publicado' || (@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin'))"
      postsCol.updateRule =
        "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')"
      postsCol.deleteRule =
        "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')"

      const hiddenField = postsCol.fields.getByName('hidden')
      if (hiddenField) postsCol.fields.remove(hiddenField)
      app.save(postsCol)
    } catch (_) {}

    for (const name of ['comments', 'post_likes']) {
      try {
        const col = app.findCollectionByNameOrId(name)
        const rel = col.fields.getByName('post')
        if (rel && rel instanceof RelationField && rel.cascadeDelete) {
          rel.cascadeDelete = false
          app.save(col)
        }
      } catch (_) {}
    }
  },
)
