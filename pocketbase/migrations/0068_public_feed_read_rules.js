migrate(
  (app) => {
    // 1. posts: leitura pública para posts publicados (ou autor / admin)
    // Escrita (create/update/delete) continua EXCLUSIVAMENTE para usuários autenticados
    const posts = app.findCollectionByNameOrId('posts')
    posts.listRule =
      "status = 'publicado' || (@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin'))"
    posts.viewRule =
      "status = 'publicado' || (@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin'))"
    app.save(posts)

    // 2. post_likes: list/view aberto para contabilização e leitura de curtidas
    // create/update/delete continua estritamente para autenticado dono do like
    const postLikes = app.findCollectionByNameOrId('post_likes')
    postLikes.listRule = ''
    postLikes.viewRule = ''
    app.save(postLikes)

    // 3. comments: list/view aberto para leitura pública de comentários de posts publicados
    // create/update/delete continua estritamente para o autor autenticado
    const comments = app.findCollectionByNameOrId('comments')
    comments.listRule = ''
    comments.viewRule = ''
    app.save(comments)

    // 4. users: list/view público para que autores e perfis públicos de posts/comentários possam ser expandidos no feed
    const users = app.findCollectionByNameOrId('users')
    users.listRule = ''
    users.viewRule = ''
    app.save(users)
  },
  (app) => {
    try {
      const posts = app.findCollectionByNameOrId('posts')
      posts.listRule =
        "@request.auth.id != '' && (status = 'publicado' || author = @request.auth.id || @request.auth.role = 'admin')"
      posts.viewRule =
        "@request.auth.id != '' && (status = 'publicado' || author = @request.auth.id || @request.auth.role = 'admin')"
      app.save(posts)
    } catch (_) {}

    try {
      const postLikes = app.findCollectionByNameOrId('post_likes')
      postLikes.listRule = "@request.auth.id != ''"
      postLikes.viewRule = "@request.auth.id != ''"
      app.save(postLikes)
    } catch (_) {}

    try {
      const comments = app.findCollectionByNameOrId('comments')
      comments.listRule = "@request.auth.id != ''"
      comments.viewRule = "@request.auth.id != ''"
      app.save(comments)
    } catch (_) {}

    try {
      const users = app.findCollectionByNameOrId('users')
      users.listRule = "@request.auth.id != ''"
      users.viewRule = "@request.auth.id != ''"
      app.save(users)
    } catch (_) {}
  },
)
