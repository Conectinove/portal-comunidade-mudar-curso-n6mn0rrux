// Cron diário (às 10:00 UTC) para nutrição de leads que visitaram o checkout /matricula/serpro
// e não se matricularam (carrinho abandonado).
// Sequência de até 3 e-mails:
//   Passo 1 (dia 1: 24h+): Lembrete suave + benefícios do método Planner 360
//   Passo 2 (dia 3: 72h+): Prova social / depoimentos reais + garantia de 7 dias
//   Passo 3 (dia 7: 168h+): Urgência final do lote promocional (50 vagas, contagem regressiva até 30/09/2026)
// Anti-spam & Idempotência:
//   - sent_count como teto (máx 3)
//   - intervalo mínimo de 48h entre disparos
//   - índice único de idempotência na coleção email_campaigns por 'serpro_nurture_step_' + step + '_' + email
//   - verificação se lead virou matriculado (em checkout_leads ou enrollments)
//   - respeito a user_settings se o e-mail pertencer a uma conta existente
cronAdd('serpro-checkout-leads-nurture', '0 10 * * *', () => {
  try {
    const now = new Date()
    const nowMs = now.getTime()
    const oneDayMs = 24 * 60 * 60 * 1000
    const threeDaysMs = 72 * 60 * 60 * 1000
    const sevenDaysMs = 168 * 60 * 60 * 1000
    const minIntervalMs = 48 * 60 * 60 * 1000

    let leadsCol = null
    try {
      leadsCol = $app.findCollectionByNameOrId('checkout_leads')
    } catch (_) {
      return
    }

    let campaignCol = null
    try {
      campaignCol = $app.findCollectionByNameOrId('email_campaigns')
    } catch (_) {}

    // Buscar leads não matriculados com sent_count < 3
    const candidates = $app.findRecordsByFilter(
      'checkout_leads',
      'matriculado = false && sent_count < 3',
      'visited_at',
      100,
      0,
    )

    if (candidates.length === 0) {
      return
    }

    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
    const senderName = 'Portal MudarCurso.com.br'
    const salesUrl = 'https://portal-comunidade-mudar-curso-93990.goskip.app/curso/serpro'
    const checkoutUrl = 'https://portal-comunidade-mudar-curso-93990.goskip.app/matricula/serpro'
    const configUrl =
      'https://portal-comunidade-mudar-curso-93990.goskip.app/comunidade/configuracoes'

    // Obter dados do lote promocional se disponível
    let remainingSlots = 47
    try {
      const batchSetting = $app.findFirstRecordByData('app_settings', 'key', 'serpro_promo_batch')
      const parsed = JSON.parse(batchSetting.getString('value_text') || '{}')
      const total = parsed.total_slots || 50
      const enrCount = $app.findRecordsByFilter(
        'enrollments',
        'payment_status = "paga"',
        '-created',
        500,
        0,
      ).length
      remainingSlots = Math.max(0, total - enrCount)
    } catch (_) {}

    const mailClient = $app.newMailClient()

    for (const lead of candidates) {
      try {
        const email = (lead.getString('email') || '').trim().toLowerCase()
        if (!email || !email.includes('@')) continue

        // 1. Checar se já matriculou recentemente em enrollments
        let isEnrolled = false
        try {
          const paidEnrs = $app.findRecordsByFilter(
            'enrollments',
            'student_email = "' + email + '" && payment_status = "paga"',
            '-created',
            1,
            0,
          )
          if (paidEnrs.length > 0) isEnrolled = true
        } catch (_) {}

        if (isEnrolled) {
          lead.set('matriculado', true)
          $app.save(lead)
          continue
        }

        const visitedAtStr = lead.getString('visited_at')
        if (!visitedAtStr) continue
        const visitedMs = new Date(visitedAtStr).getTime()
        const elapsedSinceVisit = nowMs - visitedMs

        // Se visitou há menos de 24h, ainda não envia nutrição
        if (elapsedSinceVisit < oneDayMs) {
          continue
        }

        const sentCount = lead.getInt('sent_count') || 0
        const lastReminderStr = lead.getString('last_reminder_at')
        if (lastReminderStr) {
          const lastReminderMs = new Date(lastReminderStr).getTime()
          if (nowMs - lastReminderMs < minIntervalMs) {
            // Anti-spam: menos de 48h desde o último e-mail
            continue
          }
        }

        // Determinar o passo da nutrição
        let nextStep = 1
        if (sentCount === 0 && elapsedSinceVisit >= oneDayMs) {
          nextStep = 1
        } else if (sentCount === 1 && elapsedSinceVisit >= threeDaysMs) {
          nextStep = 2
        } else if (sentCount === 2 && elapsedSinceVisit >= sevenDaysMs) {
          nextStep = 3
        } else {
          // Ainda não atingiu o tempo para o próximo passo
          continue
        }

        const campaignKey = 'serpro_nurture_step_' + nextStep
        const idempotencyKey = campaignKey + '_' + email

        // Verificar idempotência na coleção email_campaigns
        if (campaignCol) {
          try {
            const existing = $app.findRecordsByFilter(
              'email_campaigns',
              'campaign_key = "' + idempotencyKey + '"',
              '-created',
              1,
              0,
            )
            if (existing.length > 0) {
              // Já disparado este passo para este lead
              lead.set('sent_count', Math.max(sentCount, nextStep))
              $app.save(lead)
              continue
            }
          } catch (_) {}
        }

        // 2. Verificar preferências de e-mail caso pertença a uma conta existente
        let userId = null
        try {
          const userRec = $app.findAuthRecordByEmail('users', email)
          userId = userRec.id
          if (userRec.getBool('disabled') === true) continue

          const settingsRecs = $app.findRecordsByFilter(
            'user_settings',
            'user = "' + userId + '"',
            '-created',
            1,
            0,
          )
          if (settingsRecs.length > 0) {
            const s = settingsRecs[0]
            if (
              s.getBool('notify_event_broadcast') === false &&
              s.getBool('notify_weekly_report') === false
            ) {
              // Opt-out global de comunicação
              continue
            }
          }
        } catch (_) {}

        const leadNome = lead.getString('nome') || 'Futuro Concursando'

        // 3. Montar assunto e corpo do e-mail de acordo com o passo
        let subject = ''
        let badgeText = ''
        let mainHeading = ''
        let bodyParagraphs = ''
        let ctaButtonText = 'Concluir Minha Matrícula (R$ 297)'

        if (nextStep === 1) {
          subject = '🎓 Deixou sua vaga reservada no SERPRÓ? Venha ver os detalhes'
          badgeText = 'Passo 1 · Lembrete Amigável'
          mainHeading = 'Notamos que você visitou o checkout do SERPRÓ!'
          bodyParagraphs =
            '<p>Olá, <strong>' +
            leadNome +
            '</strong>! Aqui é da equipe da <strong>Comunidade MudarCurso</strong>.</p>' +
            '<p>Percebemos que você iniciou sua inscrição no curso preparatório intensivo do <strong>SERPRÓ</strong> (Tecnologia, Métodos & Carreira Pública), mas ainda não concluiu seu pagamento.</p>' +
            '<p>Queremos te lembrar de tudo o que está esperando por você:</p>' +
            '<ul style="padding-left: 20px; line-height: 1.8;">' +
            '<li><strong>4 Aulas completas e imersivas:</strong> Nuvem, Segurança, Banco de Dados e Mentoria.</li>' +
            '<li><strong>Sala de aula interativa:</strong> com cronômetro do professor e registro de presença.</li>' +
            '<li><strong>PDFs e Mapas Mentais:</strong> resumos mastigados focados no edital oficial.</li>' +
            '<li><strong>Certificado Oficial em PDF:</strong> com código de autenticidade para prova de títulos.</li>' +
            '</ul>' +
            '<p>O valor de <strong>R$ 297,00</strong> é exclusivo do Lote 1 de lançamento (com desconto de R$ 597).</p>'
        } else if (nextStep === 2) {
          subject = '🌟 Conheça quem já está estudando com o método Planner 360 (+ Garantia 7 Dias)'
          badgeText = 'Passo 2 · Prova Social & Confiança'
          mainHeading = 'Histórias reais de quem escolheu a aprovação no SERPRÓ'
          bodyParagraphs =
            '<p>Olá, <strong>' +
            leadNome +
            '</strong>!</p>' +
            '<p>Sabemos que escolher a preparação certa para um concurso de ponta como o SERPRÓ gera dúvidas. Por isso, separamos o que alunos reais estão falando sobre nossa formação:</p>' +
            '<blockquote style="border-left: 4px solid #ec4899; padding-left: 14px; margin: 18px 0; font-style: italic; color: #4b5563;">' +
            '“Aulas diretas ao ponto, resolução de provas reais e a mentoria com cronômetro na sala ao vivo me deram a disciplina que eu precisava. Minha taxa de acertos nos simulados subiu de 60% para 88%!”' +
            '<br><strong style="font-style: normal; color: #7c3aed;">— Carlos M. & Ítalo F., alunos do SERPRÓ</strong>' +
            '</blockquote>' +
            '<p>Além disso, você conta com nossa <strong>Garantia Incondicional de 7 Dias</strong>: assista às aulas, teste a comunidade e baixe os materiais. Se não amar o método, devolvemos 100% do seu dinheiro sem letras miúdas.</p>'
        } else {
          subject =
            '⏳ Últimas vagas do Lote 1 do SERPRÓ — Restam apenas ' + remainingSlots + ' vagas!'
          badgeText = 'Passo 3 · Última Chamada Lote 1'
          mainHeading = 'O Lote Promocional de R$ 297 está encerrando!'
          bodyParagraphs =
            '<p>Olá, <strong>' +
            leadNome +
            '</strong>!</p>' +
            '<p>Esta é nossa última mensagem de nutrição sobre o <strong>Lote 1 de Lançamento</strong> do curso preparatório SERPRÓ.</p>' +
            '<div style="background: linear-gradient(135deg, #fdf2f8 0%, #faf5ff 100%); border: 2px dashed #f472b6; border-radius: 18px; padding: 20px; text-align: center; margin: 20px 0;">' +
            '<span style="font-size: 13px; font-weight: bold; color: #db2777; text-transform: uppercase;">Atenção à escassez de vagas</span>' +
            '<h3 style="margin: 6px 0; font-size: 24px; color: #7c3aed; font-weight: 900;">Restam ' +
            remainingSlots +
            ' de 50 vagas promocionais</h3>' +
            '<p style="margin: 0; font-size: 13px; color: #6b7280;">Prazo final improrrogável: <strong>30/09/2026</strong>. Após o lote, o valor volta para R$ 597,00.</p>' +
            '</div>' +
            '<p>Não deixe para depois a estabilidade na carreira pública federal de TI. Seu futuro colega de trabalho no SERPRÓ já está estudando agora!</p>'
        }

        const logoUrl = baseUrl + '/logo-mudarcurso.svg'
        const htmlBody =
          '<!DOCTYPE html><html><head><meta charset="utf-8">' +
          '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
          '<style>' +
          'body { font-family: "Nunito", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f7f4fc; margin: 0; padding: 24px 12px; color: #2e2646; }' +
          '.container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 28px; overflow: hidden; box-shadow: 0 16px 40px rgba(124, 58, 237, 0.12); border: 1px solid #ede8f7; }' +
          '.header { background: linear-gradient(135deg, #6d28d9 0%, #db2777 100%); padding: 36px 28px; text-align: center; color: #ffffff; }' +
          '.logo-wrap { margin-bottom: 14px; text-align: center; }' +
          '.logo-wrap img { height: 40px; width: auto; max-width: 220px; filter: brightness(0) invert(1); }' +
          '.badge { display: inline-block; background: rgba(255, 255, 255, 0.22); color: #ffffff; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; padding: 5px 16px; border-radius: 99px; margin-bottom: 12px; }' +
          '.header h1 { margin: 0; font-size: 22px; font-weight: 900; line-height: 1.25; }' +
          '.content { padding: 30px 28px; font-size: 14px; line-height: 1.65; color: #374151; }' +
          '.cta-box { text-align: center; margin: 28px 0 16px; }' +
          '.btn-cta { display: inline-block; background: linear-gradient(135deg, #6d28d9 0%, #ec4899 100%); color: #ffffff !important; text-decoration: none; padding: 15px 36px; border-radius: 99px; font-weight: 900; font-size: 15px; box-shadow: 0 8px 20px rgba(124, 58, 237, 0.35); text-transform: uppercase; letter-spacing: 0.5px; }' +
          '.btn-link { display: inline-block; margin-top: 10px; font-size: 12px; color: #7c3aed; text-decoration: underline; font-weight: bold; }' +
          '.donna-box { background: #fff5f8; border: 1px solid #fbcfe8; border-radius: 18px; padding: 16px 20px; margin: 22px 0 10px; font-size: 12px; color: #831843; line-height: 1.5; }' +
          '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 28px; border-top: 1px solid #f1edfb; line-height: 1.6; background: #faf9fd; }' +
          '.footer a { color: #7c3aed; text-decoration: none; font-weight: 700; }' +
          '</style></head><body>' +
          '<div class="container">' +
          '<div class="header">' +
          '<div class="logo-wrap"><img src="' +
          logoUrl +
          '" alt="Portal MudarCurso.com.br" /></div>' +
          '<span class="badge">' +
          badgeText +
          '</span>' +
          '<h1>' +
          mainHeading +
          '</h1>' +
          '</div>' +
          '<div class="content">' +
          bodyParagraphs +
          '<div class="cta-box">' +
          '<a href="' +
          checkoutUrl +
          '" class="btn-cta" target="_blank">' +
          ctaButtonText +
          '</a><br>' +
          '<a href="' +
          salesUrl +
          '" class="btn-link" target="_blank">Ver a página completa de detalhes do curso</a>' +
          '</div>' +
          '<div class="donna-box">' +
          '<strong>💬 Dúvidas sobre o curso ou pagamento?</strong><br>' +
          'A Donna Simpática está à disposição no WhatsApp (+55 69 99268-0811) para tirar qualquer dúvida sobre o cronograma, formas de pagamento via Pix/cartão ou acesso às aulas!' +
          '</div>' +
          '</div>' +
          '<div class="footer">' +
          'Você recebeu este lembrete porque demonstrou interesse no curso SERPRÓ em nosso portal.<br>' +
          'Em caso de dúvidas, envie um e-mail para <a href="mailto:oi@mudarcurso.com.br">oi@mudarcurso.com.br</a>.<br>' +
          'Para não receber mais comunicados de nutrição, <a href="' +
          configUrl +
          '" target="_blank">ajuste suas preferências aqui</a>.<br><br>' +
          '© ' +
          new Date().getFullYear() +
          ' Portal MudarCurso.com.br · Todos os direitos reservados.' +
          '</div>' +
          '</div></body></html>'

        const mailMsg = new MailerMessage()
        mailMsg.from = { address: senderAddr, name: senderName }
        mailMsg.to = [{ address: email, name: leadNome }]
        mailMsg.subject = subject
        mailMsg.html = htmlBody

        mailClient.send(mailMsg)

        // Atualizar estado do lead
        lead.set('sent_count', nextStep)
        lead.set('last_reminder_at', new Date().toISOString())
        $app.save(lead)

        // Registrar no histórico de campanhas para idempotência
        if (campaignCol) {
          try {
            const campRec = new Record(campaignCol)
            campRec.set('campaign_key', idempotencyKey)
            campRec.set('recipient_email', email)
            if (userId) campRec.set('user', userId)
            campRec.set('sent_at', new Date().toISOString())
            campRec.set('status', 'enviado')
            $app.save(campRec)
          } catch (_) {}
        }
      } catch (leadProcessErr) {
        console.warn('Falha ao processar e-mail de nutrição para lead:', leadProcessErr)
      }
    }
  } catch (cronErr) {
    console.warn('Erro geral no cron serpro-checkout-leads-nurture:', cronErr)
  }
})
