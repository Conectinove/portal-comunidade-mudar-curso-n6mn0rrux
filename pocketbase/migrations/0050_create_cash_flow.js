migrate(
  (app) => {
    let cashFlowCol = null
    try {
      cashFlowCol = app.findCollectionByNameOrId('cash_flow')
    } catch (_) {}

    if (!cashFlowCol) {
      const usersColId = '_pb_users_auth_'
      let enrollmentsColId = null
      try {
        enrollmentsColId = app.findCollectionByNameOrId('enrollments').id
      } catch (_) {}

      const adminRule =
        "@request.auth.id != '' && (@request.auth.role = 'admin' || @request.auth.email = 'ronaldoconectinove@gmail.com')"

      const fields = [
        {
          name: 'type',
          type: 'select',
          values: ['entrada', 'saida'],
          maxSelect: 1,
          required: true,
        },
        {
          name: 'category',
          type: 'select',
          values: [
            'matricula',
            'mensalidade',
            'material',
            'servicos',
            'salarios_professores',
            'infraestrutura_polo',
            'marketing_trafego',
            'tecnologia_software',
            'impostos_taxas',
            'outros',
          ],
          maxSelect: 1,
          required: true,
        },
        { name: 'description', type: 'text', required: true, max: 300 },
        { name: 'amount', type: 'number', required: true, min: 0 },
        { name: 'entry_date', type: 'date', required: true },
        {
          name: 'payment_method',
          type: 'select',
          values: ['PIX', 'CARTAO', 'BOLETO', 'DINHEIRO', 'TRANSFERENCIA', 'OUTRO'],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          values: ['realizado', 'previsto', 'cancelado'],
          maxSelect: 1,
        },
        {
          name: 'enrollment',
          type: 'relation',
          collectionId: enrollmentsColId,
          maxSelect: 1,
          cascadeDelete: false,
        },
        {
          name: 'created_by',
          type: 'relation',
          collectionId: usersColId,
          maxSelect: 1,
          cascadeDelete: false,
        },
        { name: 'asaas_payment_id', type: 'text', max: 80 },
        { name: 'receipt_url', type: 'text', max: 500 },
        { name: 'notes', type: 'text', max: 500 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ]

      cashFlowCol = new Collection({
        name: 'cash_flow',
        type: 'base',
        listRule: adminRule,
        viewRule: adminRule,
        createRule: adminRule,
        updateRule: adminRule,
        deleteRule: adminRule,
        fields: fields,
      })

      app.save(cashFlowCol)
    }

    // Se já existirem matrículas pagas, popular entradas iniciais no fluxo de caixa se a tabela estiver vazia
    try {
      const count = app.countRecords('cash_flow')
      if (count === 0) {
        const paidEnrollments = app.findRecordsByFilter(
          'enrollments',
          'payment_status = "paga"',
          '-created',
          20,
          0,
        )
        const cashFlowCollection = app.findCollectionByNameOrId('cash_flow')

        for (const enr of paidEnrollments) {
          const rec = new Record(cashFlowCollection)
          rec.set('type', 'entrada')
          rec.set('category', 'matricula')
          const sName = enr.getString('student_name') || 'Aluno'
          const cSlug = enr.getString('product_slug') || 'SERPRÓ / Presencial'
          rec.set('description', `Recebimento Matrícula - ${sName} (${cSlug})`)
          rec.set('amount', enr.getInt('amount') || 197.0)
          const pDate =
            enr.getString('paid_at') || enr.getString('created') || new Date().toISOString()
          rec.set('entry_date', pDate)
          let bType = (enr.getString('billing_type') || 'PIX').toUpperCase()
          if (!['PIX', 'CARTAO', 'BOLETO', 'DINHEIRO', 'TRANSFERENCIA', 'OUTRO'].includes(bType)) {
            bType = 'PIX'
          }
          rec.set('payment_method', bType)
          rec.set('status', 'realizado')
          rec.set('enrollment', enr.id)
          rec.set('asaas_payment_id', enr.getString('asaas_payment_id'))
          rec.set('notes', 'Lançamento automático de matrícula confirmada')
          app.save(rec)
        }

        // Lançar despesas operacionais do polo para contexto real
        const despesa1 = new Record(cashFlowCollection)
        despesa1.set('type', 'saida')
        despesa1.set('category', 'infraestrutura_polo')
        despesa1.set('description', 'Manutenção e internet fibra dedicada Polo Presencial')
        despesa1.set('amount', 249.9)
        despesa1.set('entry_date', new Date().toISOString())
        despesa1.set('payment_method', 'PIX')
        despesa1.set('status', 'realizado')
        despesa1.set('notes', 'Despesa mensal infraestrutura')
        app.save(despesa1)

        const despesa2 = new Record(cashFlowCollection)
        despesa2.set('type', 'saida')
        despesa2.set('category', 'marketing_trafego')
        despesa2.set('description', 'Campanha de divulgação Google & Meta Ads Turma Presencial')
        despesa2.set('amount', 350.0)
        despesa2.set('entry_date', new Date().toISOString())
        despesa2.set('payment_method', 'CARTAO')
        despesa2.set('status', 'realizado')
        despesa2.set('notes', 'Captação presencial')
        app.save(despesa2)
      }
    } catch (seedErr) {
      console.log('Aviso ao semear cash_flow:', seedErr)
    }
  },
  (app) => {
    try {
      const cashFlow = app.findCollectionByNameOrId('cash_flow')
      app.delete(cashFlow)
    } catch (_) {}
  },
)
