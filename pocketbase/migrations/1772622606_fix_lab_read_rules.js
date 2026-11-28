/// <reference path="../pb_data/types.d.ts" />
// Corrige as regras de LEITURA das coleções do Laboratório de Digitação.
// As cinco coleções foram criadas com listRule/viewRule vazios (travadas:
// somente superuser lê). Com isso o painel Admin Master recebia 404 ao
// carregar a config, caía no registro fallback e o "Salvar" tentava CREATE,
// violando o índice único de lab_slug → "Failed to create record".
// Regras de escrita permanecem como estavam (lab_configs/event_logs/materiais:
// qualquer autenticado; rbac/programs: apenas admin_master).

migrate(
  (app) => {
    const readRule = '@request.auth.id != ""'
    const names = [
      'lab_configs',
      'lab_rbac_roles',
      'lab_programs',
      'lab_event_logs',
      'lab_practice_materials',
    ]
    for (const name of names) {
      const col = app.findCollectionByNameOrId(name)
      col.listRule = readRule
      col.viewRule = readRule
      app.save(col)
    }
  },
  (app) => {
    const names = [
      'lab_configs',
      'lab_rbac_roles',
      'lab_programs',
      'lab_event_logs',
      'lab_practice_materials',
    ]
    for (const name of names) {
      const col = app.findCollectionByNameOrId(name)
      col.listRule = ''
      col.viewRule = ''
      app.save(col)
    }
  },
)
