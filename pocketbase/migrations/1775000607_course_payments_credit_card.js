// Migração: checkout com cartão de crédito na collection course_payments.
// 1) method ganha a opção 'credito' (o hook asaas_lp_checkout grava 'credito'
//    para cartão, 'pix'/'boleto' já existentes).
// 2) Novo campo installments (number) — parcelas do cartão (1 a 12).
// Convenção JSVM: NUNCA .set() em Collection — atribuição direta de propriedades.

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('course_payments')

    const methodField = col.fields.getByName('method')
    if (methodField && methodField.values.indexOf('credito') === -1) {
      methodField.values.push('credito')
    }

    if (!col.fields.getByName('installments')) {
      col.fields.add(new NumberField({ name: 'installments', onlyInt: true, min: 1, max: 12 }))
    }

    app.save(col)
  },
  (app) => {
    const col = app.findCollectionByNameOrId('course_payments')

    const methodField = col.fields.getByName('method')
    if (methodField) {
      methodField.values = methodField.values.filter((v) => v !== 'credito')
    }

    const inst = col.fields.getByName('installments')
    if (inst) col.fields.removeByName('installments')

    app.save(col)
  },
)
