// Endpoint para disparar a campanha de e-mail de lançamento do curso SERPRÓ
// Respeita regras anti-spam e idempotência (registra envio na coleção email_campaigns)
routerAdd('POST', '/backend/v1/campaigns/serpro-launch/dispatch', (e) => {
  const authRecord = e.auth
  const body = e.requestInfo().body || {}
  const triggerKey = (body.trigger_key || '').toString().trim()

  const isAdmin = authRecord && authRecord.getString('role') === 'admin'
  const isInternalTrigger = triggerKey === 'serpro_campaign_launch_2026'

  if (!isAdmin && !isInternalTrigger) {
    return e.forbiddenError('Acesso negado: apenas administradores podem disparar a campanha.')
  }

  const campaignKey = 'serpro_launch_2026'
  const productionSalesUrl = 'https://portal-comunidade-mudar-curso-93990.goskip.app/curso/serpro'
  const productionCommunityUrl =
    'https://portal-comunidade-mudar-curso-93990.goskip.app/comunidade/configuracoes'

  const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
  const senderName = 'Comunidade MudarCurso'

  let campaignCol = null
  try {
    campaignCol = $app.findCollectionByNameOrId('email_campaigns')
  } catch (err) {
    return e.badRequestError('Coleção email_campaigns não encontrada. Execute as migrações.')
  }

  // 1. Mapear e-mails de usuários que já têm matrícula no curso SERPRÓ (para não mandar de novo para quem já comprou)
  const enrolledEmails = new Set()
  try {
    const enrollments = $app.findRecordsByFilter('enrollments', "id != ''", '-created', 500, 0)
    for (const enr of enrollments) {
      const email = (enr.getString('student_email') || '').trim().toLowerCase()
      if (email) enrolledEmails.add(email)
      const studentId = enr.getString('student')
      if (studentId) {
        try {
          const studentRec = $app.findRecordById('users', studentId)
          const semail = (studentRec.getString('email') || '').trim().toLowerCase()
          if (semail) enrolledEmails.add(semail)
        } catch (_) {}
      }
    }
  } catch (_) {}

  // 2. Mapear quem já recebeu esta campanha (anti-spam / idempotência)
  const alreadySentEmails = new Set()
  try {
    const sentRecords = $app.findRecordsByFilter(
      'email_campaigns',
      'campaign_key = "' + campaignKey + '"',
      '-sent_at',
      1000,
      0,
    )
    for (const sr of sentRecords) {
      const em = (sr.getString('recipient_email') || '').trim().toLowerCase()
      if (em) alreadySentEmails.add(em)
    }
  } catch (_) {}

  // 3. Buscar todos os usuários ativos da comunidade
  let allUsers = []
  try {
    allUsers = $app.findRecordsByFilter('users', "id != ''", '-created', 500, 0)
  } catch (err) {
    return e.json(500, { success: false, error: 'Erro ao buscar usuários: ' + String(err) })
  }

  const results = {
    total_evaluated: allUsers.length,
    sent: 0,
    skipped_disabled: 0,
    skipped_enrolled: 0,
    skipped_optout: 0,
    skipped_already_sent: 0,
    failed: 0,
    details: [],
  }

  const nowIso = new Date().toISOString()
  const mailClient = $app.newMailClient()

  for (const user of allUsers) {
    const userEmail = (user.getString('email') || '').trim().toLowerCase()
    const userName = (user.getString('name') || 'Membro da Comunidade').trim()
    const isDisabled = user.getBool('disabled') === true
    const userId = user.id

    if (!userEmail || !userEmail.includes('@')) {
      continue
    }

    // Pular desativados
    if (isDisabled) {
      results.skipped_disabled++
      continue
    }

    // Pular quem já está matriculado no SERPRÓ
    if (enrolledEmails.has(userEmail)) {
      results.skipped_enrolled++
      continue
    }

    // Pular se já enviou nesta campanha
    if (alreadySentEmails.has(userEmail)) {
      results.skipped_already_sent++
      continue
    }

    // Verificar preferência de e-mail (user_settings) se existir
    let allowEmail = true
    try {
      const settingsRecords = $app.findRecordsByFilter(
        'user_settings',
        'user = "' + userId + '"',
        '-created',
        1,
        0,
      )
      if (settingsRecords.length > 0) {
        const s = settingsRecords[0]
        // Se desativou explicitamente notify_event_broadcast e notify_weekly_report
        if (
          s.getBool('notify_event_broadcast') === false &&
          s.getBool('notify_weekly_report') === false
        ) {
          allowEmail = false
        }
      }
    } catch (_) {}

    if (!allowEmail) {
      results.skipped_optout++
      continue
    }

    // Construção do e-mail com branding oficial Planner 360 (gradientes roxo-rosa, Nunito/Sans, responsivo)
    const subject = '🚀 Lançamento: Curso SERPRÓ — vagas abertas na MudarCurso!'

    const htmlBody =
      '<!DOCTYPE html><html><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
      '<style>' +
      'body { font-family: "Nunito", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f7f4fc; margin: 0; padding: 24px 12px; color: #2e2646; }' +
      '.container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 28px; overflow: hidden; box-shadow: 0 16px 40px rgba(124, 58, 237, 0.12); border: 1px solid #ede8f7; }' +
      '.header { background: linear-gradient(135deg, #7c3aed 0%, #db2777 100%); padding: 42px 28px; text-align: center; color: #ffffff; }' +
      '.badge { display: inline-block; background: rgba(255, 255, 255, 0.22); color: #ffffff; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; padding: 5px 16px; border-radius: 99px; margin-bottom: 14px; }' +
      '.header h1 { margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.5px; line-height: 1.2; }' +
      '.header p { margin: 10px 0 0; opacity: 0.95; font-size: 14px; font-weight: 600; }' +
      '.content { padding: 32px 28px; font-size: 15px; line-height: 1.65; color: #374151; }' +
      '.price-box { background: linear-gradient(135deg, #faf5ff 0%, #fdf2f8 100%); border: 2px dashed #d8b4fe; border-radius: 20px; padding: 22px; margin: 24px 0; text-align: center; }' +
      '.old-price { font-size: 14px; color: #9ca3af; text-decoration: line-through; font-weight: bold; }' +
      '.promo-price { font-size: 32px; font-weight: 900; color: #7c3aed; margin: 4px 0; display: block; }' +
      '.promo-sub { font-size: 12px; color: #6b7280; font-weight: 700; }' +
      '.benefits { background: #faf8ff; border: 1px solid #ede9fe; border-radius: 20px; padding: 22px; margin: 22px 0; }' +
      '.benefit-item { display: flex; align-items: flex-start; margin-bottom: 12px; font-size: 14px; color: #374151; }' +
      '.benefit-item:last-child { margin-bottom: 0; }' +
      '.benefit-icon { color: #ec4899; font-weight: 900; font-size: 16px; margin-right: 10px; line-height: 1.4; }' +
      '.cta-container { text-align: center; margin: 30px 0 16px; }' +
      '.btn-cta { display: inline-block; background: linear-gradient(135deg, #7c3aed 0%, #ec4899 100%); color: #ffffff !important; text-decoration: none; padding: 16px 36px; border-radius: 99px; font-weight: 900; font-size: 16px; box-shadow: 0 10px 24px rgba(124, 58, 237, 0.35); text-transform: uppercase; letter-spacing: 0.5px; }' +
      '.donna-box { background: #fff5f8; border: 1px solid #fbcfe8; border-radius: 18px; padding: 16px 20px; margin: 24px 0; font-size: 13px; color: #831843; line-height: 1.5; }' +
      '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 24px 28px; border-top: 1px solid #f1edfb; line-height: 1.6; background: #faf9fd; }' +
      '.footer a { color: #7c3aed; text-decoration: none; font-weight: 700; }' +
      '</style></head><body>' +
      '<div class="container">' +
      '<div class="header">' +
      '<span class="badge">🚀 Lançamento Oficial · Lote Promocional</span>' +
      '<h1>Curso SERPRÓ — Tecnologia, Métodos & Carreira Pública</h1>' +
      '<p>A sua oportunidade de conquistar a estabilidade pública federal em TI</p>' +
      '</div>' +
      '<div class="content">' +
      '<p>Olá, <strong>' +
      userName +
      '</strong>! Tudo bem com você?</p>' +
      '<p>É com muita alegria que a <strong>Comunidade MudarCurso</strong> abre oficialmente as inscrições para o curso preparatório intensivo do <strong>SERPRÓ</strong> com o consagrado método <strong>Planner 360</strong>!</p>' +
      '<div class="price-box">' +
      '<div class="old-price">De R$ 597,00</div>' +
      '<span class="promo-price">Por apenas R$ 297,00</span>' +
      '<div class="promo-sub">Lote de lançamento limitado a 50 vagas promocionais · Pix com liberação imediata ou Cartão</div>' +
      '</div>' +
      '<div class="benefits">' +
      '<strong style="display:block;margin-bottom:12px;color:#5b21b6;font-size:14px;text-transform:uppercase;letter-spacing:0.5px;">O que você terá acesso imediato:</strong>' +
      '<div class="benefit-item"><span class="benefit-icon">✦</span><span><strong>Aulas Ao Vivo e Gravadas:</strong> resolução minuciosa de provas de informática, engenharia de software e legislação.</span></div>' +
      '<div class="benefit-item"><span class="benefit-icon">✦</span><span><strong>Materiais de Apoio & PDFs:</strong> resumos mastigados, esquemas e mapas mentais focados nos tópicos do edital.</span></div>' +
      '<div class="benefit-item"><span class="benefit-icon">✦</span><span><strong>Simulados Comentados:</strong> banco de testes com ranking de erros e pontuação de XP na comunidade.</span></div>' +
      '<div class="benefit-item"><span class="benefit-icon">✦</span><span><strong>Certificado Oficial Autenticado:</strong> validação digital com código público de autenticidade para prova de títulos.</span></div>' +
      '<div class="benefit-item"><span class="benefit-icon">✦</span><span><strong>Página Pública do Aluno:</strong> acesse todas as suas aulas diretamente sem a necessidade de login ou senhas complexas.</span></div>' +
      '</div>' +
      '<div class="cta-container">' +
      '<a href="' +
      productionSalesUrl +
      '" class="btn-cta" target="_blank">Quero me Matricular</a>' +
      '</div>' +
      '<div class="donna-box">' +
      '<strong>💖 Mensagem da Donna Simpática:</strong><br>' +
      'Oi, ' +
      userName +
      '! Estou aqui acompanhando cada passo da sua jornada. Se precisar tirar dúvidas sobre o curso, cronograma ou formas de pagamento, estou sempre à disposição no WhatsApp (+55 69 9268-6170). As vagas com preço promocional são limitadas ao Lote 1, então garanta logo a sua!' +
      '</div>' +
      '</div>' +
      '<div class="footer">' +
      'Você recebeu este comunicado exclusivo por ser membro ativo da <strong>Comunidade MudarCurso</strong>.<br>' +
      'Para gerenciar suas preferências de notificação ou solicitar descadastro de e-mails informativos, <a href="' +
      productionCommunityUrl +
      '" target="_blank">clique aqui e ajuste suas configurações</a>.<br><br>' +
      '© ' +
      new Date().getFullYear() +
      ' Comunidade MudarCurso · Todos os direitos reservados.<br>' +
      '<a href="' +
      productionSalesUrl +
      '" target="_blank">Conheça todos os detalhes da página de vendas</a>' +
      '</div>' +
      '</div></body></html>'

    try {
      const mailMsg = new MailerMessage()
      mailMsg.from = { address: senderAddr, name: senderName }
      mailMsg.to = [{ address: userEmail, name: userName }]
      mailMsg.subject = subject
      mailMsg.html = htmlBody

      mailClient.send(mailMsg)

      // Registrar envio no banco
      const record = new Record(campaignCol)
      record.set('campaign_key', campaignKey)
      record.set('recipient_email', userEmail)
      record.set('user', userId)
      record.set('sent_at', nowIso)
      record.set('status', 'enviado')
      $app.save(record)

      results.sent++
      results.details.push({ email: userEmail, name: userName, status: 'enviado' })
    } catch (sendErr) {
      console.warn('Falha ao enviar e-mail de campanha para ' + userEmail + ':', sendErr)

      try {
        const record = new Record(campaignCol)
        record.set('campaign_key', campaignKey)
        record.set('recipient_email', userEmail)
        record.set('user', userId)
        record.set('sent_at', nowIso)
        record.set('status', 'falha')
        record.set('error_message', String(sendErr))
        $app.save(record)
      } catch (_) {}

      results.failed++
      results.details.push({
        email: userEmail,
        name: userName,
        status: 'falha',
        error: String(sendErr),
      })
    }
  }

  return e.json(200, {
    success: true,
    campaign_key: campaignKey,
    results: results,
  })
})
