migrate(
  (app) => {
    // 1. Atualizar a coleção student_contracts
    const contractsCol = app.findCollectionByNameOrId('student_contracts')

    // Modificar o select de status para incluir 'com_problema'
    const statusField = contractsCol.fields.getByName('status')
    if (statusField) {
      statusField.values = ['pendente', 'assinado', 'com_problema', 'cancelado']
      statusField.maxSelect = 1
    }

    if (!contractsCol.fields.getByName('signature_code')) {
      contractsCol.fields.add(new TextField({ name: 'signature_code', max: 50 }))
    }
    if (!contractsCol.fields.getByName('student_login')) {
      contractsCol.fields.add(new TextField({ name: 'student_login', max: 100 }))
    }
    if (!contractsCol.fields.getByName('student_password')) {
      contractsCol.fields.add(new TextField({ name: 'student_password', max: 100 }))
    }
    if (!contractsCol.fields.getByName('ead_url')) {
      contractsCol.fields.add(new TextField({ name: 'ead_url', max: 200 }))
    }
    if (!contractsCol.fields.getByName('original_amount')) {
      contractsCol.fields.add(new NumberField({ name: 'original_amount', min: 0 }))
    }
    if (!contractsCol.fields.getByName('discount_amount')) {
      contractsCol.fields.add(new NumberField({ name: 'discount_amount', min: 0 }))
    }
    if (!contractsCol.fields.getByName('installments_count')) {
      contractsCol.fields.add(new NumberField({ name: 'installments_count', min: 0 }))
    }
    if (!contractsCol.fields.getByName('course_type')) {
      contractsCol.fields.add(new TextField({ name: 'course_type', max: 50 }))
    }
    if (!contractsCol.fields.getByName('issued_at')) {
      contractsCol.fields.add(new DateField({ name: 'issued_at' }))
    }

    app.save(contractsCol)

    // 2. Criar coleção contract_settings para persistir as abas do editor e configurações de assinatura
    let contractSettingsCol = null
    try {
      contractSettingsCol = app.findCollectionByNameOrId('contract_settings')
    } catch (_) {}

    if (!contractSettingsCol) {
      contractSettingsCol = new Collection({
        name: 'contract_settings',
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
          { name: 'setting_key', type: 'text', required: true, max: 100 },
          { name: 'show_logo', type: 'bool' },
          { name: 'show_director_signature', type: 'bool' },
          { name: 'director_name', type: 'text', max: 200 },
          { name: 'director_role', type: 'text', max: 200 },
          { name: 'include_qr_code', type: 'bool' },
          { name: 'include_signature_number', type: 'bool' },
          { name: 'code_prefix', type: 'text', max: 30 },
          { name: 'ead_default_url', type: 'text', max: 300 },
          { name: 'contract_template', type: 'editor' },
          { name: 'reminders_due_day', type: 'number', min: 1, max: 31 },
          { name: 'reminders_advance_days', type: 'number', min: 0, max: 30 },
          { name: 'whatsapp_reminder_template', type: 'text', max: 2000 },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_contract_settings_key ON contract_settings (setting_key)',
        ],
      })
      app.save(contractSettingsCol)
    }

    // Semear configuração padrão
    try {
      app.findFirstRecordByData('contract_settings', 'setting_key', 'default_settings')
    } catch (_) {
      const rec = new Record(contractSettingsCol)
      rec.set('setting_key', 'default_settings')
      rec.set('show_logo', true)
      rec.set('show_director_signature', true)
      rec.set('director_name', 'Diretor(a) Geral')
      rec.set('director_role', 'Diretor(a) de Ensino - Conectinove')
      rec.set('include_qr_code', true)
      rec.set('include_signature_number', true)
      rec.set('code_prefix', 'MDC')
      rec.set('ead_default_url', 'http://ead.conectinove.com.br')
      rec.set(
        'contract_template',
        `<p><strong>CONTRATO DE PRESTAÇÃO DE SERVIÇOS EDUCACIONAIS</strong></p>
<p><strong>Número do contrato:</strong> {{numero_contrato}}</p>
<p><strong>Login do aluno:</strong> {{login_aluno}}</p>
<p><strong>Senha do aluno:</strong> {{senha_aluno}}</p>
<p>{{ead_url}}</p>
<hr />
<p>Pelo presente instrumento particular de prestação de serviços educacionais, de um lado Comunidade MudarCurso / Conectinove, e de outro lado o(a) aluno(a) <strong>{{nome_aluno}}</strong>, inscrito no CPF nº <strong>{{cpf_aluno}}</strong>, têm entre si justo e acertado a matrícula no curso presencial <strong>{{nome_curso}}</strong>.</p>
<p><strong>Valor Total:</strong> R$ {{valor_total}} | <strong>Desconto:</strong> R$ {{desconto}} | <strong>Valor Final:</strong> R$ {{valor_final}}</p>
<p><strong>Condições de Pagamento:</strong> {{parcelamento}} via {{forma_pagamento}}.</p>`,
      )
      rec.set('reminders_due_day', 10)
      rec.set('reminders_advance_days', 3)
      rec.set(
        'whatsapp_reminder_template',
        `Olá, {{nome}}! 📚 Lembramos que sua mensalidade referente ao curso {{curso}} tem vencimento em {{vencimento}}, no valor de R$ {{valor}}. Evite juros acessando a 2ª via: {{link}}`,
      )
      app.save(rec)
    }

    // 3. Semear a Matrícula e Contrato de Teste Fiéis à CAPTURA 2: Janete Muller Henz
    // CTR-202608-N4UCS1, Valor Total R$ 249,99, Desconto R$ 50,00, Valor Final R$ 199,99, 4x boleto, status 'com_problema'
    let janeteUser = null
    try {
      janeteUser = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
    } catch (_) {
      try {
        const usersCol = app.findCollectionByNameOrId('users')
        janeteUser = new Record(usersCol)
        janeteUser.setEmail('janete.henz@mudarcurso.com.br')
        janeteUser.setPassword('Skip@Pass123')
        janeteUser.setVerified(true)
        janeteUser.set('name', 'Janete Muller Henz')
        janeteUser.set('role', 'member')
        janeteUser.set('phone', '(69) 98412-9320')
        app.save(janeteUser)
      } catch (_) {}
    }

    // Obter ou criar curso
    let infoCourse = null
    try {
      infoCourse = app.findFirstRecordByData('courses', 'slug', 'domine-informatica')
    } catch (_) {
      const coursesCol = app.findCollectionByNameOrId('courses')
      infoCourse = new Record(coursesCol)
      infoCourse.set('title', 'Domine a Informática: Formação Essencial com Certificado')
      infoCourse.set('slug', 'domine-informatica')
      infoCourse.set(
        'description',
        'Formação essencial em informática presencial e prática com certificação oficial.',
      )
      infoCourse.set('price', 249.99)
      infoCourse.set('active', true)
      app.save(infoCourse)
    }

    // Obter ou criar turma
    let infoClass = null
    try {
      const classes = app.findRecordsByFilter(
        'course_classes',
        'course = "' + infoCourse.id + '"',
        'created',
        1,
        0,
      )
      if (classes.length > 0) infoClass = classes[0]
    } catch (_) {}

    if (!infoClass) {
      const classesCol = app.findCollectionByNameOrId('course_classes')
      infoClass = new Record(classesCol)
      infoClass.set('name', 'Informática Essencial — Turma Sab-Manhã')
      infoClass.set('course', infoCourse.id)
      infoClass.set('schedule_days', 'Sábado')
      infoClass.set('schedule_start_time', '08:30')
      infoClass.set('schedule_end_time', '12:00')
      infoClass.set('status', 'ativa')
      app.save(infoClass)
    }

    // Criar ou atualizar matrícula da Janete Muller Henz
    let janeteEnrollment = null
    try {
      janeteEnrollment = app.findFirstRecordByData(
        'enrollments',
        'access_code',
        'CTR-202608-N4UCS1',
      )
    } catch (_) {
      const enrCol = app.findCollectionByNameOrId('enrollments')
      janeteEnrollment = new Record(enrCol)
      janeteEnrollment.set(
        'student',
        janeteUser
          ? janeteUser.id
          : app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com').id,
      )
      janeteEnrollment.set('class', infoClass.id)
      janeteEnrollment.set('course', infoCourse.id)
      janeteEnrollment.set('access_code', 'CTR-202608-N4UCS1')
      janeteEnrollment.set('payment_status', 'pendente')
      janeteEnrollment.set('amount', 199.99)
      janeteEnrollment.set('discount_amount', 50.0)
      janeteEnrollment.set('student_name', 'Janete Muller Henz')
      janeteEnrollment.set('student_email', 'ronaldoconectinove@gmail.com')
      janeteEnrollment.set('student_cpf', '854.892.982-00')
      janeteEnrollment.set('student_phone', '(69) 98412-9320')
      janeteEnrollment.set('billing_type', 'BOLETO')
      janeteEnrollment.set('installment_count', 4)
      janeteEnrollment.set('installment_value', 49.99)
      janeteEnrollment.set('attendance_day', 'Sábado')
      janeteEnrollment.set('attendance_time', 'Manhã (08:30 - 12:00)')
      janeteEnrollment.set('enrollment_origin', 'presencial')
      janeteEnrollment.set('full_address', 'Av. 25 de Agosto, 4520, Centro, Rolim de Moura - RO')
      app.save(janeteEnrollment)
    }

    // Criar contrato CTR-202608-N4UCS1
    try {
      app.findFirstRecordByData('student_contracts', 'contract_number', 'CTR-202608-N4UCS1')
    } catch (_) {
      const cRec = new Record(contractsCol)
      cRec.set('enrollment', janeteEnrollment.id)
      cRec.set('user', janeteEnrollment.getString('student'))
      cRec.set('contract_number', 'CTR-202608-N4UCS1')
      cRec.set('signature_code', 'MDC-202608-N4UCS1')
      cRec.set('student_name', 'Janete Muller Henz')
      cRec.set('student_email', 'ronaldoconectinove@gmail.com')
      cRec.set('student_cpf', '854.892.982-00')
      cRec.set('student_phone', '(69) 98412-9320')
      cRec.set('course_title', 'Domine a Informática: Formação Essencial com Certificado')
      cRec.set('class_name', 'Informática Essencial — Turma Sab-Manhã')
      cRec.set('course_type', 'Presencial')
      cRec.set('selected_day', 'Sábado')
      cRec.set('selected_time', '08:30 - 12:00')
      cRec.set('payment_method', '4x boleto')
      cRec.set('original_amount', 249.99)
      cRec.set('discount_amount', 50.0)
      cRec.set('total_amount', 199.99)
      cRec.set('installments_count', 4)
      cRec.set('terms_accepted', true)
      cRec.set('accepted_at', '2026-08-14 15:16:00.000Z')
      cRec.set('issued_at', '2026-08-14 15:16:00.000Z')
      // Deixar login e senha vazios para reproduzir exatamente o status "Com Problema" da Captura 2
      cRec.set('student_login', '')
      cRec.set('student_password', '')
      cRec.set('ead_url', 'http://ead.conectinove.com.br')
      cRec.set('status', 'com_problema')
      cRec.set(
        'contract_html',
        `<p>Número do contrato: CTR-202608-N4UCS1</p>
<p>Login do aluno: </p>
<p>Senha do aluno: </p>
<p>http://ead.conectinove.com.br</p>`,
      )
      app.save(cRec)
    }

    // 4. Semear parcelas e movimentações no cash_flow para refletir exatamente os dados da CAPTURA 3
    // Captura 3 mostra:
    // Receita Prevista do mês atual: R$ 83,90
    // Receita Realizada: R$ 0,00 (0% do previsto)
    // Inadimplente: R$ 81,71 (2 parcelas em atraso)
    // Saldo Caixa: R$ 0,00
    // Donut Status de Pagamentos: Pago: 2 | Pendente: 22 | Atrasado: 2
    const cashFlowCol = app.findCollectionByNameOrId('cash_flow')

    // Verificar se já temos parcelas semeadas para a captura 3
    const testNote = 'SEED_CAPTURA_3_FINANCIAL_KPI'
    const existingSeed = app.findRecordsByFilter(
      'cash_flow',
      'notes ~ "' + testNote + '"',
      'created',
      1,
      0,
    )

    if (existingSeed.length === 0) {
      // A. Duas parcelas em atraso (inadimplente somando R$ 81,71: ex: 40,85 + 40,86)
      const pAtraso1 = new Record(cashFlowCol)
      pAtraso1.set('type', 'entrada')
      pAtraso1.set('category', 'mensalidade')
      pAtraso1.set('description', 'Mensalidade Janete Muller Henz (Parc 1/4 - Atrasada)')
      pAtraso1.set('amount', 40.85)
      pAtraso1.set('entry_date', '2026-08-10 10:00:00.000Z')
      pAtraso1.set('payment_method', 'BOLETO')
      pAtraso1.set('status', 'previsto')
      pAtraso1.set('notes', testNote + ' | ATRASADA | Inadimplência Aluno Janete')
      app.save(pAtraso1)

      const pAtraso2 = new Record(cashFlowCol)
      pAtraso2.set('type', 'entrada')
      pAtraso2.set('category', 'mensalidade')
      pAtraso2.set('description', 'Mensalidade Carlos Eduardo (Parc 2/6 - Atrasada)')
      pAtraso2.set('amount', 40.86)
      pAtraso2.set('entry_date', '2026-08-20 10:00:00.000Z')
      pAtraso2.set('payment_method', 'BOLETO')
      pAtraso2.set('status', 'previsto')
      pAtraso2.set('notes', testNote + ' | ATRASADA | Inadimplência Aluno Carlos')
      app.save(pAtraso2)

      // B. Duas parcelas pagas (histórico)
      const pPaga1 = new Record(cashFlowCol)
      pPaga1.set('type', 'entrada')
      pPaga1.set('category', 'mensalidade')
      pPaga1.set('description', 'Mensalidade Concluída - Marcos Vinicius (Parc 1/2)')
      pPaga1.set('amount', 98.5)
      pPaga1.set('entry_date', '2026-07-15 14:00:00.000Z')
      pPaga1.set('payment_method', 'PIX')
      pPaga1.set('status', 'realizado')
      pPaga1.set('notes', testNote + ' | PAGA')
      app.save(pPaga1)

      const pPaga2 = new Record(cashFlowCol)
      pPaga2.set('type', 'entrada')
      pPaga2.set('category', 'mensalidade')
      pPaga2.set('description', 'Mensalidade Concluída - Amanda Souza (Parc 1/3)')
      pPaga2.set('amount', 75.0)
      pPaga2.set('entry_date', '2026-07-28 16:30:00.000Z')
      pPaga2.set('payment_method', 'CARTAO')
      pPaga2.set('status', 'realizado')
      pPaga2.set('notes', testNote + ' | PAGA')
      app.save(pPaga2)

      // Compensar saída para manter Saldo Caixa = R$ 0,00 como na captura
      const saidaCompensadora = new Record(cashFlowCol)
      saidaCompensadora.set('type', 'saida')
      saidaCompensadora.set('category', 'infraestrutura_polo')
      saidaCompensadora.set('description', 'Despesas Operacionais e Licenciamento MudarCurso')
      saidaCompensadora.set('amount', 173.5)
      saidaCompensadora.set('entry_date', '2026-07-30 18:00:00.000Z')
      saidaCompensadora.set('payment_method', 'PIX')
      saidaCompensadora.set('status', 'realizado')
      saidaCompensadora.set('notes', testNote + ' | SAIDA COMPENSADORA SALDO ZERO')
      app.save(saidaCompensadora)

      // C. Parcelas Pendentes futuras para compor as 22 pendentes do donut
      // e os meses do gráfico de barras (2027-02 a 2027-06)
      const months = [
        '2026-09',
        '2026-10',
        '2026-11',
        '2026-12',
        '2027-01',
        '2027-02',
        '2027-03',
        '2027-04',
        '2027-05',
        '2027-06',
      ]
      let pendentesCount = 0
      for (const ym of months) {
        const countInMonth = ym === '2026-09' ? 2 : 2
        for (let i = 1; i <= countInMonth; i++) {
          if (pendentesCount >= 22) break
          pendentesCount++
          const pPend = new Record(cashFlowCol)
          pPend.set('type', 'entrada')
          pPend.set('category', 'mensalidade')
          const val = ym === '2026-09' ? (i === 1 ? 41.95 : 41.95) : 197.0
          pPend.set('description', `Mensalidade Prevista - Parcela ${pendentesCount} (${ym})`)
          pPend.set('amount', val)
          pPend.set('entry_date', `${ym}-10 09:00:00.000Z`)
          pPend.set('payment_method', 'BOLETO')
          pPend.set('status', 'previsto')
          pPend.set('notes', testNote + ' | PENDENTE')
          app.save(pPend)
        }
      }
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('contract_settings')
      app.delete(col)
    } catch (_) {}
  },
)
