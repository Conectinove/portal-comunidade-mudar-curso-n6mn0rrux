migrate(
  (app) => {
    const usersCollection = app.findCollectionByNameOrId('_pb_users_auth_')
    const usersId = usersCollection.id

    // 1. crm_leads: Leads e interessados do funil comercial
    const crmLeads = new Collection({
      name: 'crm_leads',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'nome', type: 'text', required: true },
        { name: 'email', type: 'email' },
        { name: 'telefone', type: 'text' },
        { name: 'curso_interesse', type: 'text' },
        {
          name: 'origem_canal',
          type: 'select',
          values: [
            'Meta Ads',
            'Google Ads',
            'Indicação',
            'Orgânico',
            'WhatsApp',
            'Polo Presencial',
            'Outro',
          ],
          maxSelect: 1,
        },
        {
          name: 'status',
          type: 'select',
          values: ['novo', 'contatado', 'negociacao', 'ganho', 'perdido'],
          maxSelect: 1,
        },
        { name: 'valor_estimado', type: 'number' },
        { name: 'polo', type: 'text' },
        { name: 'atendente', type: 'relation', collectionId: usersId, maxSelect: 1 },
        { name: 'atendente_nome', type: 'text' },
        { name: 'notas', type: 'text' },
        { name: 'proximo_contato', type: 'date' },
        { name: 'tentativas_ligacao', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_crm_leads_status ON crm_leads (status)',
        'CREATE INDEX idx_crm_leads_atendente ON crm_leads (atendente)',
        'CREATE INDEX idx_crm_leads_created ON crm_leads (created DESC)',
      ],
    })
    app.save(crmLeads)

    // 2. crm_sales: Vendas e matrículas registradas pelo CRM
    const crmSales = new Collection({
      name: 'crm_sales',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'aluno_nome', type: 'text', required: true },
        { name: 'aluno_email', type: 'email' },
        { name: 'aluno_telefone', type: 'text' },
        { name: 'curso_nome', type: 'text', required: true },
        { name: 'curso_id', type: 'text' },
        { name: 'valor', type: 'number', required: true },
        {
          name: 'forma_pagamento',
          type: 'select',
          values: ['PIX', 'CARTAO', 'BOLETO', 'CARNE', 'DINHEIRO'],
          maxSelect: 1,
        },
        { name: 'polo', type: 'text' },
        { name: 'status', type: 'select', values: ['pago', 'pendente', 'cancelado'], maxSelect: 1 },
        { name: 'vendedor', type: 'relation', collectionId: usersId, maxSelect: 1 },
        { name: 'vendedor_nome', type: 'text' },
        { name: 'comissao_valor', type: 'number' },
        { name: 'lead_origem', type: 'text' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_crm_sales_status ON crm_sales (status)',
        'CREATE INDEX idx_crm_sales_vendedor ON crm_sales (vendedor)',
        'CREATE INDEX idx_crm_sales_created ON crm_sales (created DESC)',
      ],
    })
    app.save(crmSales)

    // 3. crm_campaigns: Campanhas comerciais e de mídia
    const crmCampaigns = new Collection({
      name: 'crm_campaigns',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'nome', type: 'text', required: true },
        { name: 'canal', type: 'text' },
        { name: 'publico', type: 'text' },
        { name: 'orcamento_total', type: 'number' },
        { name: 'gasto_atual', type: 'number' },
        { name: 'leads_gerados', type: 'number' },
        { name: 'vendas_geradas', type: 'number' },
        { name: 'status', type: 'select', values: ['ativa', 'pausada', 'concluida'], maxSelect: 1 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(crmCampaigns)

    // 4. crm_goals: Metas mensais da equipe e polos
    const crmGoals = new Collection({
      name: 'crm_goals',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != ''",
      updateRule: "@request.auth.id != ''",
      deleteRule: "@request.auth.id != ''",
      fields: [
        { name: 'titulo', type: 'text', required: true },
        { name: 'mes_referencia', type: 'text', required: true },
        { name: 'meta_receita', type: 'number', required: true },
        { name: 'receita_atual', type: 'number' },
        { name: 'meta_matriculas', type: 'number' },
        { name: 'matriculas_atual', type: 'number' },
        { name: 'polo', type: 'text' },
        { name: 'responsavel', type: 'relation', collectionId: usersId, maxSelect: 1 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(crmGoals)

    // Seed inicial de meta e app_settings
    const appSettingsCol = app.findCollectionByNameOrId('app_settings')
    try {
      const existingTitle = app.findFirstRecordByFilter(
        'app_settings',
        "key = 'gestao_vendas_titulo'",
      )
    } catch (e) {
      const r1 = new Record(appSettingsCol)
      r1.set('key', 'gestao_vendas_titulo')
      r1.set('value_text', 'Portal de Vendas')
      r1.set('value_bool', true)
      r1.set('description', 'Título principal do Hero de Vendas do /gestao')
      app.save(r1)

      const r2 = new Record(appSettingsCol)
      r2.set('key', 'gestao_vendas_subtitulo')
      r2.set('value_text', 'Gerencie vendas, landing pages, pacotes e afiliados')
      r2.set('value_bool', true)
      r2.set('description', 'Subtítulo do Hero de Vendas do /gestao')
      app.save(r2)
    }

    // Seed de meta padrão para bater com o print: R$ 1.999 / R$ 50.000
    const goalRec = new Record(crmGoals)
    goalRec.set('titulo', 'Meta Comercial Geral')
    goalRec.set('mes_referencia', '2026-10')
    goalRec.set('meta_receita', 50000)
    goalRec.set('receita_atual', 1999)
    goalRec.set('meta_matriculas', 100)
    goalRec.set('matriculas_atual', 4)
    goalRec.set('polo', 'Todos os Polos')
    app.save(goalRec)

    // Seed de campanhas iniciais
    const camp1 = new Record(crmCampaigns)
    camp1.set('nome', 'Meta Ads — Web Design 2026')
    camp1.set('canal', 'Instagram')
    camp1.set('publico', '18-35 anos interessados em tecnologia e design')
    camp1.set('orcamento_total', 3500)
    camp1.set('gasto_atual', 1450)
    camp1.set('leads_gerados', 340)
    camp1.set('vendas_geradas', 18)
    camp1.set('status', 'ativa')
    app.save(camp1)

    const camp2 = new Record(crmCampaigns)
    camp2.set('nome', 'Google Ads — SERPRÓ Concursos')
    camp2.set('canal', 'Google Search')
    camp2.set('publico', 'Buscas ativas concurso público federal')
    camp2.set('orcamento_total', 4000)
    camp2.set('gasto_atual', 2100)
    camp2.set('leads_gerados', 490)
    camp2.set('vendas_geradas', 24)
    camp2.set('status', 'ativa')
    app.save(camp2)

    // Seed de leads iniciais para alimentar fila de telemarketing e kanban do consultor
    const seedLeads = [
      {
        nome: 'Juliana Costa',
        email: 'juliana.costa@exemplo.com',
        telefone: '(11) 98765-4321',
        curso_interesse: 'Curso Web Design',
        origem_canal: 'Meta Ads',
        status: 'novo',
        valor_estimado: 497,
        polo: 'Polo São Paulo - Centro',
        notas: 'Acessou landing page e pediu contato via WhatsApp',
        tentativas_ligacao: 1,
      },
      {
        nome: 'Fernando Silveira',
        email: 'fernando.silveira@exemplo.com',
        telefone: '(69) 99234-5678',
        curso_interesse: 'SERPRÓ Presencial - Polo RO',
        origem_canal: 'Google Ads',
        status: 'negociacao',
        valor_estimado: 597,
        polo: 'Polo Rolim de Moura - RO',
        notas: 'Agendou retorno para confirmar forma de parcelamento no carnê',
        tentativas_ligacao: 2,
      },
      {
        nome: 'Beatriz Almeida',
        email: 'beatriz.almeida@exemplo.com',
        telefone: '(21) 98111-2233',
        curso_interesse: 'Profissões do Futuro',
        origem_canal: 'WhatsApp',
        status: 'novo',
        valor_estimado: 397,
        polo: '100% Online EAD',
        notas: 'Interesse alto em transição de carreira para no-code',
        tentativas_ligacao: 0,
      },
      {
        nome: 'Marcos Vinicius de Souza',
        email: 'marcos.souza@exemplo.com',
        telefone: '(11) 97654-3210',
        curso_interesse: 'Informática Essencial',
        origem_canal: 'Indicação',
        status: 'ganho',
        valor_estimado: 249,
        polo: 'Polo São Paulo - Centro',
        notas: 'Matriculado via PIX com desconto de indicação',
        tentativas_ligacao: 1,
      },
      {
        nome: 'Camila Ribeiro Santos',
        email: 'camila.ribeiro@exemplo.com',
        telefone: '(69) 98456-7890',
        curso_interesse: 'Redação Nota 1000',
        origem_canal: 'Meta Ads',
        status: 'contatado',
        valor_estimado: 197,
        polo: 'Polo Rolim de Moura - RO',
        notas: 'Prestando concurso municipal e ENEM',
        tentativas_ligacao: 1,
      },
      {
        nome: 'Rodrigo Mendes',
        email: 'rodrigo.mendes@exemplo.com',
        telefone: '(41) 99887-6655',
        curso_interesse: 'SERPRÓ 360',
        origem_canal: 'Google Ads',
        status: 'perdido',
        valor_estimado: 297,
        polo: '100% Online EAD',
        notas: 'Optou por estudar sozinho no momento',
        tentativas_ligacao: 3,
      },
    ]

    for (const l of seedLeads) {
      const r = new Record(crmLeads)
      r.set('nome', l.nome)
      r.set('email', l.email)
      r.set('telefone', l.telefone)
      r.set('curso_interesse', l.curso_interesse)
      r.set('origem_canal', l.origem_canal)
      r.set('status', l.status)
      r.set('valor_estimado', l.valor_estimado)
      r.set('polo', l.polo)
      r.set('notas', l.notas)
      r.set('tentativas_ligacao', l.tentativas_ligacao)
      app.save(r)
    }

    // Seed de vendas no crm_sales
    const seedSales = [
      {
        aluno_nome: 'Ana Paula Ferreira',
        aluno_email: 'ana.paula@exemplo.com',
        aluno_telefone: '(11) 98888-7777',
        curso_nome: 'Formação SERPRÓ 360',
        valor: 297,
        forma_pagamento: 'PIX',
        polo: 'Polo São Paulo - Centro',
        status: 'pago',
        comissao_valor: 29.7,
        lead_origem: 'Meta Ads',
      },
      {
        aluno_nome: 'Lucas Gabriel Rocha',
        aluno_email: 'lucas.rocha@exemplo.com',
        aluno_telefone: '(69) 98123-4567',
        curso_nome: 'Informática Essencial Presencial',
        valor: 249,
        forma_pagamento: 'CARTAO',
        polo: 'Polo Rolim de Moura - RO',
        status: 'pago',
        comissao_valor: 24.9,
        lead_origem: 'Polo Presencial',
      },
      {
        aluno_nome: 'Carla Esteves',
        aluno_email: 'carla.esteves@exemplo.com',
        aluno_telefone: '(21) 99345-6789',
        curso_nome: 'Curso Web Design',
        valor: 497,
        forma_pagamento: 'PIX',
        polo: '100% Online EAD',
        status: 'pago',
        comissao_valor: 49.7,
        lead_origem: 'Google Ads',
      },
    ]

    for (const s of seedSales) {
      const r = new Record(crmSales)
      r.set('aluno_nome', s.aluno_nome)
      r.set('aluno_email', s.aluno_email)
      r.set('aluno_telefone', s.aluno_telefone)
      r.set('curso_nome', s.curso_nome)
      r.set('valor', s.valor)
      r.set('forma_pagamento', s.forma_pagamento)
      r.set('polo', s.polo)
      r.set('status', s.status)
      r.set('comissao_valor', s.comissao_valor)
      r.set('lead_origem', s.lead_origem)
      app.save(r)
    }
  },
  (app) => {
    const colNames = ['crm_leads', 'crm_sales', 'crm_campaigns', 'crm_goals']
    for (const name of colNames) {
      try {
        const c = app.findCollectionByNameOrId(name)
        app.delete(c)
      } catch (e) {}
    }
  },
)
