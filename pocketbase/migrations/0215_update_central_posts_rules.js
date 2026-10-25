migrate(
  (app) => {
    // Atualizar regras de acesso da coleção central_posts para permitir alunos
    try {
      const col = app.findCollectionByNameOrId('central_posts')
      if (col) {
        // Aluno autenticado pode listar seus próprios posts ou admin_master lista todos
        col.listRule =
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || author = @request.auth.id)"
        // Visualizar: posts publicados ou se for o autor ou se for admin_master
        col.viewRule =
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || author = @request.auth.id || is_published = true)"
        // Qualquer usuário autenticado pode criar posts
        col.createRule = "@request.auth.id != ''"
        // Atualizar: apenas o autor ou admin_master
        col.updateRule =
          "@request.auth.role = 'admin_master' || (@request.auth.id != '' && author = @request.auth.id)"
        // Exclusão restrita ao admin_master
        col.deleteRule = "@request.auth.role = 'admin_master'"

        app.save(col)
      }
    } catch (err) {
      console.log('Erro ao atualizar regras de central_posts:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('central_posts')
      if (col) {
        col.listRule = "@request.auth.role = 'admin_master'"
        col.viewRule = "@request.auth.role = 'admin_master' || is_published = true"
        col.createRule = "@request.auth.role = 'admin_master'"
        col.updateRule = "@request.auth.role = 'admin_master'"
        col.deleteRule = "@request.auth.role = 'admin_master'"
        app.save(col)
      }
    } catch (_) {}
  },
)
