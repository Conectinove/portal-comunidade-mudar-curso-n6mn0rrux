/// <reference path="../pb_data/types.d.ts" />
/**
 * 0305 — Aplica as regras de acesso da coleção typing_badges (FRENTE 4 — medalhas).
 *
 * Contexto: 0304 rodou antes de 1772622504 (ordem lexicográfica) e criou a coleção
 * sem listRule/viewRule (null = acesso só para superusers no PocketBase). Como as
 * migrações são imutáveis, esta corrige o estado resultante:
 *   - list/view: público (o card lê as medalhas; a lista é o catálogo + conquistadas)
 *   - create/update/delete: somente o próprio dono do registro (user = @request.auth.id)
 */
migrate(
  (app) => {
    let col
    try {
      col = app.findCollectionByNameOrId('typing_badges')
    } catch (_) {
      console.log('0305: coleção typing_badges não existe, nada a fazer')
      return
    }

    const rules = {
      listRule: '',
      viewRule: '',
      createRule: "@request.auth.id != '' && user = @request.auth.id",
      updateRule: "@request.auth.id != '' && user = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user = @request.auth.id",
    }

    let changed = false
    if (col.listRule !== rules.listRule) {
      col.listRule = rules.listRule
      changed = true
    }
    if (col.viewRule !== rules.viewRule) {
      col.viewRule = rules.viewRule
      changed = true
    }
    if (col.createRule !== rules.createRule) {
      col.createRule = rules.createRule
      changed = true
    }
    if (col.updateRule !== rules.updateRule) {
      col.updateRule = rules.updateRule
      changed = true
    }
    if (col.deleteRule !== rules.deleteRule) {
      col.deleteRule = rules.deleteRule
      changed = true
    }

    if (!changed) {
      console.log('0305: regras de typing_badges já estão corretas, nada a fazer')
      return
    }

    app.save(col)
    console.log('0305: regras de typing_badges aplicadas')
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('typing_badges')
      col.listRule = null
      col.viewRule = null
      col.createRule = null
      col.updateRule = null
      col.deleteRule = null
      app.save(col)
    } catch (_) {
      /* ausente */
    }
  },
)
