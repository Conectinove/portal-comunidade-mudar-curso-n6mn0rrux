migrate(
  (app) => {
    // 1. onboarding_steps
    const stepsCol = new Collection({
      name: 'onboarding_steps',
      type: 'base',
      listRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      viewRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      fields: [
        { name: 'order', type: 'number', required: true, min: 1, max: 20, onlyInt: true },
        { name: 'title', type: 'text', required: true, max: 200 },
        { name: 'description', type: 'text', max: 500 },
        { name: 'weight', type: 'number', min: 1, max: 100, onlyInt: true },
        { name: 'weight_percentage', type: 'number', min: 0, max: 100 },
        { name: 'message_template', type: 'text', required: true, max: 3000 },
        { name: 'channel_whatsapp', type: 'bool' },
        { name: 'channel_email', type: 'bool' },
        { name: 'channel_site', type: 'bool' },
        { name: 'current_version', type: 'number', min: 1, onlyInt: true },
        { name: 'active', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_onboarding_steps_order ON onboarding_steps (order)'],
    })
    app.save(stepsCol)

    const stepsColId = stepsCol.id

    // 2. onboarding_step_versions
    const versionsCol = new Collection({
      name: 'onboarding_step_versions',
      type: 'base',
      listRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      viewRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      fields: [
        {
          name: 'step',
          type: 'relation',
          required: true,
          collectionId: stepsColId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'version_number', type: 'number', required: true, min: 1, onlyInt: true },
        { name: 'title', type: 'text', required: true, max: 200 },
        { name: 'description', type: 'text', max: 500 },
        { name: 'weight', type: 'number', min: 1, max: 100, onlyInt: true },
        { name: 'weight_percentage', type: 'number', min: 0, max: 100 },
        { name: 'message_template', type: 'text', required: true, max: 3000 },
        { name: 'channel_whatsapp', type: 'bool' },
        { name: 'channel_email', type: 'bool' },
        { name: 'channel_site', type: 'bool' },
        { name: 'change_note', type: 'text', max: 500 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_onboarding_versions_step ON onboarding_step_versions (step, version_number DESC)',
      ],
    })
    app.save(versionsCol)

    // 3. onboarding_accounts
    const enrollmentsColId = app.findCollectionByNameOrId('enrollments').id

    const accountsCol = new Collection({
      name: 'onboarding_accounts',
      type: 'base',
      listRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      viewRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      fields: [
        { name: 'name', type: 'text', required: true, max: 200 },
        { name: 'phone', type: 'text', max: 50 },
        { name: 'email', type: 'email' },
        { name: 'product', type: 'text', max: 150 },
        {
          name: 'enrollment',
          type: 'relation',
          collectionId: enrollmentsColId,
          cascadeDelete: false,
          maxSelect: 1,
        },
        {
          name: 'user',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'is_active', type: 'bool' },
        {
          name: 'progress_status',
          type: 'select',
          required: true,
          values: ['no_prazo', 'atrasado', 'em_risco', 'concluido'],
          maxSelect: 1,
        },
        { name: 'current_step', type: 'number', min: 1, max: 20, onlyInt: true },
        { name: 'days_active', type: 'number', min: 0, onlyInt: true },
        { name: 'failures_count', type: 'number', min: 0, onlyInt: true },
        { name: 'last_step_advanced_at', type: 'date' },
        { name: 'completed_at', type: 'date' },
        { name: 'notes', type: 'text', max: 1000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_onboarding_accounts_progress ON onboarding_accounts (progress_status)',
        'CREATE INDEX idx_onboarding_accounts_name ON onboarding_accounts (name)',
      ],
    })
    app.save(accountsCol)

    const accountsColId = accountsCol.id

    // 4. onboarding_events
    const eventsCol = new Collection({
      name: 'onboarding_events',
      type: 'base',
      listRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      viewRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin'",
      fields: [
        {
          name: 'account',
          type: 'relation',
          required: true,
          collectionId: accountsColId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'step_order', type: 'number', min: 1, max: 20, onlyInt: true },
        { name: 'step_title', type: 'text', max: 200 },
        {
          name: 'channel',
          type: 'select',
          required: true,
          values: ['whatsapp', 'email', 'site'],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          required: true,
          values: ['enviado', 'falhou', 'lido', 'pendente'],
          maxSelect: 1,
        },
        { name: 'version_used', type: 'number', min: 1, onlyInt: true },
        { name: 'dispatched_message', type: 'text', max: 3000 },
        { name: 'recipient', type: 'text', max: 150 },
        { name: 'attempts', type: 'number', min: 1, onlyInt: true },
        { name: 'error_details', type: 'text', max: 1000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_onboarding_events_acc ON onboarding_events (account, created DESC)',
        'CREATE INDEX idx_onboarding_events_status ON onboarding_events (status)',
      ],
    })
    app.save(eventsCol)

    // 5. Seed das 8 etapas oficiais
    const stepsData = [
      {
        order: 1,
        title: 'Boas-vindas & Acesso',
        description: 'Mensagem de boas-vindas e envio de credenciais',
        weight: 1,
        weight_percentage: 13,
        message_template: 'Oi {{name}}! Seja bem-vindo(a) ao MudarCurso. Seu acesso está liberado.',
        channel_whatsapp: true,
        channel_email: true,
        channel_site: true,
        current_version: 1,
        active: true,
      },
      {
        order: 2,
        title: 'Configuração Inicial',
        description: 'Ajudar na configuração inicial da conta',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Oi {{name}}! Vamos configurar sua conta juntos? Me avise quando estiver disponível.',
        channel_whatsapp: true,
        channel_email: true,
        channel_site: true,
        current_version: 1,
        active: true,
      },
      {
        order: 3,
        title: 'Importação de Dados',
        description: 'Suporte à importação de contatos/dados',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Olá {{name}}, hora de importar seus dados. Precisa de ajuda com a planilha?',
        channel_whatsapp: true,
        channel_email: true,
        channel_site: true,
        current_version: 1,
        active: true,
      },
      {
        order: 4,
        title: 'Treinamento Básico',
        description: 'Primeiro treinamento com o time',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Oi {{name}}! Vamos agendar seu treinamento básico? Tenho horário essa semana.',
        channel_whatsapp: true,
        channel_email: true,
        channel_site: true,
        current_version: 1,
        active: true,
      },
      {
        order: 5,
        title: 'Personalização',
        description: 'Ajustes finos na plataforma',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Olá {{name}}, quer personalizar sua experiência? Podemos ver isso agora.',
        channel_whatsapp: true,
        channel_email: true,
        channel_site: true,
        current_version: 1,
        active: true,
      },
      {
        order: 6,
        title: 'Integrações',
        description: 'Conectar ferramentas externas',
        weight: 1,
        weight_percentage: 13,
        message_template: 'Oi {{name}}! Falta pouco. Vamos conectar suas integrações?',
        channel_whatsapp: true,
        channel_email: true,
        channel_site: true,
        current_version: 1,
        active: true,
      },
      {
        order: 7,
        title: 'Treinamento Avançado',
        description: 'Domínio dos recursos estratégicos e automações',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Olá {{name}}! Hora de dominar recursos avançados e automações para acelerar seus resultados.',
        channel_whatsapp: true,
        channel_email: true,
        channel_site: true,
        current_version: 1,
        active: true,
      },
      {
        order: 8,
        title: 'Go-Live & Revisão',
        description: 'Validação final da operação e conclusão do onboarding',
        weight: 1,
        weight_percentage: 9,
        message_template:
          'Parabéns {{name}}! Seu onboarding está concluído e sua operação está 100% no ar com o MudarCurso!',
        channel_whatsapp: true,
        channel_email: true,
        channel_site: true,
        current_version: 1,
        active: true,
      },
    ]

    for (const s of stepsData) {
      const rec = new Record(stepsCol)
      rec.set('order', s.order)
      rec.set('title', s.title)
      rec.set('description', s.description)
      rec.set('weight', s.weight)
      rec.set('weight_percentage', s.weight_percentage)
      rec.set('message_template', s.message_template)
      rec.set('channel_whatsapp', s.channel_whatsapp)
      rec.set('channel_email', s.channel_email)
      rec.set('channel_site', s.channel_site)
      rec.set('current_version', 1)
      rec.set('active', true)
      app.save(rec)

      // Criar versão v1 inicial no histórico auditável de versões
      const verRec = new Record(versionsCol)
      verRec.set('step', rec.id)
      verRec.set('version_number', 1)
      verRec.set('title', s.title)
      verRec.set('description', s.description)
      verRec.set('weight', s.weight)
      verRec.set('weight_percentage', s.weight_percentage)
      verRec.set('message_template', s.message_template)
      verRec.set('channel_whatsapp', s.channel_whatsapp)
      verRec.set('channel_email', s.channel_email)
      verRec.set('channel_site', s.channel_site)
      verRec.set('change_note', 'Versão inicial gerada no setup padrão do onboarding')
      app.save(verRec)
    }

    // 6. Seed da conta demo fiel ao Screenshot 2: "Donna Importa", 4 dias ativos, 5569992680811, Etapa 2/8 (13%), No Prazo, 1 falha
    const demoAccount = new Record(accountsCol)
    demoAccount.set('name', 'Donna Importa')
    demoAccount.set('phone', '5569992680811')
    demoAccount.set('email', 'donna.importa@mudarcurso.com.br')
    demoAccount.set('product', 'Planner 360 PRO')
    demoAccount.set('is_active', true)
    demoAccount.set('progress_status', 'no_prazo')
    demoAccount.set('current_step', 2)
    demoAccount.set('days_active', 4)
    demoAccount.set('failures_count', 1)
    demoAccount.set('last_step_advanced_at', new Date().toISOString())
    demoAccount.set('notes', 'Conta de demonstração Planner 360 PRO')
    app.save(demoAccount)

    // Seed dos 2 eventos do histórico do Screenshot 2
    const event1 = new Record(eventsCol)
    event1.set('account', demoAccount.id)
    event1.set('step_order', 1)
    event1.set('step_title', 'Boas-vindas & Acesso')
    event1.set('channel', 'whatsapp')
    event1.set('status', 'enviado')
    event1.set('version_used', 1)
    event1.set('recipient', '5569992680811')
    event1.set('attempts', 1)
    event1.set(
      'dispatched_message',
      'Oi Donna Importa! Seja bem-vindo(a) ao MudarCurso. Seu acesso está liberado.',
    )
    app.save(event1)

    const event2 = new Record(eventsCol)
    event2.set('account', demoAccount.id)
    event2.set('step_order', 2)
    event2.set('step_title', 'Configuração Inicial')
    event2.set('channel', 'email')
    event2.set('status', 'falhou')
    event2.set('version_used', 1)
    event2.set('recipient', 'donna.importa@mudarcurso.com.br')
    event2.set('attempts', 2)
    event2.set('error_details', 'Caixa postal temporariamente indisponível (retry agendado)')
    event2.set(
      'dispatched_message',
      'Oi Donna Importa! Vamos configurar sua conta juntos? Me avise quando estiver disponível.',
    )
    app.save(event2)

    // Segunda conta demo para enriquecer a visão
    const demoAccount2 = new Record(accountsCol)
    demoAccount2.set('name', 'Carlos Mendes - SERPRÓ')
    demoAccount2.set('phone', '556992686170')
    demoAccount2.set('email', 'carlos.mendes@exemplo.com.br')
    demoAccount2.set('product', 'SERPRÓ')
    demoAccount2.set('is_active', true)
    demoAccount2.set('progress_status', 'no_prazo')
    demoAccount2.set('current_step', 1)
    demoAccount2.set('days_active', 1)
    demoAccount2.set('failures_count', 0)
    demoAccount2.set('last_step_advanced_at', new Date().toISOString())
    demoAccount2.set('notes', 'Matrícula recente no preparatório SERPRÓ')
    app.save(demoAccount2)

    const event3 = new Record(eventsCol)
    event3.set('account', demoAccount2.id)
    event3.set('step_order', 1)
    event3.set('step_title', 'Boas-vindas & Acesso')
    event3.set('channel', 'whatsapp')
    event3.set('status', 'enviado')
    event3.set('version_used', 1)
    event3.set('recipient', '556992686170')
    event3.set('attempts', 1)
    event3.set(
      'dispatched_message',
      'Oi Carlos Mendes - SERPRÓ! Seja bem-vindo(a) ao MudarCurso. Seu acesso está liberado.',
    )
    app.save(event3)
  },
  (app) => {
    try {
      const eCol = app.findCollectionByNameOrId('onboarding_events')
      app.delete(eCol)
    } catch (_) {}
    try {
      const aCol = app.findCollectionByNameOrId('onboarding_accounts')
      app.delete(aCol)
    } catch (_) {}
    try {
      const vCol = app.findCollectionByNameOrId('onboarding_step_versions')
      app.delete(vCol)
    } catch (_) {}
    try {
      const sCol = app.findCollectionByNameOrId('onboarding_steps')
      app.delete(sCol)
    } catch (_) {}
  },
)
