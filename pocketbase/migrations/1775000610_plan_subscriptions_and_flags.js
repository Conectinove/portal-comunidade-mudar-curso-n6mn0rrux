// Migração: plano de assinatura mensal (R$ 49,90) + recibo/cupom.
// 1) courses.included_in_plan (bool) — cursos inclusos no plano mensal.
// 2) course_payments.coupon_code (text) + course_payments.receipt_sent (bool)
//    — cupom usado e guarda anti-duplicidade do e-mail de recibo (FRENTE 4).
// 3) Coleção plan_subscriptions — assinaturas criadas pela landing
//    (leitura/escrita apenas server-side; regras nulas = só admins/API).
// Convenção JSVM: NUNCA .set() em Collection — atribuição direta/fields.add.

migrate(
  (app) => {
    // 1) courses.included_in_plan
    const courses = app.findCollectionByNameOrId('courses')
    if (!courses.fields.getByName('included_in_plan')) {
      courses.fields.add(new BoolField({ name: 'included_in_plan' }))
    }
    app.save(courses)

    // 2) course_payments: coupon_code + receipt_sent
    const cp = app.findCollectionByNameOrId('course_payments')
    if (!cp.fields.getByName('coupon_code')) {
      cp.fields.add(new TextField({ name: 'coupon_code', max: 60 }))
    }
    if (!cp.fields.getByName('receipt_sent')) {
      cp.fields.add(new BoolField({ name: 'receipt_sent' }))
    }
    app.save(cp)

    // 3) plan_subscriptions (só cria se não existir — findCollection lança se ausente)
    try {
      app.findCollectionByNameOrId('plan_subscriptions')
    } catch (_) {
      const col = new Collection({
        name: 'plan_subscriptions',
        type: 'base',
        listRule: null,
        viewRule: null,
        createRule: null,
        updateRule: null,
        deleteRule: null,
      })
      col.fields.add(new TextField({ name: 'user', max: 25 }))
      col.fields.add(new TextField({ name: 'email', max: 200 }))
      col.fields.add(new TextField({ name: 'name', max: 200 }))
      col.fields.add(new TextField({ name: 'cpf', max: 20 }))
      col.fields.add(new TextField({ name: 'asaas_customer_id', max: 60 }))
      col.fields.add(new TextField({ name: 'asaas_subscription_id', max: 60 }))
      col.fields.add(
        new SelectField({
          name: 'status',
          values: ['pending', 'active', 'canceled'],
          maxSelect: 1,
        }),
      )
      col.fields.add(new NumberField({ name: 'value', min: 0 }))
      col.fields.add(new TextField({ name: 'payment_type', max: 20 }))
      app.save(col)
    }
  },
  (app) => {
    try {
      const courses = app.findCollectionByNameOrId('courses')
      if (courses.fields.getByName('included_in_plan')) {
        courses.fields.removeByName('included_in_plan')
      }
      app.save(courses)
    } catch (e) {
      console.warn('[mig-1775000610] rollback courses:', e)
    }

    try {
      const cp = app.findCollectionByNameOrId('course_payments')
      if (cp.fields.getByName('coupon_code')) cp.fields.removeByName('coupon_code')
      if (cp.fields.getByName('receipt_sent')) cp.fields.removeByName('receipt_sent')
      app.save(cp)
    } catch (e) {
      console.warn('[mig-1775000610] rollback course_payments:', e)
    }

    try {
      const col = app.findCollectionByNameOrId('plan_subscriptions')
      app.delete(col)
    } catch (e) {
      console.warn('[mig-1775000610] rollback plan_subscriptions:', e)
    }
  },
)
