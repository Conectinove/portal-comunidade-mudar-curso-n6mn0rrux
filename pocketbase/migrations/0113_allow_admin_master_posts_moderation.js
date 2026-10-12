migrate(
  (app) => {
    const posts = app.findCollectionByNameOrId('posts')
    // Permite que admin_master e admin atualizem e deletem posts (para moderação completa)
    posts.updateRule =
      "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')"
    posts.deleteRule =
      "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')"
    app.save(posts)
  },
  (app) => {
    try {
      const posts = app.findCollectionByNameOrId('posts')
      posts.updateRule =
        "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin')"
      posts.deleteRule =
        "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin')"
      app.save(posts)
    } catch (_) {}
  },
)
