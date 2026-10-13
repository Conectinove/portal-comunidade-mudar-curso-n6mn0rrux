migrate(
  (app) => {
    // 1. Coleção attendance_rules (Régua de Atendimento - fluxos automatizados multi-canal)
    if (!app.hasTable('attendance_rules')) {
      const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')

      const attendanceRulesCol = new Collection({
        name: 'attendance_rules',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'vendedor')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'vendedor')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        fields: [
          {
            name: 'nome',
            type: 'text',
            required: true,
            min: 2,
            max: 200,
          },
          {
            name: 'descricao',
            type: 'text',
            required: false,
            max: 1000,
          },
          {
            name: 'canal_principal',
            type: 'select',
            required: true,
            values: ['whatsapp', 'email', 'in_app', 'multicanal'],
            maxSelect: 1,
          },
          {
            name: 'gatilho_tipo',
            type: 'select',
            required: true,
            values: [
              'tag_adicionada',
              'lead_captado',
              'carrinho_abandonado',
              'falta_registrada',
              'matricula_concluida',
              'tempo_inativo',
              'manual',
            ],
            maxSelect: 1,
          },
          {
            name: 'gatilho_rotulo',
            type: 'text',
            required: false,
            max: 100,
          },
          {
            name: 'segmento_alvo',
            type: 'text',
            required: false,
            max: 100,
          },
          {
            name: 'tags',
            type: 'json',
            required: false,
          },
          {
            name: 'etapas',
            type: 'json',
            required: false,
          },
          {
            name: 'ativo',
            type: 'bool',
          },
          {
            name: 'mensagens_enviadas',
            type: 'number',
            onlyInt: true,
          },
          {
            name: 'conversoes_count',
            type: 'number',
            onlyInt: true,
          },
          {
            name: 'receita_gerada',
            type: 'number',
          },
          {
            name: 'criado_por',
            type: 'relation',
            required: false,
            collectionId: usersCol.id,
            cascadeDelete: false,
            maxSelect: 1,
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
          'CREATE INDEX idx_attendance_rules_ativo ON attendance_rules (ativo)',
          'CREATE INDEX idx_attendance_rules_canal ON attendance_rules (canal_principal)',
          'CREATE INDEX idx_attendance_rules_gatilho ON attendance_rules (gatilho_tipo)',
        ],
      })
      app.save(attendanceRulesCol)
    }

    // 2. Coleção attendance_rule_logs (registro de execuções de cada etapa por lead/aluno)
    if (!app.hasTable('attendance_rule_logs')) {
      const rulesCol = app.findCollectionByNameOrId('attendance_rules')

      const logsCol = new Collection({
        name: 'attendance_rule_logs',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: '', // Público/Hooks podem registrar logs
        updateRule: "@request.auth.id != ''",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        fields: [
          {
            name: 'regua',
            type: 'relation',
            required: true,
            collectionId: rulesCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'etapa_ordem',
            type: 'number',
            onlyInt: true,
          },
          {
            name: 'etapa_titulo',
            type: 'text',
            required: false,
            max: 200,
          },
          {
            name: 'canal',
            type: 'select',
            values: ['whatsapp', 'email', 'in_app'],
            maxSelect: 1,
          },
          {
            name: 'destinatario_nome',
            type: 'text',
            required: false,
            max: 200,
          },
          {
            name: 'destinatario_contato',
            type: 'text',
            required: false,
            max: 200,
          },
          {
            name: 'status',
            type: 'select',
            values: ['enviado', 'falha', 'aguardando', 'convertido'],
            maxSelect: 1,
          },
          {
            name: 'mensagem_snapshot',
            type: 'text',
            required: false,
            max: 2000,
          },
          {
            name: 'resposta_provedor',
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
          'CREATE INDEX idx_rule_logs_regua ON attendance_rule_logs (regua)',
          'CREATE INDEX idx_rule_logs_status ON attendance_rule_logs (status)',
        ],
      })
      app.save(logsCol)
    }

    // 3. Seed inicial fiel à captura 3
    try {
      const rulesCol = app.findCollectionByNameOrId('attendance_rules')

      const existing1 = app.findRecordsByFilter(
        'attendance_rules',
        'nome ~ "Campanha EJA · Funil Completo"',
        '',
        1,
        0,
      )
      if (!existing1 || existing1.length === 0) {
        const rule1 = new Record(rulesCol, {
          nome: 'Campanha EJA · Funil Completo (WhatsApp)',
          descricao:
            'Funil de captação EJA em 5 peças: entrada → qualificação (Fundamental/Médio/Ambos) → objetivo (emprego/faculdade/concurso/realização) → prova de valor (20 anos) → fechamento com consultor',
          canal_principal: 'whatsapp',
          gatilho_tipo: 'tag_adicionada',
          gatilho_rotulo: 'Tag Adicionada',
          segmento_alvo: 'Interesse-EJA',
          tags: [
            'Interesse-EJA',
            'EJA-Fundamental',
            'EJA-Medio',
            'EJA-Ambos',
            'Objetivo-Emprego',
            'Objetivo-Faculdade',
            'Objetivo-Concurso',
            'Objetivo-Realizacao',
            'Lead-Quente-EJA',
            'CTA-QueroMeuDiploma',
            'CTA-VerValor',
            'CTA-FalarConsultor',
            'CTA-ComecarAgora',
          ],
          etapas: [
            {
              ordem: 1,
              titulo: 'Entrada & Qualificação',
              canal: 'whatsapp',
              delay_minutos: 0,
              texto:
                'Olá, {nome}! Vi que você tem interesse em concluir seus estudos com a MudarCurso pelo EJA Reconhecido pelo MEC. Qual etapa você quer finalizar hoje? 1) Fundamental 2) Médio 3) Ambos',
              cta_texto: 'Falar com Consultor',
            },
            {
              ordem: 2,
              titulo: 'Objetivo de Vida',
              canal: 'whatsapp',
              delay_minutos: 120,
              texto:
                'Perfeito, {nome}! Ter o diploma na mão abre portas imediatas. Seu foco principal agora é: Emprego melhor, Concurso Público ou Faculdade?',
              cta_texto: 'Quero Meu Diploma',
            },
            {
              ordem: 3,
              titulo: 'Prova de Valor e Autoridade',
              canal: 'whatsapp',
              delay_minutos: 1440,
              texto:
                '{nome}, são mais de 20 anos formando milhares de alunos no Brasil com registro oficial e publicação em Diário Oficial. Veja depoimentos reais de quem mudou de vida.',
              cta_texto: 'Ver Histórias de Sucesso',
            },
            {
              ordem: 4,
              titulo: 'Oferta Especial de Matrícula',
              canal: 'whatsapp',
              delay_minutos: 2880,
              texto:
                'Consegui uma condição especial com bolsa parcial para a turma deste mês para você começar sem pesar no bolso.',
              cta_texto: 'Ver Valor da Parcela',
            },
            {
              ordem: 5,
              titulo: 'Fechamento com Consultor',
              canal: 'whatsapp',
              delay_minutos: 4320,
              texto:
                '{nome}, restam apenas 2 vagas com desconto na sua cidade. Posso reservar a sua?',
              cta_texto: 'Começar Agora',
            },
          ],
          ativo: true,
          mensagens_enviadas: 156,
          conversoes_count: 23,
          receita_gerada: 4500,
        })
        app.save(rule1)
      }

      const existing2 = app.findRecordsByFilter(
        'attendance_rules',
        'nome ~ "EJA · Recuperação"',
        '',
        1,
        0,
      )
      if (!existing2 || existing2.length === 0) {
        const rule2 = new Record(rulesCol, {
          nome: 'EJA · Recuperação',
          descricao: 'Recuperação de matrícula abandonada — EJA',
          canal_principal: 'whatsapp',
          gatilho_tipo: 'carrinho_abandonado',
          gatilho_rotulo: 'Tag Adicionada',
          segmento_alvo: 'Carrinho-Abandonado',
          tags: [
            'Carrinho-Abandonado',
            'Interesse-EJA',
            'CTA-RetomarMatricula',
            'CTA-QueroBolsa',
            'CTA-FalarWhatsApp',
            'CTA-TirarDuvida',
            'CTA-FinalizarInscricao',
          ],
          etapas: [
            {
              ordem: 1,
              titulo: 'Lembrete de Inscrição em Aberto',
              canal: 'whatsapp',
              delay_minutos: 15,
              texto:
                'Olá, {nome}! Notamos que sua inscrição no EJA não foi finalizada. Aconteceu algum imprevisto na hora do pagamento?',
              cta_texto: 'Retomar Matrícula',
            },
            {
              ordem: 2,
              titulo: 'Atendimento Humanizado',
              canal: 'whatsapp',
              delay_minutos: 180,
              texto:
                '{nome}, estou aqui para te ajudar a tirar qualquer dúvida sobre documentação ou formas de parcelamento sem juros.',
              cta_texto: 'Tirar Dúvida com Atendente',
            },
          ],
          ativo: true,
          mensagens_enviadas: 95,
          conversoes_count: 18,
          receita_gerada: 3200,
        })
        app.save(rule2)
      }

      const existing3 = app.findRecordsByFilter(
        'attendance_rules',
        'nome ~ "Boas-Vindas Novo Lead"',
        '',
        1,
        0,
      )
      if (!existing3 || existing3.length === 0) {
        const rule3 = new Record(rulesCol, {
          nome: 'Boas-Vindas Automáticas ao Novo Lead (Multi-canal)',
          descricao:
            'Gatilho automático disparado no momento em que um visitante preenche a Faixa de Newsletter, o Popup de Saída ou uma Landing Page.',
          canal_principal: 'multicanal',
          gatilho_tipo: 'lead_captado',
          gatilho_rotulo: 'Lead Captado',
          segmento_alvo: 'Novos-Leads',
          tags: ['Lead-Geral', 'Newsletter', 'Popup', 'Boas-Vindas', 'CTA-ConhecerCursos'],
          etapas: [
            {
              ordem: 1,
              titulo: 'E-mail de Boas-Vindas Imediato',
              canal: 'email',
              delay_minutos: 0,
              texto:
                'Olá, {nome}! Ficamos muito felizes com seu interesse em crescer com a Comunidade MudarCurso. Seu guia gratuito já está liberado!',
              cta_texto: 'Acessar Comunidade',
            },
            {
              ordem: 2,
              titulo: 'Apresentação no WhatsApp',
              canal: 'whatsapp',
              delay_minutos: 10,
              texto:
                'Oi, {nome}! Sou da equipe de atendimento da MudarCurso. Vi que você baixou nosso material. Posso te ajudar a encontrar a trilha de qualificação ideal para o seu perfil?',
              cta_texto: 'Conversar no WhatsApp',
            },
            {
              ordem: 3,
              titulo: 'Convite Especial para Aulas Práticas',
              canal: 'in_app',
              delay_minutos: 1440,
              texto:
                '{nome}, você sabia que temos laboratórios práticos e simulação de provas no portal? Conheça agora.',
              cta_texto: 'Explorar Laboratório',
            },
          ],
          ativo: true,
          mensagens_enviadas: 1045,
          conversoes_count: 178,
          receita_gerada: 38500,
        })
        app.save(rule3)
      }
    } catch (seedErr) {
      console.log('Aviso no seed de attendance_rules:', seedErr)
    }
  },
  (app) => {
    try {
      const logsCol = app.findCollectionByNameOrId('attendance_rule_logs')
      app.delete(logsCol)
    } catch (_) {}
    try {
      const rulesCol = app.findCollectionByNameOrId('attendance_rules')
      app.delete(rulesCol)
    } catch (_) {}
  },
)
