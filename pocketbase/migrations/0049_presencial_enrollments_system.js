migrate(
  (app) => {
    // 1. Criar coleção student_addresses
    let addressesCol = null
    try {
      addressesCol = app.findCollectionByNameOrId('student_addresses')
    } catch (_) {}

    if (!addressesCol) {
      addressesCol = new Collection({
        name: 'student_addresses',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'user',
            type: 'relation',
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
            cascadeDelete: false,
          },
          { name: 'student_cpf', type: 'text', max: 20 },
          { name: 'student_name', type: 'text', max: 200 },
          { name: 'cep', type: 'text', max: 20 },
          { name: 'logradouro', type: 'text', max: 200 },
          { name: 'numero', type: 'text', max: 50 },
          { name: 'complemento', type: 'text', max: 100 },
          { name: 'bairro', type: 'text', max: 100 },
          { name: 'cidade', type: 'text', max: 100 },
          { name: 'uf', type: 'text', max: 10 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_student_addresses_user ON student_addresses (user)',
          'CREATE INDEX idx_student_addresses_cpf ON student_addresses (student_cpf)',
        ],
      })
      app.save(addressesCol)
    }

    // 2. Criar coleção student_contracts
    let contractsCol = null
    try {
      contractsCol = app.findCollectionByNameOrId('student_contracts')
    } catch (_) {}

    if (!contractsCol) {
      const enrollmentsId = app.findCollectionByNameOrId('enrollments').id
      contractsCol = new Collection({
        name: 'student_contracts',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'enrollment',
            type: 'relation',
            collectionId: enrollmentsId,
            maxSelect: 1,
            cascadeDelete: false,
          },
          {
            name: 'user',
            type: 'relation',
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
            cascadeDelete: false,
          },
          { name: 'contract_number', type: 'text', max: 50 },
          { name: 'student_name', type: 'text', max: 200 },
          { name: 'student_email', type: 'email' },
          { name: 'student_cpf', type: 'text', max: 20 },
          { name: 'student_phone', type: 'text', max: 30 },
          { name: 'course_title', type: 'text', max: 200 },
          { name: 'class_name', type: 'text', max: 200 },
          { name: 'selected_day', type: 'text', max: 50 },
          { name: 'selected_time', type: 'text', max: 50 },
          { name: 'payment_method', type: 'text', max: 50 },
          { name: 'total_amount', type: 'number', min: 0 },
          { name: 'terms_accepted', type: 'bool' },
          { name: 'accepted_at', type: 'date' },
          { name: 'sent_email', type: 'bool' },
          { name: 'sent_whatsapp', type: 'bool' },
          { name: 'contract_html', type: 'editor' },
          {
            name: 'status',
            type: 'select',
            values: ['pendente', 'assinado', 'cancelado'],
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_student_contracts_enrollment ON student_contracts (enrollment)',
          'CREATE INDEX idx_student_contracts_cpf ON student_contracts (student_cpf)',
          'CREATE UNIQUE INDEX idx_student_contracts_number ON student_contracts (contract_number)',
        ],
      })
      app.save(contractsCol)
    }

    // 3. Adicionar novos campos em enrollments para suportar matrícula presencial completa
    const enrollments = app.findCollectionByNameOrId('enrollments')

    if (!enrollments.fields.getByName('student_phone')) {
      enrollments.fields.add(new TextField({ name: 'student_phone', max: 50 }))
    }
    if (!enrollments.fields.getByName('student_rg')) {
      enrollments.fields.add(new TextField({ name: 'student_rg', max: 30 }))
    }
    if (!enrollments.fields.getByName('student_birthdate')) {
      enrollments.fields.add(new TextField({ name: 'student_birthdate', max: 30 }))
    }
    if (!enrollments.fields.getByName('phone_secondary')) {
      enrollments.fields.add(new TextField({ name: 'phone_secondary', max: 50 }))
    }
    if (!enrollments.fields.getByName('attendance_day')) {
      enrollments.fields.add(new TextField({ name: 'attendance_day', max: 50 }))
    }
    if (!enrollments.fields.getByName('attendance_time')) {
      enrollments.fields.add(new TextField({ name: 'attendance_time', max: 50 }))
    }
    if (!enrollments.fields.getByName('enrollment_origin')) {
      enrollments.fields.add(new TextField({ name: 'enrollment_origin', max: 50 }))
    }
    if (!enrollments.fields.getByName('full_address')) {
      enrollments.fields.add(new TextField({ name: 'full_address', max: 500 }))
    }

    app.save(enrollments)

    // 4. Cadastrar / Assegurar Checkout Settings padrão para "matricula-presencial"
    let presencialCheckout = null
    try {
      presencialCheckout = app.findFirstRecordByData(
        'checkout_settings',
        'slug',
        'matricula-presencial',
      )
    } catch (_) {}

    if (!presencialCheckout) {
      const checkoutCol = app.findCollectionByNameOrId('checkout_settings')
      const rec = new Record(checkoutCol)
      rec.set('slug', 'matricula-presencial')
      rec.set('header_title', 'Checkout MudarCurso · Matrículas Presenciais')
      rec.set('course_slug', 'descubra-seu-proposito')
      rec.set('badge_category', 'Curso')
      rec.set('badge_discount', '-50% OFF')
      rec.set('product_title', 'Descubra Seu Propósito: Da Paixão ao Negócio Lucrativo')
      rec.set(
        'product_description',
        'Um curso completo para identificar sua paixão, validar sua ideia e criar um negócio real.',
      )
      rec.set(
        'product_image_url',
        'https://img.usecurling.com/p/800/600?q=students%20group%20classroom%20laptop&color=violet',
      )
      rec.set('benefits', [
        'Acesso vitalício a todas as aulas',
        'Exercícios práticos com feedback',
        'Comunidade exclusiva de alunos',
        'Certificado de conclusão',
        'Suporte direto com o instrutor',
      ])
      rec.set('original_price', 397.0)
      rec.set('promo_price', 197.0)
      rec.set('max_installments', 12)
      rec.set('interest_free_installments', 12)
      rec.set('monthly_interest_rate', 0)
      rec.set('bank_slip_note: ', 'Boleto bancário em até 12x ou à vista.')
      rec.set('bump_enabled', true)
      rec.set('bump_badge', 'Oferta Especial')
      rec.set('bump_title', 'Order Bump')
      rec.set('bump_description', 'Adicione materiais complementares exclusivos e mentoria')
      rec.set('bump_price', 75.0)
      rec.set('bump_highlight_tag', 'Material Prático')
      rec.set('warranty_enabled', true)
      rec.set('warranty_days', 7)
      rec.set('warranty_title', 'Garantia total')
      rec.set('warranty_text', 'Satisfação garantida ou seu investimento de volta.')
      rec.set('countdown_enabled', true)
      rec.set('countdown_label', 'Oferta expira em:')
      rec.set('countdown_duration_minutes', 20880) // 14 dias e 12 horas aprox
      rec.set('show_social_proof', true)
      rec.set('social_proof_text', '140 vagas por turma')
      rec.set('show_security_badge', true)
      rec.set('security_badge_text', 'Pagamento seguro · Dados protegidos · Garantia total')
      rec.set('published', true)
      app.save(rec)
    }
  },
  (app) => {
    try {
      const addresses = app.findCollectionByNameOrId('student_addresses')
      app.delete(addresses)
    } catch (_) {}
    try {
      const contracts = app.findCollectionByNameOrId('student_contracts')
      app.delete(contracts)
    } catch (_) {}
  },
)
