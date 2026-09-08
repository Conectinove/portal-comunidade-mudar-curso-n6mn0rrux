migrate(
  (app) => {
    // 1. Atualizar campos em onboarding_accounts para suportar automação de tempo e pausa
    const accountsCol = app.findCollectionByNameOrId('onboarding_accounts')
    if (!accountsCol.fields.getByName('pause_automation')) {
      accountsCol.fields.add(
        new BoolField({
          name: 'pause_automation',
        }),
      )
    }
    app.save(accountsCol)

    // 2. Atualizar campos em onboarding_events para indicar despacho automático pelo cron
    const eventsCol = app.findCollectionByNameOrId('onboarding_events')
    if (!eventsCol.fields.getByName('is_automated')) {
      eventsCol.fields.add(
        new BoolField({
          name: 'is_automated',
        }),
      )
    }
    app.save(eventsCol)

    // 3. Garantir configuração global "onboarding_auto_advance_days" em app_settings (padrão 3 dias)
    const appSettingsCol = app.findCollectionByNameOrId('app_settings')
    let autoAdvanceSetting = null
    try {
      autoAdvanceSetting = app.findFirstRecordByData(
        'app_settings',
        'key',
        'onboarding_auto_advance_days',
      )
    } catch (_) {}

    if (!autoAdvanceSetting) {
      const rec = new Record(appSettingsCol)
      rec.set('key', 'onboarding_auto_advance_days')
      rec.set('value_text', '3')
      rec.set('value_bool', true)
      rec.set(
        'description',
        'Intervalo em dias para auto-avanço da etapa no onboarding caso o aluno não tenha interação.',
      )
      app.save(rec)
    }

    // 4. Atualizar os textos das 8 etapas com o tom do curso SERPRÓ e criar versão v2 correspondente
    const stepsCol = app.findCollectionByNameOrId('onboarding_steps')
    const versionsCol = app.findCollectionByNameOrId('onboarding_step_versions')

    const serproSteps = [
      {
        order: 1,
        title: 'Boas-vindas & Acesso',
        description:
          'Boas-vindas calorosas ao SERPRÓ, liberação do acesso, aulas ao vivo, materiais e suporte Donna Simpática.',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Olá, {{name}}! 🚀 Seja muito bem-vindo(a) ao preparatório oficial SERPRÓ — Tecnologia, Métodos & Carreira Pública na Comunidade MudarCurso!\n\nSeu acesso à plataforma está 100% liberado: você já pode assistir às aulas ao vivo, acessar as gravações vitalícias e baixar os materiais completos em PDF.\n\nEu sou a Donna Simpática, sua assistente e mentora oficial de estudos aqui no WhatsApp. Estarei ao seu lado em cada etapa rumo à sua posse. Qualquer dúvida, é só me chamar!',
      },
      {
        order: 2,
        title: 'Configuração Inicial',
        description:
          'Orientação para completar o perfil na comunidade e ativar notificações de aulas ao vivo.',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Oi, {{name}}! Preparado(a) para acelerar seus estudos no SERPRÓ? 🎯\n\nO primeiro passo fundamental é completar seu perfil na comunidade MudarCurso e ativar as notificações (no site e no WhatsApp). Assim você recebe os avisos das aulas ao vivo com antecedência e não perde nenhum conteúdo essencial da banca. Vamos conferir seu perfil hoje?',
      },
      {
        order: 3,
        title: 'Importação de Dados & Materiais',
        description:
          'Explorar materiais de apoio em PDF, resumos por trilha e calendário unificado das aulas.',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Olá, {{name}}! Hora de organizar seu arsenal de aprovação! 📚💻\n\nExplore agora a aba de Materiais de Apoio: lá você encontra resumos direcionados por trilha (Português, TI, Métodos e Legislação) e PDFs otimizados para revisão rápida. Não se esqueça de checar o Calendário Unificado com todas as datas das aulas ao vivo e mentorias do SERPRÓ.',
      },
      {
        order: 4,
        title: 'Treinamento Básico & 1ª Aula',
        description:
          'Convidar a assistir à primeira aula da grade e responder ao primeiro simulado oficial do SERPRÓ.',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Oi, {{name}}! Vamos dar o pontapé prático na sua grade? 🎬✨\n\nConvido você a assistir à primeira aula oficial do SERPRÓ na Sala de Aula e, logo em seguida, resolver o primeiro simulado direcionado para medir seu nível inicial. Dar esse primeiro passo no cronograma consolida o ritmo da sua aprovação!',
      },
      {
        order: 5,
        title: 'Personalização & Rotina de Estudos',
        description:
          'Definir humor/rotina diária, entrar em grupo de estudos e adicionar colegas para duelar XP.',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Olá, {{name}}! Constância vence qualquer edital! 📈🔥\n\nAproveite para registrar seu Humor e definir sua rotina de estudos diária. Além disso, entre no grupo oficial de estudos do SERPRÓ e conecte-se com colegas: vocês podem duelar XP semanalmente nos simulados e evoluir juntos com motivação máxima!',
      },
      {
        order: 6,
        title: 'Integrações & Lembretes Inteligentes',
        description:
          'Apresentar o WhatsApp da Donna para dúvidas, integração Google Calendar (.ics) e alertas 24h.',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Oi, {{name}}! Já sincronizou seu calendário? 📲⏰\n\nVocê pode exportar a agenda do curso SERPRÓ diretamente para o seu Google Calendar (.ics) com um clique. Nosso sistema dispara lembretes automáticos 24h antes de cada aula ao vivo, e se pintar qualquer dúvida conceitual ou de acesso, pode me mandar mensagem direta aqui no WhatsApp da Donna!',
      },
      {
        order: 7,
        title: 'Treinamento Avançado & Simulados',
        description:
          'Incentivar simulados personalizados, desafios semanais e mural de recordes para acelerar a nota.',
        weight: 1,
        weight_percentage: 13,
        message_template:
          'Olá, {{name}}! Subindo de nível na preparação! 🏆⚡\n\nNesta etapa, foque em realizar simulados personalizados das disciplinas de maior peso para o SERPRÓ, participe dos desafios semanais da comunidade e acompanhe seu nome subir no Mural de Recordes. Treino difícil, prova fácil!',
      },
      {
        order: 8,
        title: 'Go-Live & Rumo à Aprovação',
        description:
          'Parabenizar pela rotina estabelecida, lembrar do certificado público e manter o foco até a posse.',
        weight: 1,
        weight_percentage: 9,
        message_template:
          'Parabéns com louvor, {{name}}! 🎉 Concluímos as etapas fundamentais do seu Onboarding SERPRÓ!\n\nSua rotina de estudos de alta performance está estabelecida. Ao finalizar as trilhas, você poderá emitir seu Certificado oficial com código de validação pública. Continue firme na comunidade MudarCurso — estamos juntos até o Diário Oficial e a sua posse! 🏅🇧🇷',
      },
    ]

    for (const stepData of serproSteps) {
      let stepRec = null
      try {
        stepRec = app.findFirstRecordByData('onboarding_steps', 'order', stepData.order)
      } catch (_) {}

      if (stepRec) {
        stepRec.set('title', stepData.title)
        stepRec.set('description', stepData.description)
        stepRec.set('weight', stepData.weight)
        stepRec.set('weight_percentage', stepData.weight_percentage)
        stepRec.set('message_template', stepData.message_template)
        stepRec.set('current_version', 2)
        stepRec.set('active', true)
        stepRec.set('channel_whatsapp', true)
        stepRec.set('channel_email', true)
        stepRec.set('channel_site', true)
        app.save(stepRec)

        // Verificar se já existe a versão 2 gravada
        let v2Rec = null
        try {
          const vList = app.findRecordsByFilter(
            'onboarding_step_versions',
            'step = "' + stepRec.id + '" && version_number = 2',
            'created',
            1,
            0,
          )
          if (vList.length > 0) v2Rec = vList[0]
        } catch (_) {}

        if (!v2Rec) {
          const newV2 = new Record(versionsCol)
          newV2.set('step', stepRec.id)
          newV2.set('version_number', 2)
          newV2.set('title', stepData.title)
          newV2.set('description', stepData.description)
          newV2.set('weight', stepData.weight)
          newV2.set('weight_percentage', stepData.weight_percentage)
          newV2.set('message_template', stepData.message_template)
          newV2.set('channel_whatsapp', true)
          newV2.set('channel_email', true)
          newV2.set('channel_site', true)
          newV2.set(
            'change_note',
            'Versão v2 adaptada com tom oficial do preparatório SERPRÓ — Tecnologia, Métodos & Carreira Pública',
          )
          app.save(newV2)
        }
      }
    }

    // 5. Cadastrar o contato real de onboarding: "Carlos Silva Teste", matrícula paga ALUNO-SERPRO-WWD9EQ
    let carlosEnrollment = null
    try {
      carlosEnrollment = app.findFirstRecordByData(
        'enrollments',
        'access_code',
        'ALUNO-SERPRO-WWD9EQ',
      )
    } catch (_) {}

    let carlosUser = null
    try {
      carlosUser = app.findAuthRecordByEmail(
        '_pb_users_auth_',
        'carlos.teste.serpro@mudarcurso.com.br',
      )
    } catch (_) {}

    // Número real verificado para a Donna entregar
    const carlosPhone = '5569992686170'

    // Atualizar telefone no usuário caso esteja em branco
    if (carlosUser) {
      if (!carlosUser.getString('phone')) {
        carlosUser.set('phone', carlosPhone)
        app.save(carlosUser)
      }
    }

    let carlosAccount = null
    try {
      if (carlosEnrollment) {
        const found = app.findRecordsByFilter(
          'onboarding_accounts',
          'enrollment = "' + carlosEnrollment.id + '"',
          'created',
          1,
          0,
        )
        if (found.length > 0) carlosAccount = found[0]
      }
      if (!carlosAccount) {
        const foundByName = app.findRecordsByFilter(
          'onboarding_accounts',
          'name = "Carlos Silva Teste"',
          'created',
          1,
          0,
        )
        if (foundByName.length > 0) carlosAccount = foundByName[0]
      }
    } catch (_) {}

    if (!carlosAccount) {
      carlosAccount = new Record(accountsCol)
      carlosAccount.set('name', 'Carlos Silva Teste')
      carlosAccount.set('phone', carlosPhone)
      carlosAccount.set('email', 'carlos.teste.serpro@mudarcurso.com.br')
      carlosAccount.set('product', 'SERPRÓ')
      if (carlosEnrollment) carlosAccount.set('enrollment', carlosEnrollment.id)
      if (carlosUser) carlosAccount.set('user', carlosUser.id)
      carlosAccount.set('is_active', true)
      carlosAccount.set('progress_status', 'no_prazo')
      carlosAccount.set('current_step', 1)
      carlosAccount.set('days_active', 1)
      carlosAccount.set('failures_count', 0)
      carlosAccount.set('pause_automation', false)
      carlosAccount.set('last_step_advanced_at', new Date().toISOString())
      carlosAccount.set(
        'notes',
        'Matrícula paga ALUNO-SERPRO-WWD9EQ. Curso SERPRÓ — Tecnologia, Métodos & Carreira Pública.',
      )
      app.save(carlosAccount)
    } else {
      carlosAccount.set('name', 'Carlos Silva Teste')
      carlosAccount.set('phone', carlosPhone)
      carlosAccount.set('email', 'carlos.teste.serpro@mudarcurso.com.br')
      carlosAccount.set('product', 'SERPRÓ')
      if (carlosEnrollment) carlosAccount.set('enrollment', carlosEnrollment.id)
      if (carlosUser) carlosAccount.set('user', carlosUser.id)
      carlosAccount.set('is_active', true)
      carlosAccount.set('progress_status', 'no_prazo')
      carlosAccount.set('current_step', 1)
      carlosAccount.set('pause_automation', false)
      carlosAccount.set('last_step_advanced_at', new Date().toISOString())
      app.save(carlosAccount)
    }
  },
  (app) => {
    // Reversão segura
    try {
      const eCol = app.findCollectionByNameOrId('onboarding_events')
      if (eCol.fields.getByName('is_automated')) {
        eCol.fields.removeByName('is_automated')
        app.save(eCol)
      }
    } catch (_) {}

    try {
      const aCol = app.findCollectionByNameOrId('onboarding_accounts')
      if (aCol.fields.getByName('pause_automation')) {
        aCol.fields.removeByName('pause_automation')
        app.save(aCol)
      }
    } catch (_) {}
  },
)
