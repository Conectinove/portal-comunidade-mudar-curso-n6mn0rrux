migrate(
  (app) => {
    // 1. WhatsApp de divulgação para Ronaldo (+556992686170)
    const targetPhone = '556992686170'
    const targetUrlProduction =
      'https://portal-comunidade-mudar-curso-93990.goskip.app/curso/serpro'

    const messageText =
      '🎓 *SERPRÓ — Tecnologia, Métodos & Carreira Pública por R$ 297,00 na MudarCurso!*\n\n' +
      'Olá, Ronaldo! Aqui é a *Donna Simpática* do Portal Comunidade MudarCurso. 😊🚀\n\n' +
      'Nossa campanha oficial de lançamento do curso preparatório SERPRÓ está no ar com condições especiais do Lote 1:\n\n' +
      '✨ Aulas ao vivo e gravadas com professores especialistas\n' +
      '📚 Materiais resumidos em PDF e mapas mentais completos\n' +
      '🎯 Simulados comentados com questões reais do edital\n' +
      '📜 Certificado oficial autenticado com validação digital\n' +
      '💬 Comunidade ativa, gamificação de estudos e suporte direto comigo!\n\n' +
      '👉 *Garanta sua vaga ou compartilhe:* ' +
      targetUrlProduction +
      '\n\n' +
      'Vamos juntos transformar sua trajetória em Tecnologia Pública! Abraços carinhosos,\n*Donna Simpática* 💖'

    let endpoint = ($os.getenv('WATI_ENDPOINT') || '').trim()
    let token = ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim()

    try {
      const records = app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 20, 0)
      for (const rec of records) {
        const k = rec.getString('key')
        const v = rec.getString('value')
        if (k === 'endpoint' && !endpoint) endpoint = v.trim()
        if (k === 'access_token' && !token) token = v.trim()
      }
    } catch (_) {}

    console.log('[MIGRATION 0038] Endpoint WATI:', endpoint, 'Token existe?', Boolean(token))

    // 2. Disparo da Campanha de E-mail de Lançamento
    const campaignKey = 'serpro_launch_2026'
    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
    const senderName = 'Comunidade MudarCurso'

    const campaignCol = app.findCollectionByNameOrId('email_campaigns')

    const enrolledEmails = new Set()
    try {
      const enrollments = app.findRecordsByFilter('enrollments', "id != ''", '-created', 500, 0)
      for (const enr of enrollments) {
        const email = (enr.getString('student_email') || '').trim().toLowerCase()
        if (email) enrolledEmails.add(email)
        const studentId = enr.getString('student')
        if (studentId) {
          try {
            const studentRec = app.findRecordById('users', studentId)
            const semail = (studentRec.getString('email') || '').trim().toLowerCase()
            if (semail) enrolledEmails.add(semail)
          } catch (_) {}
        }
      }
    } catch (_) {}

    const alreadySentEmails = new Set()
    try {
      const sentRecords = app.findRecordsByFilter(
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

    const allUsers = app.findRecordsByFilter('users', "id != ''", '-created', 500, 0)
    const mailClient = app.newMailClient()
    const nowIso = new Date().toISOString()

    let sentCount = 0
    let failCount = 0

    for (const user of allUsers) {
      const userEmail = (user.getString('email') || '').trim().toLowerCase()
      const userName = (user.getString('name') || 'Membro da Comunidade').trim()
      const isDisabled = user.getBool('disabled') === true
      const userId = user.id

      if (!userEmail || !userEmail.includes('@')) continue
      if (isDisabled) continue
      if (enrolledEmails.has(userEmail)) continue
      if (alreadySentEmails.has(userEmail)) continue

      let allowEmail = true
      try {
        const settingsRecords = app.findRecordsByFilter(
          'user_settings',
          'user = "' + userId + '"',
          '-created',
          1,
          0,
        )
        if (settingsRecords.length > 0) {
          const s = settingsRecords[0]
          if (
            s.getBool('notify_event_broadcast') === false &&
            s.getBool('notify_weekly_report') === false
          ) {
            allowEmail = false
          }
        }
      } catch (_) {}

      if (!allowEmail) continue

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
        '<p>É com muita alegria que a <strong>Comunidade MudarCurso</strong> abre oficialmente as inscrições para o curso preparatório intensivo do <strong>SERPRÓ</strong> com o método <strong>Planner 360</strong>!</p>' +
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
        targetUrlProduction +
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
        'Para gerenciar suas preferências de notificação ou solicitar descadastro de e-mails informativos, acesse suas configurações na comunidade.<br><br>' +
        '© ' +
        new Date().getFullYear() +
        ' Comunidade MudarCurso · Todos os direitos reservados.<br>' +
        '<a href="' +
        targetUrlProduction +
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

        const record = new Record(campaignCol)
        record.set('campaign_key', campaignKey)
        record.set('recipient_email', userEmail)
        record.set('user', userId)
        record.set('sent_at', nowIso)
        record.set('status', 'enviado')
        app.save(record)
        sentCount++
      } catch (mErr) {
        console.warn('[MIGRATION 0038] Falha ao enviar para ' + userEmail + ':', mErr)
        try {
          const record = new Record(campaignCol)
          record.set('campaign_key', campaignKey)
          record.set('recipient_email', userEmail)
          record.set('user', userId)
          record.set('sent_at', nowIso)
          record.set('status', 'falha')
          record.set('error_message', String(mErr))
          app.save(record)
        } catch (_) {}
        failCount++
      }
    }

    console.log(
      '[MIGRATION 0038] Campanha disparada. Enviados com sucesso:',
      sentCount,
      'Falhas:',
      failCount,
    )
  },
  (app) => {
    // Revert opcional
  },
)
