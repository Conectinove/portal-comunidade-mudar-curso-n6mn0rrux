migrate(
  (app) => {
    const rulesCol = app.findCollectionByNameOrId('student_notification_rules')
    const eventsCol = app.findCollectionByNameOrId('student_journey_events')
    const usersCol = app.findCollectionByNameOrId('_pb_users_auth_')
    const goalsCol = app.findCollectionByNameOrId('student_goals')

    // 1. Matriz de Notificações da Spec §5 (23 regras completas com templates verbatim)
    const rules = [
      {
        rule_key: 'cadastro_concluido',
        trigger_name: 'lead_created',
        when_label: 'Imediato',
        delay_hours: 0,
        target_audience: 'Interessado',
        channel: 'email_whatsapp',
        priority: 'P4',
        template_text:
          'Seu cadastro na Comunidade MudarCurso foi recebido com sucesso! Escolha sua trilha de aprendizagem e comece agora.',
        suggested_action: 'Confirmar recebimento e indicar próximo passo',
        deep_link: '/catalogo',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'pedido_contato',
        trigger_name: 'contact_requested',
        when_label: 'Imediato, dentro do horário de atendimento',
        delay_hours: 0,
        target_audience: 'Lead / Equipe',
        channel: 'portal_whatsapp',
        priority: 'P2',
        template_text:
          'Recebemos sua solicitação de orientação. Nosso time de consultores entrará em contato em breve.',
        suggested_action: 'Informar prazo esperado e permitir acompanhar solicitação',
        deep_link: '/comunidade/notificacoes',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'matricula_confirmada',
        trigger_name: 'enrollment_confirmed',
        when_label: 'Imediato',
        delay_hours: 0,
        target_audience: 'Matriculado',
        channel: 'email_portal',
        priority: 'P2',
        template_text:
          'Seu acesso ao curso está pronto. O primeiro passo é simples: abra a aula inicial e conclua a atividade de boas-vindas. Se travar em qualquer ponto, toque em ‘Preciso de ajuda’.',
        suggested_action: 'Acessar curso, concluir onboarding e conhecer a primeira atividade',
        deep_link: '/aluno',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'acesso_liberado',
        trigger_name: 'access_granted',
        when_label: 'Imediato',
        delay_hours: 0,
        target_audience: 'Matriculado',
        channel: 'email_portal',
        priority: 'P3',
        template_text:
          'Seu ambiente de aprendizagem está 100% liberado! Abra sua primeira aula e inicie sua jornada agora.',
        suggested_action: 'Abrir primeira aula',
        deep_link: '/comunidade/sala-de-aula',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'onboarding_incompleto_24h',
        trigger_name: 'onboarding_pending_24h',
        when_label: 'Após 24h',
        delay_hours: 24,
        target_audience: 'Matriculado',
        channel: 'portal_whatsapp',
        priority: 'P3',
        template_text:
          'Faltam apenas alguns passos para concluir seu onboarding! Retome de onde parou para aproveitar tudo o que o portal oferece.',
        suggested_action: 'Retomar o passo pendente ou pedir ajuda',
        deep_link: '/aluno/onboarding',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'onboarding_incompleto_72h',
        trigger_name: 'onboarding_pending_72h',
        when_label: 'Após 72h no máximo',
        delay_hours: 72,
        target_audience: 'Matriculado + Sucesso',
        channel: 'portal_whatsapp',
        priority: 'P3',
        template_text:
          'Percebemos que seu onboarding ainda não foi finalizado. Precisa de apoio da nossa equipe para começar?',
        suggested_action: 'Retomar o passo pendente ou acionar equipe pedagógica',
        deep_link: '/aluno/onboarding',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'primeira_aula_nao_iniciada',
        trigger_name: 'first_lesson_not_started_48h',
        when_label: '48h após liberação, se matrícula ativa',
        delay_hours: 48,
        target_audience: 'Aluno',
        channel: 'portal',
        priority: 'P3',
        template_text:
          'Sua primeira aula está pronta te esperando! Dedique 15 minutos hoje para dar o pontapé inicial.',
        suggested_action: 'Abrir aula inicial ou falar com suporte',
        deep_link: '/comunidade/sala-de-aula',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'aula_modulo_concluido',
        trigger_name: 'lesson_completed',
        when_label: 'Imediato',
        delay_hours: 0,
        target_audience: 'Aluno',
        channel: 'portal',
        priority: 'P4',
        template_text:
          'Você concluiu uma aula com sucesso! Continue avançando para consolidar seu aprendizado prático.',
        suggested_action: 'Reconhecer avanço e apresentar próxima prática',
        deep_link: '/comunidade/sala-de-aula',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'meta_proxima_prazo',
        trigger_name: 'goal_due_soon',
        when_label: '24h antes, configurável',
        delay_hours: 24,
        target_audience: 'Aluno',
        channel: 'portal_email',
        priority: 'P3',
        template_text:
          'Sua meta está próxima do prazo. Quer manter o prazo, ajustar a data ou receber ajuda para concluir?',
        suggested_action: 'Revisar plano e abrir tarefa',
        deep_link: '/aluno?tab=jornada',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'meta_concluida',
        trigger_name: 'goal_completed',
        when_label: 'Imediato',
        delay_hours: 0,
        target_audience: 'Aluno',
        channel: 'portal',
        priority: 'P4',
        template_text:
          'Meta cumprida! Parabéns pela dedicação. A evidência foi registrada na sua linha do tempo.',
        suggested_action: 'Celebrar entrega e registrar evidência/portfólio',
        deep_link: '/aluno?tab=jornada',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'meta_atrasada',
        trigger_name: 'goal_overdue',
        when_label: '24h após prazo, uma vez',
        delay_hours: 24,
        target_audience: 'Aluno',
        channel: 'portal',
        priority: 'P3',
        template_text:
          'Sua meta venceu ontem. O portal não pune atrasos: você pode concluir agora, estender o prazo ou pedir orientação.',
        suggested_action: 'Oferecer opções: concluir, ajustar prazo ou pedir apoio',
        deep_link: '/aluno?tab=jornada',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'aula_ao_vivo_proxima_24h',
        trigger_name: 'live_class_24h',
        when_label: '24h antes da aula ao vivo',
        delay_hours: 24,
        target_audience: 'Aluno inscrito',
        channel: 'portal_whatsapp',
        priority: 'P3',
        template_text:
          'Lembrete: sua aula ao vivo acontecerá amanhã. Prepare seu material e confirme sua presença.',
        suggested_action: 'Ver horário, local/link e opção de avisar ausência',
        deep_link: '/gestao?tab=presenca',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'aula_ao_vivo_proxima_1h',
        trigger_name: 'live_class_1h',
        when_label: '1h antes da aula ao vivo',
        delay_hours: 1,
        target_audience: 'Aluno inscrito',
        channel: 'portal_whatsapp',
        priority: 'P2',
        template_text: 'Falta apenas 1 hora para o início da sua aula! A sala já está liberada.',
        suggested_action: 'Acessar a sala virtual ou preparar presença',
        deep_link: '/comunidade/sala-de-aula',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'falta_registrada',
        trigger_name: 'absence_marked',
        when_label: 'Assim que registrada, após validação',
        delay_hours: 0,
        target_audience: 'Aluno',
        channel: 'portal_whatsapp',
        priority: 'P2',
        template_text:
          'Sentimos sua falta na aula recente. Quer combinar uma reposição ou contar para a equipe o que aconteceu?',
        suggested_action: 'Confirmar falta e escolher reposição/contato',
        deep_link: '/aluno?tab=jornada',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'falta_sem_retorno',
        trigger_name: 'absence_unanswered_24h',
        when_label: '1 dia útil depois da falta',
        delay_hours: 24,
        target_audience: 'Aluno + Equipe',
        channel: 'portal_whatsapp',
        priority: 'P3',
        template_text:
          'Olá! Queremos te apoiar na reposição dos conteúdos da aula perdida. Como podemos ajudar?',
        suggested_action: 'Verificar se precisa de apoio e combinar retomada',
        deep_link: '/aluno?tab=jornada',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'duas_faltas_consecutivas',
        trigger_name: 'consecutive_absences_2',
        when_label: 'Após segunda falta confirmada',
        delay_hours: 0,
        target_audience: 'Aluno + Equipe Pedagógica',
        channel: 'portal_whatsapp',
        priority: 'P2',
        template_text:
          'Identificamos duas faltas consecutivas. Nosso time pedagógico preparou um plano de acolhimento e reposição para você.',
        suggested_action: 'Contato humano prioritário e plano de retorno',
        deep_link: '/gestao?tab=jornada-acompanhamento',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'queda_de_atividade_7d',
        trigger_name: 'inactivity_7d',
        when_label: '7 dias sem atividade em curso ativo',
        delay_hours: 168,
        target_audience: 'Aluno',
        channel: 'portal',
        priority: 'P3',
        template_text:
          'Faz alguns dias que você não acessa o portal. Podemos retomar com uma atividade curta de 15 minutos, ajustar seu plano ou pausar os lembretes. O que funciona melhor?',
        suggested_action: 'Retomar com uma ação curta ou informar pausa',
        deep_link: '/aluno',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'atividade_estacionada_14d',
        trigger_name: 'inactivity_14d',
        when_label: '14 dias sem atividade e sem resposta',
        delay_hours: 336,
        target_audience: 'Equipe de Sucesso / Consultor',
        channel: 'staff_task',
        priority: 'P3',
        template_text:
          'Aluno com 14 dias sem atividade e sem retorno aos contatos automáticos. Revisar histórico antes de novo contato humanizado.',
        suggested_action: 'Revisar caso antes de novo contato; evitar disparos repetidos',
        deep_link: '/gestao?tab=jornada-acompanhamento',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'avaliacao_disponivel',
        trigger_name: 'assessment_available',
        when_label: 'Imediato',
        delay_hours: 0,
        target_audience: 'Aluno',
        channel: 'portal',
        priority: 'P3',
        template_text:
          'Um novo simulado/avaliação está liberado para testar seus conhecimentos e fixar o conteúdo.',
        suggested_action: 'Fazer avaliação ou revisar conteúdo de apoio',
        deep_link: '/comunidade/simulado',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'resultado_avaliacao',
        trigger_name: 'assessment_graded',
        when_label: 'Após correção',
        delay_hours: 0,
        target_audience: 'Aluno',
        channel: 'portal',
        priority: 'P4',
        template_text:
          'O resultado da sua avaliação já está disponível no portal. Confira o feedback e os pontos de reforço.',
        suggested_action: 'Mostrar resultado, feedback e próximo conteúdo recomendado',
        deep_link: '/comunidade/simulado',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'certificado_emitido',
        trigger_name: 'certificate_issued',
        when_label: 'Imediato',
        delay_hours: 0,
        target_audience: 'Concluinte',
        channel: 'email_portal',
        priority: 'P4',
        template_text:
          'Parabéns! Seu certificado oficial foi emitido com chave de autenticidade pública. Compartilhe no seu portfólio e redes.',
        suggested_action: 'Baixar certificado e montar/atualizar portfólio',
        deep_link: '/comunidade/certificados',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'renovacao_premium',
        trigger_name: 'premium_renewal_7d',
        when_label: '7 dias antes do término',
        delay_hours: 168,
        target_audience: 'Premium',
        channel: 'portal_email',
        priority: 'P3',
        template_text:
          'Seu nível Premium está ativo até breve. Consulte os benefícios e a forma de renovação no portal.',
        suggested_action: 'Revisar benefícios, condições e preferência de continuidade',
        deep_link: '/aluno?tab=centro-beneficios',
        repeat_limit: 1,
        is_active: true,
      },
      {
        rule_key: 'cancelamento_solicitado',
        trigger_name: 'account_cancellation_requested',
        when_label: 'Confirmação imediata',
        delay_hours: 0,
        target_audience: 'Pessoa',
        channel: 'email',
        priority: 'P2',
        template_text:
          'Recebemos sua solicitação. Informamos o protocolo de atendimento e os próximos passos operacionais.',
        suggested_action: 'Informar protocolo e próximos passos aplicáveis',
        deep_link: '/comunidade/minha-conta',
        repeat_limit: 1,
        is_active: true,
      },
    ]

    for (const r of rules) {
      try {
        const existing = app.findFirstRecordByData(
          'student_notification_rules',
          'rule_key',
          r.rule_key,
        )
        if (!existing) {
          const rec = new Record(rulesCol, r)
          app.save(rec)
        }
      } catch (_) {
        const rec = new Record(rulesCol, r)
        app.save(rec)
      }
    }

    // 2. Seed de eventos retroativos para Ronaldo Barreto (drcox5vr49xsgc9)
    // Ronaldo Barreto é o usuário principal de teste e Admin Master
    const ronaldoId = 'drcox5vr49xsgc9'
    let ronaldoExists = false
    try {
      const user = app.findRecordById(usersCol, ronaldoId)
      if (user) ronaldoExists = true
    } catch (_) {}

    if (ronaldoExists) {
      const ronaldoEvents = [
        {
          event_id: 'evt_ronaldo_001_lead',
          person_id: ronaldoId,
          event_type: 'lead_created',
          occurred_at: '2026-09-08 09:10:00.000Z',
          source: 'portal',
          actor_type: 'student',
          actor_id: ronaldoId,
          channel: 'site',
          status: 'success',
          metadata: { origin: 'landing_serpro', utm_source: 'organico' },
        },
        {
          event_id: 'evt_ronaldo_002_enroll',
          person_id: ronaldoId,
          enrollment_id: 'q2c73xjkrnmq48s',
          course_id: '18e6ascmpbtb1gf',
          event_type: 'enrollment_confirmed',
          occurred_at: '2026-09-08 12:45:00.000Z',
          source: 'portal',
          actor_type: 'system',
          channel: 'sistema',
          status: 'success',
          metadata: { course: 'SERPRÓ Concursos', payment_method: 'BOLETO' },
        },
        {
          event_id: 'evt_ronaldo_003_access',
          person_id: ronaldoId,
          event_type: 'access_granted',
          occurred_at: '2026-09-08 12:46:00.000Z',
          source: 'automação',
          actor_type: 'system',
          channel: 'sistema',
          status: 'success',
          metadata: { plan: 'Plano Conectinove' },
        },
        {
          event_id: 'evt_ronaldo_004_onboarding',
          person_id: ronaldoId,
          event_type: 'onboarding_step_completed',
          occurred_at: '2026-09-10 14:20:00.000Z',
          source: 'portal',
          actor_type: 'student',
          actor_id: ronaldoId,
          channel: 'site',
          status: 'success',
          metadata: { step: 1, title: 'Boas-vindas e Tour Guiado' },
        },
        {
          event_id: 'evt_ronaldo_005_lesson_start',
          person_id: ronaldoId,
          course_id: '18e6ascmpbtb1gf',
          event_type: 'lesson_started',
          occurred_at: '2026-09-12 18:30:00.000Z',
          source: 'portal',
          actor_type: 'student',
          actor_id: ronaldoId,
          channel: 'site',
          status: 'success',
          metadata: { lesson_title: 'Introdução ao Método MudarCurso' },
        },
        {
          event_id: 'evt_ronaldo_006_lesson_done',
          person_id: ronaldoId,
          course_id: '18e6ascmpbtb1gf',
          event_type: 'lesson_completed',
          occurred_at: '2026-09-12 19:15:00.000Z',
          source: 'portal',
          actor_type: 'student',
          actor_id: ronaldoId,
          channel: 'site',
          status: 'success',
          metadata: { lesson_title: 'Introdução ao Método MudarCurso', xp_earned: 50 },
        },
        {
          event_id: 'evt_ronaldo_007_goal_created',
          person_id: ronaldoId,
          event_type: 'goal_created',
          occurred_at: '2026-10-15 10:00:00.000Z',
          source: 'portal',
          actor_type: 'student',
          actor_id: ronaldoId,
          channel: 'site',
          status: 'success',
          metadata: {
            goal_title: 'Concluir 3 aulas de Informática Essencial',
            type: 'aprendizagem',
          },
        },
        {
          event_id: 'evt_ronaldo_008_attendance',
          person_id: ronaldoId,
          class_id: '1ymu9sb3cdvqqzq',
          event_type: 'attendance_marked',
          occurred_at: '2026-10-17 19:30:00.000Z',
          source: 'equipe',
          actor_type: 'professor',
          channel: 'aula presencial',
          status: 'present',
          metadata: { note: 'Presente e participativo na resolução de questões' },
        },
        {
          event_id: 'evt_ronaldo_009_milestone',
          person_id: ronaldoId,
          event_type: 'milestone_reached',
          occurred_at: '2026-10-18 11:00:00.000Z',
          source: 'automação',
          actor_type: 'system',
          channel: 'site',
          status: 'success',
          metadata: { milestone: '500+ XP Alcançados no Mês', level: 2 },
        },
      ]

      for (const ev of ronaldoEvents) {
        try {
          const existing = app.findFirstRecordByData(
            'student_journey_events',
            'event_id',
            ev.event_id,
          )
          if (!existing) {
            const rec = new Record(eventsCol, ev)
            app.save(rec)
          }
        } catch (_) {
          const rec = new Record(eventsCol, ev)
          app.save(rec)
        }
      }

      // Seed de metas iniciais para Ronaldo
      const initialGoals = [
        {
          student: ronaldoId,
          goal_id: 'goal_ronaldo_001',
          description: 'Completar módulo 1 do curso SERPRÓ e praticar simulado',
          type: 'aprendizagem',
          criteria: 'Assistir às videoaulas e acertar pelo menos 70% das questões',
          due_date: '2026-10-25 23:59:00.000Z',
          status: 'em_andamento',
          origin: 'aluno',
        },
        {
          student: ronaldoId,
          goal_id: 'goal_ronaldo_002',
          description: 'Elaborar portfólio prático de automação com planilhas',
          type: 'portfolio',
          criteria: 'Criar documento PDF demonstrando a planilha funcional',
          due_date: '2026-10-28 23:59:00.000Z',
          status: 'planejada',
          origin: 'aluno',
        },
        {
          student: ronaldoId,
          goal_id: 'goal_ronaldo_003',
          description: 'Manter 100% de frequência nas próximas duas semanas',
          type: 'frequencia',
          criteria: 'Sem ausências nas aulas agendadas',
          due_date: '2026-10-31 23:59:00.000Z',
          status: 'planejada',
          origin: 'plano pedagógico',
        },
      ]

      for (const g of initialGoals) {
        try {
          const existing = app.findFirstRecordByData('student_goals', 'goal_id', g.goal_id)
          if (!existing) {
            const rec = new Record(goalsCol, g)
            app.save(rec)
          }
        } catch (_) {
          const rec = new Record(goalsCol, g)
          app.save(rec)
        }
      }
    }
  },
  (app) => {
    // down: no-op para migrações de seed
  },
)
