migrate(
  (app) => {
    const enrollmentsCol = app.findCollectionByNameOrId('enrollments')

    if (!enrollmentsCol.fields.getByName('due_date')) {
      enrollmentsCol.fields.add(new DateField({ name: 'due_date' }))
    }
    if (!enrollmentsCol.fields.getByName('billing_type')) {
      enrollmentsCol.fields.add(new TextField({ name: 'billing_type', max: 50 }))
    }
    if (!enrollmentsCol.fields.getByName('bank_slip_code')) {
      enrollmentsCol.fields.add(new TextField({ name: 'bank_slip_code', max: 200 }))
    }
    if (!enrollmentsCol.fields.getByName('pix_qr_code')) {
      enrollmentsCol.fields.add(new TextField({ name: 'pix_qr_code', max: 2000 }))
    }
    if (!enrollmentsCol.fields.getByName('pix_copy_paste')) {
      enrollmentsCol.fields.add(new TextField({ name: 'pix_copy_paste', max: 2000 }))
    }

    app.save(enrollmentsCol)
  },
  (app) => {
    const enrollmentsCol = app.findCollectionByNameOrId('enrollments')
    const toRemove = ['due_date', 'billing_type', 'bank_slip_code', 'pix_qr_code', 'pix_copy_paste']
    toRemove.forEach((name) => {
      const f = enrollmentsCol.fields.getByName(name)
      if (f) enrollmentsCol.fields.remove(f)
    })
    app.save(enrollmentsCol)
  },
)
