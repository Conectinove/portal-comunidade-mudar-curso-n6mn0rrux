// Frente C — Moderação de avaliações de cursos.
// O live tinha updateRule/deleteRule = "@request.auth.id != ''" (qualquer usuário
// autenticado podia editar/apagar a avaliação de outro aluno). Esta migração
// restringe update/delete a admin_master ou ao autor do review. list/view
// continuam públicos (o catálogo mostra as notas dos cursos).
// Idempotente: só altera as regras se estiverem divergentes.
migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('course_reviews')
    } catch (_) {
      // Coleção ausente (banco vazio): nada a restringir aqui — 0270 a cria.
      return
    }
    if (!col) return

    const authorOrAdmin =
      "@request.auth.id != '' && (@request.auth.role = 'admin_master' || user = @request.auth.id)"
    let changed = false
    // JSVM v0.23+: Collection não tem .set() — atribuição direta de propriedade.
    if (col.updateRule !== authorOrAdmin) {
      col.updateRule = authorOrAdmin
      changed = true
    }
    if (col.deleteRule !== authorOrAdmin) {
      col.deleteRule = authorOrAdmin
      changed = true
    }
    if (changed) app.save(col)
  },
  (app) => {
    // Reverte para as regras abertas originais da 0270.
    try {
      const col = app.findCollectionByNameOrId('course_reviews')
      if (col) {
        col.set('updateRule', "@request.auth.id != ''")
        col.set('deleteRule', "@request.auth.id != ''")
        app.save(col)
      }
    } catch (_) {}
  },
)
