migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('enrollment_financial_rules')
    } catch (_) {}

    if (!col) {
      col = new Collection({
        name: 'enrollment_financial_rules',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.email = 'ronaldoconectinove@gmail.com')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.email = 'ronaldoconectinove@gmail.com')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.email = 'ronaldoconectinove@gmail.com')",
        fields: [
          { name: 'rule_key', type: 'text', required: true, max: 100 },
          // Aba 1: Parcelamento & Automações
          { name: 'max_installments', type: 'number', min: 1, max: 48 },
          { name: 'min_installment_value', type: 'number', min: 0 },
          { name: 'enrollment_fee', type: 'number', min: 0 },
          { name: 'pro_rata_enabled', type: 'bool' },
          { name: 'auto_generate_carne', type: 'bool' },
          { name: 'send_payment_reminder', type: 'bool' },
          { name: 'reminder_days_before', type: 'number', min: 0, max: 60 },
          { name: 'auto_suspension_overdue', type: 'bool' },
          { name: 'suspension_days_after_due', type: 'number', min: 1, max: 365 },
          // Aba 2: Descontos
          { name: 'max_discount_percentage', type: 'number', min: 0, max: 100 },
          { name: 'pix_discount_percentage', type: 'number', min: 0, max: 100 },
          { name: 'family_discount_percentage', type: 'number', min: 0, max: 100 },
          { name: 'cash_discount_percentage', type: 'number', min: 0, max: 100 },
          // Aba 3: Multas & Juros
          { name: 'late_fee_percentage', type: 'number', min: 0, max: 100 },
          { name: 'monthly_interest_percentage', type: 'number', min: 0, max: 100 },
          { name: 'grace_period_days', type: 'number', min: 0, max: 60 },
          { name: 'exemption_policy', type: 'text', max: 2000 },
          // Aba 4: Taxas
          { name: 'material_fee', type: 'number', min: 0 },
          { name: 'certificate_fee', type: 'number', min: 0 },
          { name: 'class_replacement_fee', type: 'number', min: 0 },
          // Aba 5: Políticas
          { name: 'refund_policy_text', type: 'editor' },
          { name: 'full_refund_days', type: 'number', min: 0, max: 90 },
          { name: 'allow_course_lock', type: 'bool' },
          { name: 'overdue_suspension_rules_text', type: 'editor' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_financial_rules_key ON enrollment_financial_rules (rule_key)',
        ],
      })
      app.save(col)
    }

    // Semear registro default
    try {
      app.findFirstRecordByData('enrollment_financial_rules', 'rule_key', 'default_rules')
    } catch (_) {
      const rec = new Record(col)
      rec.set('rule_key', 'default_rules')
      // Conforme Tela 3
      rec.set('max_installments', 12)
      rec.set('min_installment_value', 50)
      rec.set('enrollment_fee', 0)
      rec.set('pro_rata_enabled', true)
      rec.set('auto_generate_carne', true)
      rec.set('send_payment_reminder', true)
      rec.set('reminder_days_before', 3)
      rec.set('auto_suspension_overdue', true)
      rec.set('suspension_days_after_due', 30)

      // Descontos
      rec.set('max_discount_percentage', 30)
      rec.set('pix_discount_percentage', 10)
      rec.set('family_discount_percentage', 15)
      rec.set('cash_discount_percentage', 10)

      // Multas & Juros
      rec.set('late_fee_percentage', 2)
      rec.set('monthly_interest_percentage', 1)
      rec.set('grace_period_days', 3)
      rec.set(
        'exemption_policy',
        'Isenção de juros mediante comprovação médica ou acordo prévio formalizado com a coordenação financeira em até 5 dias úteis.',
      )

      // Taxas
      rec.set('material_fee', 0)
      rec.set('certificate_fee', 0)
      rec.set('class_replacement_fee', 35)

      // Políticas
      rec.set(
        'refund_policy_text',
        '<p>O cancelamento da matrícula e reembolso integral podem ser solicitados em até <strong>7 dias</strong> após a confirmação da compra ou início das aulas, em conformidade com o Código de Defesa do Consumidor.</p><p>Após esse prazo, o reembolso é proporcional às aulas ainda não ministradas com retenção de taxa administrativa de 10%.</p>',
      )
      rec.set('full_refund_days', 7)
      rec.set('allow_course_lock', true)
      rec.set(
        'overdue_suspension_rules_text',
        '<p>Alunos com mensalidades vencidas há mais de <strong>30 dias</strong> terão o acesso presencial e ao ambiente EAD temporariamente suspensos até regularização do débito ou formalização de acordo no polo de ensino.</p>',
      )
      app.save(rec)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('enrollment_financial_rules')
      app.delete(col)
    } catch (_) {}
  },
)
