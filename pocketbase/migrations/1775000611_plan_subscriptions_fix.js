// Migração corretiva (complementa a 1775000610, que aplicou no live somente
// courses.included_in_plan + course_payments.coupon_code/receipt_sent — a coleção
// plan_subscriptions NÃO chegou a ser criada no live).
// Idempotente: recria plan_subscriptions com os campos que o hook
// asaas_plan_subscription.js e o webhook realmente usam.
// Convenção JSVM: NUNCA .set() em Collection — fields.add.

migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('plan_subscriptions')
      return // já existe — nada a fazer
    } catch (_) {
      // não existe — cria abaixo
    }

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
    col.fields.add(new TextField({ name: 'coupon_code', max: 60 }))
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
    console.log('[mig-1775000611] plan_subscriptions criada')
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('plan_subscriptions')
      app.delete(col)
    } catch (e) {
      console.warn('[mig-1775000611] rollback plan_subscriptions:', e)
    }
  },
)
