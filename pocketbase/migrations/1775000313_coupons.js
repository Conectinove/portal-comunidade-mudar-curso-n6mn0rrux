// Cupons de desconto do portal (usados no checkout premium e no de cursos).
// Coleção espelha o contrato já consumido pelo asaas_course_checkout.js:
//   code (texto único), discount_type (percentage|fixed), discount_value (number),
//   active (bool). Admin gerencia em /gestao > cupons.
migrate(
  (app) => {
    // findCollectionByNameOrId LANÇA 'sql: no rows in result set' quando a coleção
    // não existe (JSVM) — nunca usar o retorno como booleano.
    let existing = null
    try {
      existing = app.findCollectionByNameOrId('coupons')
    } catch (_) {}
    if (!existing) {
      const col = new Collection({
        name: 'coupons',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: '',
        updateRule: '',
        deleteRule: '',
        fields: [
          { name: 'code', type: 'text', required: true, presentable: true },
          { name: 'discount_type', type: 'select', values: ['percentage', 'fixed'], maxSelect: 1 },
          { name: 'discount_value', type: 'number' },
          { name: 'active', type: 'bool' },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_coupons_code ON coupons (code)'],
      })
      app.save(col)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('coupons')
      app.delete(col)
    } catch (_) {}
  },
)
