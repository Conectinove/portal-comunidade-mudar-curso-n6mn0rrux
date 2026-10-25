migrate(
  (app) => {
    // 1. Criar coleção course_payments para pagamentos de cursos via Asaas
    try {
      const existing = app.findCollectionByNameOrId('course_payments')
      if (existing) {
        return
      }
    } catch (_) {}

    const usersCol = app.findCollectionByNameOrId('users')
    const coursesCol = app.findCollectionByNameOrId('courses')

    const coursePayments = new Collection({
      name: 'course_payments',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
      viewRule:
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.role = 'admin_master'",
      deleteRule: "@request.auth.role = 'admin_master'",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: usersCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'course',
          type: 'relation',
          required: true,
          collectionId: coursesCol.id,
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'amount',
          type: 'number',
          required: true,
        },
        {
          name: 'currency',
          type: 'text',
          required: false,
        },
        {
          name: 'method',
          type: 'select',
          required: true,
          values: ['pix', 'cartao', 'boleto'],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['pending', 'confirmed', 'expired', 'refunded', 'cancelled'],
          maxSelect: 1,
        },
        {
          name: 'asaas_payment_id',
          type: 'text',
          required: false,
        },
        {
          name: 'asaas_customer_id',
          type: 'text',
          required: false,
        },
        {
          name: 'invoice_url',
          type: 'text',
          required: false,
        },
        {
          name: 'bank_slip_url',
          type: 'text',
          required: false,
        },
        {
          name: 'bank_slip_code',
          type: 'text',
          required: false,
        },
        {
          name: 'pix_qrcode_payload',
          type: 'text',
          required: false,
        },
        {
          name: 'pix_qrcode_image',
          type: 'text',
          required: false,
        },
        {
          name: 'paid_at',
          type: 'date',
          required: false,
        },
        {
          name: 'attempts',
          type: 'number',
          required: false,
        },
        {
          name: 'metadata',
          type: 'json',
          required: false,
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE INDEX idx_cp_user ON course_payments (user)',
        'CREATE INDEX idx_cp_course ON course_payments (course)',
        'CREATE INDEX idx_cp_status ON course_payments (status)',
        'CREATE INDEX idx_cp_asaas_id ON course_payments (asaas_payment_id)',
      ],
    })

    app.save(coursePayments)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('course_payments')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
