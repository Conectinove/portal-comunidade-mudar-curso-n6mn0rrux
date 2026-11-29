/// <reference path="../pb_data/types.d.ts" />
// 1775000009 — study_materials: garante Embed/HTML no select `type`.
// A coleção e as regras admin_master já foram criadas por 0019 + 1775000007;
// mas o enum do campo `type` continuou só com PDF|Resumo (criar material
// Embed/HTML retorna 400 por valor fora do enum). AQUI, a mutação do enum
// fica FORA de try/catch: se falhar, a migration deve falhar visivelmente
// (sem engolir o erro e deixar o schema desatualizado).
// Idempotente: coleção ausente apenas retorna ('sql: no rows in result set').
// Rollback remove Embed/HTML do enum (sem tocar em registros).

const ID_AUTH = '@request.auth.id != ""'
const PROFESSOR = "@request.auth.role = 'professor'"
const ADMIN_MASTER = "@request.auth.role = 'admin_master'"

migrate(
  (app) => {
    let col
    try {
      col = app.findCollectionByNameOrId('study_materials')
    } catch {
      return // coleção não existe nesta cópia do projeto
    }

    // 1) Enum do select `type` — SEM try/catch (falha visível se der erro).
    // Nota: no JSVM o getter `typeField.type` não devolve a string 'select'
    // (comparar lança a migration fora); basta o campo existir — é o único 'type'.
    const typeField = col.fields.getByName('type')
    if (!typeField) {
      throw new Error(
        '1775000009: campo type de study_materials não encontrado — verifique o schema.',
      )
    }
    const current = Array.from(typeField.values || [])
    const merged = current.slice()
    for (const v of ['Embed', 'HTML']) {
      if (!merged.includes(v)) merged.push(v)
    }
    if (merged.length !== current.length) {
      typeField.values = merged
      console.log('1775000009: enum type atualizado para', JSON.stringify(merged))
    }

    // 2) Reforça regras de escrita admin_master (idempotente, mesma forma da 1775000007).
    col.listRule = ID_AUTH
    col.viewRule = ID_AUTH
    col.createRule = `${ID_AUTH} && (${ADMIN_MASTER} || ${PROFESSOR})`
    col.updateRule = `${ID_AUTH} && (${ADMIN_MASTER} || ${PROFESSOR})`
    col.deleteRule = `${ID_AUTH} && ${ADMIN_MASTER}`

    app.save(col)
    console.log('1775000009: study_materials — Embed/HTML + regras admin_master aplicadas.')
  },
  (app) => {
    let col
    try {
      col = app.findCollectionByNameOrId('study_materials')
    } catch {
      return
    }
    const typeField = col.fields.getByName('type')
    if (typeField && typeField.type === 'select') {
      typeField.values = Array.from(typeField.values || []).filter(
        (v) => v !== 'Embed' && v !== 'HTML',
      )
      app.save(col)
    }
  },
)
