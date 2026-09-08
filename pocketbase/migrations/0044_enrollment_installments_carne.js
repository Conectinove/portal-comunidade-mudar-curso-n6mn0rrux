migrate(
  (app) => {
    const enrollments = app.findCollectionByNameOrId('enrollments')

    if (!enrollments.fields.getByName('asaas_installment_id')) {
      enrollments.fields.add(
        new TextField({
          name: 'asaas_installment_id',
          max: 100,
        }),
      )
    }

    if (!enrollments.fields.getByName('installment_count')) {
      enrollments.fields.add(
        new NumberField({
          name: 'installment_count',
          min: 1,
          max: 24,
          onlyInt: true,
        }),
      )
    }

    if (!enrollments.fields.getByName('installment_value')) {
      enrollments.fields.add(
        new NumberField({
          name: 'installment_value',
          min: 0,
        }),
      )
    }

    if (!enrollments.fields.getByName('installment_data')) {
      enrollments.fields.add(
        new JSONField({
          name: 'installment_data',
          maxSize: 524288, // 512KB
        }),
      )
    }

    app.save(enrollments)

    try {
      enrollments.addIndex('idx_enrollments_installment_id', false, 'asaas_installment_id', '')
      app.save(enrollments)
    } catch (_) {}
  },
  (app) => {
    const enrollments = app.findCollectionByNameOrId('enrollments')
    try {
      enrollments.removeIndex('idx_enrollments_installment_id')
    } catch (_) {}

    const f1 = enrollments.fields.getByName('asaas_installment_id')
    if (f1) enrollments.fields.removeById(f1.id)
    const f2 = enrollments.fields.getByName('installment_count')
    if (f2) enrollments.fields.removeById(f2.id)
    const f3 = enrollments.fields.getByName('installment_value')
    if (f3) enrollments.fields.removeById(f3.id)
    const f4 = enrollments.fields.getByName('installment_data')
    if (f4) enrollments.fields.removeById(f4.id)

    app.save(enrollments)
  },
)
