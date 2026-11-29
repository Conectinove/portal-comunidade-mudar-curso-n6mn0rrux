/// <reference path="../pb_data/types.d.ts" />
// Corrige as regras de ESCRITA (create/update/delete) de study_materials.
// A migration 0019 criou as regras com @request.auth.role = 'admin', papel que
// NÃO EXISTE (papéis reais: visitante|estudante|estudante_premium|professor|
// vendedor|admin_master) → ninguém conseguia criar/editar/excluir materiais.
// Admin Master ganha CRUD completo; Professor mantém create/update (sem delete).
// Idempotente: coleção ausente é apenas ignorada (try/catch).

migrate(
  (app) => {
    const idAuth = '@request.auth.id != ""'
    const adminMaster = "@request.auth.role = 'admin_master'"
    const professor = "@request.auth.role = 'professor'"

    let col
    try {
      col = app.findCollectionByNameOrId('study_materials')
    } catch {
      return // coleção não existe nesta cópia do projeto — nada a fazer
    }

    col.listRule = idAuth
    col.viewRule = idAuth
    col.createRule = `${idAuth} && (${adminMaster} || ${professor})`
    col.updateRule = `${idAuth} && (${adminMaster} || ${professor})`
    col.deleteRule = `${idAuth} && ${adminMaster}`
    app.save(col)
  },
  (app) => {
    let col
    try {
      col = app.findCollectionByNameOrId('study_materials')
    } catch {
      return
    }
    const idAuth = '@request.auth.id != ""'
    col.createRule = `${idAuth} && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')`
    col.updateRule = `${idAuth} && (@request.auth.role = 'admin_master' || @request.auth.role = 'professor')`
    col.deleteRule = `${idAuth} && @request.auth.role = 'admin_master'`
    app.save(col)
  },
)
