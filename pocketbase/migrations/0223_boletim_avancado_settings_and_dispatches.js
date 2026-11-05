/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    // 1. Criar coleção boletim_dispatches se não existir
    let dispatchesCol
    try {
      dispatchesCol = app.findCollectionByNameOrId('boletim_dispatches')
    } catch (_) {
      dispatchesCol = null
    }

    if (!dispatchesCol) {
      const usersCollectionId = '_pb_users_auth_'
      const collection = new Collection({
        name: 'boletim_dispatches',
        type: 'base',
        system: false,
        listRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        viewRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        createRule: '@request.auth.id != ""',
        updateRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        deleteRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        fields: [
          {
            name: 'user',
            type: 'relation',
            collectionId: usersCollectionId,
            maxSelect: 1,
            required: false,
          },
          {
            name: 'student_name',
            type: 'text',
            required: false,
          },
          {
            name: 'student_email',
            type: 'text',
            required: false,
          },
          {
            name: 'origin',
            type: 'text',
            required: true,
          },
          {
            name: 'visual_model',
            type: 'text',
            required: false,
          },
          {
            name: 'period_detail',
            type: 'text',
            required: false,
          },
          {
            name: 'status',
            type: 'text',
            required: true,
          },
          {
            name: 'channel',
            type: 'text',
            required: false,
          },
          {
            name: 'cost_brl',
            type: 'number',
            required: false,
          },
          {
            name: 'metadata',
            type: 'json',
            required: false,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
      })
      app.save(collection)
    }

    // 2. Semear registros de app_settings para a edição avançada de boletim
    const settingsCol = app.findCollectionByNameOrId('app_settings')

    const defaultSettings = [
      {
        key: 'central_boletim_cost_per_dispatch',
        value_bool: false,
        value_text: '0.05',
        description: 'Custo unitário estimado por disparo em R$ (E-mail / WhatsApp)',
      },
      {
        key: 'central_boletim_monthly_cron_day',
        value_bool: false,
        value_text: '1',
        description: 'Dia do mês para envio do boletim automático mensal (1-28)',
      },
      {
        key: 'central_boletim_monthly_cron_time',
        value_bool: false,
        value_text: '08:00',
        description: 'Horário do envio automático mensal (HH:MM)',
      },
      {
        key: 'central_boletim_daily_active',
        value_bool: true,
        value_text: 'true',
        description: 'Boletim diário de desempenho ativo com deduplicação aluno+dia',
      },
      {
        key: 'central_boletim_daily_cron_time',
        value_bool: false,
        value_text: '19:00',
        description: 'Horário do envio diário de desempenho (HH:MM)',
      },
      {
        key: 'central_boletim_100pct_active',
        value_bool: true,
        value_text: 'true',
        description: 'Gatilho automático em tempo real ao concluir 100% de um curso',
      },
      {
        key: 'central_boletim_admin_monthly_day',
        value_bool: false,
        value_text: '1',
        description: 'Dia do mês para envio do resumo mensal para gestores',
      },
      {
        key: 'central_boletim_admin_monthly_time',
        value_bool: false,
        value_text: '08:30',
        description: 'Horário do resumo mensal por e-mail para gestores',
      },
      {
        key: 'central_boletim_admin_monthly_recipients',
        value_bool: false,
        value_text: 'todos_admins',
        description:
          'Destinatários do resumo mensal (todos_admins ou e-mails separados por vírgula)',
      },
      {
        key: 'central_boletim_admin_include_contratacoes',
        value_bool: true,
        value_text: 'true',
        description: 'Incluir seção Contratações - Funil do Mês no resumo mensal',
      },
      {
        key: 'central_boletim_admin_weekly_day',
        value_bool: false,
        value_text: '1',
        description: 'Dia da semana para o resumo semanal reduzido (1=Segunda, 5=Sexta)',
      },
      {
        key: 'central_boletim_admin_weekly_time',
        value_bool: false,
        value_text: '09:00',
        description: 'Horário do resumo semanal reduzido',
      },
      {
        key: 'central_boletim_alert_drop_rate',
        value_bool: false,
        value_text: '15',
        description: 'Limite percentual de alerta para queda de taxa de retorno (%)',
      },
      {
        key: 'central_boletim_color_mode',
        value_bool: false,
        value_text: 'auto',
        description: 'Modo de cores do boletim (auto, claro, escuro)',
      },
      {
        key: 'central_socio_page_active',
        value_bool: true,
        value_text: 'true',
        description: 'Página de resultados em tempo real para sócios e investidores ativa',
      },
      {
        key: 'central_socio_token',
        value_bool: false,
        value_text: 'mc_socio_8f93e2b17a',
        description: 'Token de acesso para /resultados?k=TOKEN',
      },
    ]

    for (const item of defaultSettings) {
      try {
        const existing = app.findFirstRecordByFilter('app_settings', `key = "${item.key}"`)
        if (!existing) {
          const rec = new Record(settingsCol, {
            key: item.key,
            value_bool: item.value_bool,
            value_text: item.value_text,
            description: item.description,
          })
          app.save(rec)
        }
      } catch (_) {
        const rec = new Record(settingsCol, {
          key: item.key,
          value_bool: item.value_bool,
          value_text: item.value_text,
          description: item.description,
        })
        app.save(rec)
      }
    }

    // Inserir registros iniciais de demonstração em boletim_dispatches se vazia
    try {
      const existingDispatches = app.findRecordsByFilter(
        'boletim_dispatches',
        "id != ''",
        '-created',
        5,
        0,
      )
      if (existingDispatches.length === 0) {
        const sampleDispatches = [
          {
            student_name: 'Marcos Silveira',
            student_email: 'marcos.silveira@exemplo.com.br',
            origin: 'cron_mensal',
            visual_model: 'colorido',
            period_detail: 'Novembro de 2026',
            status: 'enviado',
            channel: 'email',
            cost_brl: 0.05,
            metadata: { opened: true, clicks: 2 },
          },
          {
            student_name: 'Camila Duarte',
            student_email: 'camila.duarte@exemplo.com.br',
            origin: 'gatilho_100pct',
            visual_model: 'colorido',
            period_detail: 'Conclusão Informática Essencial',
            status: 'enviado',
            channel: 'email',
            cost_brl: 0.05,
            metadata: { certificate_code: 'MC-INF-2026-99' },
          },
          {
            student_name: 'Lucas Ferreira',
            student_email: 'lucas.f@exemplo.com.br',
            origin: 'teste_admin',
            visual_model: 'formal',
            period_detail: 'Teste de Validação Admin Master',
            status: 'enviado',
            channel: 'ambos',
            cost_brl: 0.05,
            metadata: { test: true },
          },
        ]
        const dispCol = app.findCollectionByNameOrId('boletim_dispatches')
        for (const s of sampleDispatches) {
          const rec = new Record(dispCol, s)
          app.save(rec)
        }
      }
    } catch (_) {}
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('boletim_dispatches')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
