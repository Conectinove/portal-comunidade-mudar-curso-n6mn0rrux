// Endpoint para disparo real de campanhas de e-mail marketing pela infraestrutura existente do portal
// Reutiliza o mailer do PocketBase ($app.newMailClient() + MailerMessage) e branding MudarCurso

routerAdd(
  'POST',
  '/backend/v1/marketing/campaigns/dispatch',
  (e) => {
    const authUser = e.auth
    if (!authUser) {
      return e.forbiddenError('Não autenticado.')
    }

    const role = authUser.getString('role')
    if (role !== 'admin' && role !== 'admin_master') {
      return e.forbiddenError('Acesso restrito ao Admin Master.')
    }

    const body = e.requestInfo().body || {}
    const campaignId = (body.campaign_id || '').toString().trim()
    const subject = (body.subject || '').toString().trim()
    const title = (body.title || '').toString().trim()
    const headline = (body.headline || '').toString().trim()
    const contentHtml = (body.content_html || '').toString().trim()
    const targetAudience = (body.target_audience || 'subscribers').toString().trim()
    const isTest = body.is_test === true

    if (!subject || !title) {
      return e.badRequestError('Título e assunto do e-mail são obrigatórios.')
    }

    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
    const senderName = 'Comunidade MudarCurso'
    const portalUrl = 'https://www.mudarcurso.com.br'

    // Obter destinatários
    let recipients = []

    if (isTest) {
      const adminEmail = (authUser.getString('email') || '').trim()
      const adminName = (authUser.getString('name') || 'Admin').trim()
      if (adminEmail && adminEmail.includes('@')) {
        recipients.push({ email: adminEmail, name: adminName + ' (Teste)' })
      }
    } else {
      if (targetAudience === 'subscribers') {
        try {
          const subs = $app.findRecordsByFilter(
            'subscribers',
            "status = 'ativo' || status = ''",
            '-created',
            500,
            0,
          )
          for (const s of subs) {
            const em = (s.getString('email') || '').trim().toLowerCase()
            const nm = (s.getString('name') || 'Assinante').trim()
            if (em && em.includes('@')) {
              recipients.push({ email: em, name: nm })
            }
          }
        } catch (err) {
          console.log('[marketing dispatch] Erro ao buscar subscribers:', err)
        }
      } else {
        try {
          const users = $app.findRecordsByFilter('users', 'disabled != true', '-created', 500, 0)
          for (const u of users) {
            const em = (u.getString('email') || '').trim().toLowerCase()
            const nm = (u.getString('name') || 'Aluno').trim()
            if (em && em.includes('@')) {
              recipients.push({ email: em, name: nm })
            }
          }
        } catch (err) {
          console.log('[marketing dispatch] Erro ao buscar users:', err)
        }
      }
    }

    if (recipients.length === 0) {
      return e.badRequestError('Nenhum destinatário encontrado para o público-alvo selecionado.')
    }

    const mailClient = $app.newMailClient()
    let sentCount = 0
    let failedCount = 0

    // Construção do template HTML oficial da marca
    const buildEmailTemplate = (recipientName) => {
      return (
        '<!DOCTYPE html><html><head><meta charset="utf-8">' +
        '<meta name="viewport" content="width=device-width, initial-scale=1.0">' +
        '<style>' +
        'body { font-family: "Poppins", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background-color: #f7f4fc; margin: 0; padding: 24px 12px; color: #1e1b4b; }' +
        '.container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 16px 40px rgba(107, 3, 237, 0.1); border: 1px solid #ede8f7; }' +
        '.header { background: linear-gradient(135deg, #6B03ED 0%, #db2777 100%); padding: 36px 28px; text-align: center; color: #ffffff; }' +
        '.badge { display: inline-block; background: rgba(255, 255, 255, 0.22); color: #ffffff; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; padding: 5px 16px; border-radius: 99px; margin-bottom: 12px; }' +
        '.header h1 { margin: 0; font-size: 24px; font-weight: 900; line-height: 1.25; }' +
        '.header p { margin: 8px 0 0; opacity: 0.92; font-size: 14px; font-weight: 500; }' +
        '.content { padding: 32px 28px; font-size: 15px; line-height: 1.7; color: #374151; }' +
        '.greeting { font-size: 16px; font-weight: 700; color: #111827; margin-bottom: 16px; }' +
        '.body-html { margin: 20px 0; }' +
        '.cta-box { text-align: center; margin: 32px 0 20px; }' +
        '.cta-btn { display: inline-block; background: linear-gradient(135deg, #6B03ED 0%, #db2777 100%); color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 99px; font-weight: 800; font-size: 15px; box-shadow: 0 10px 20px rgba(107, 3, 237, 0.28); }' +
        '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 24px 28px; border-top: 1px solid #f1edfb; line-height: 1.6; background: #faf9fd; }' +
        '.footer a { color: #6B03ED; text-decoration: none; font-weight: 700; }' +
        '</style></head><body>' +
        '<div class="container">' +
        '<div class="header">' +
        '<span class="badge">✨ Comunidade MudarCurso</span>' +
        '<h1>' +
        title +
        '</h1>' +
        (headline ? '<p>' + headline + '</p>' : '') +
        '</div>' +
        '<div class="content">' +
        '<div class="greeting">Olá, ' +
        recipientName +
        '!</div>' +
        '<div class="body-html">' +
        (contentHtml ||
          '<p>Temos novidades importantes preparadas para você na nossa comunidade.</p>') +
        '</div>' +
        '<div class="cta-box">' +
        '<a href="' +
        portalUrl +
        '/comunidade" class="cta-btn" target="_blank">Acessar a Comunidade</a>' +
        '</div>' +
        '</div>' +
        '<div class="footer">' +
        'Você está recebendo este e-mail oficial porque é membro ou assinante ativo da <strong>Comunidade MudarCurso</strong>.<br>' +
        'Para gerenciar suas preferências ou desativar notificações, <a href="' +
        portalUrl +
        '/comunidade/configuracoes" target="_blank">acesse suas preferências no portal</a>.<br><br>' +
        '© ' +
        new Date().getFullYear() +
        ' MudarCurso · Todos os direitos reservados.' +
        '</div>' +
        '</div></body></html>'
      )
    }

    for (const rec of recipients) {
      try {
        const mailMsg = new MailerMessage()
        mailMsg.from = { address: senderAddr, name: senderName }
        mailMsg.to = [{ address: rec.email, name: rec.name }]
        mailMsg.subject = (isTest ? '[TESTE] ' : '') + subject
        mailMsg.html = buildEmailTemplate(rec.name)

        mailClient.send(mailMsg)
        sentCount++
      } catch (err) {
        console.log('[marketing dispatch] Erro ao enviar para ' + rec.email + ':', err)
        failedCount++
      }
    }

    const nowIso = new Date().toISOString()

    // Atualizar ou criar registro em marketing_broadcasts
    let savedRecord = null
    try {
      let bCol = $app.findCollectionByNameOrId('marketing_broadcasts')
      let bRec = null

      if (campaignId) {
        try {
          bRec = $app.findRecordById('marketing_broadcasts', campaignId)
        } catch (_) {}
      }

      if (!bRec) {
        bRec = new Record(bCol)
        bRec.set('title', title)
        bRec.set('subject', subject)
        bRec.set('headline', headline)
        bRec.set('content_html', contentHtml)
        bRec.set('target_audience', targetAudience)
        bRec.set('created_by', authUser.id)
      }

      if (!isTest) {
        bRec.set('status', sentCount > 0 ? 'sent' : 'failed')
        bRec.set('recipients_count', recipients.length)
        bRec.set('sent_count', sentCount)
        bRec.set('sent_at', nowIso)
      }

      $app.save(bRec)
      savedRecord = { id: bRec.id, status: bRec.getString('status') }
    } catch (saveErr) {
      console.log('[marketing dispatch] Erro ao salvar histórico:', saveErr)
    }

    return e.json(200, {
      success: true,
      is_test: isTest,
      total_recipients: recipients.length,
      sent_count: sentCount,
      failed_count: failedCount,
      record: savedRecord,
    })
  },
  $apis.requireAuth(),
)
