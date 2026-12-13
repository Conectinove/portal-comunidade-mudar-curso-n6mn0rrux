// Migração 1775001000 (Frentes 2 e 3):
// - course_payments: campo "origin" (normal | renewal) para marcar cobranças de renovação
//   de matrícula, sem tocar em nenhum campo existente.
// - enrollments: campos de controle de renovação e de lembretes de parcela:
//   last_renewal_at, renewals_count, last_reminder_sent_at.
migrate(
  (app) => {
    const payments = app.findCollectionByNameOrId('course_payments')
    if (!payments.fields.getByName('origin')) {
      payments.fields.add(
        new SelectField({
          name: 'origin',
          maxSelect: 1,
          values: ['normal', 'renewal'],
        }),
      )
      app.save(payments)
    }

    const enrollments = app.findCollectionByNameOrId('enrollments')
    let changed = false
    if (!enrollments.fields.getByName('last_renewal_at')) {
      enrollments.fields.add(new DateField({ name: 'last_renewal_at' }))
      changed = true
    }
    if (!enrollments.fields.getByName('renewals_count')) {
      enrollments.fields.add(new NumberField({ name: 'renewals_count' }))
      changed = true
    }
    if (!enrollments.fields.getByName('last_reminder_sent_at')) {
      enrollments.fields.add(new DateField({ name: 'last_reminder_sent_at' }))
      changed = true
    }
    if (changed) app.save(enrollments)
  },
  (app) => {
    const payments = app.findCollectionByNameOrId('course_payments')
    const origin = payments.fields.getByName('origin')
    if (origin) payments.fields.remove(origin)
    app.save(payments)

    const enrollments = app.findCollectionByNameOrId('enrollments')
    const toRemove = ['last_renewal_at', 'renewals_count', 'last_reminder_sent_at']
    toRemove.forEach((name) => {
      const f = enrollments.fields.getByName(name)
      if (f) enrollments.fields.remove(f)
    })
    app.save(enrollments)
  },
)
