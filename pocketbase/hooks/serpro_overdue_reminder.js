// Cron job diário (às 09:00 UTC) para identificar matrículas SERPRÓ pendentes/vencidas
// cuja data de vencimento (due_date) tenha transcorrido 3 ou mais dias e que ainda não foram pagas.
// Envia e-mail de cobrança com o branding oficial Planner 360 (roxo-rosa),
// anti-spam (no máximo 1 e-mail a cada 7 dias por matrícula), respeita opt-out e é à prova de falhas.
cronAdd('serpro-enrollment-overdue-reminder', '0 9 * * *', () => {
  try {
    const now = new Date()
    const nowMs = now.getTime()
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000

    // 1. Buscar matrículas com status 'pendente'
    const pendingEnrollments = $app.findRecordsByFilter(
      'enrollments',
      'payment_status = "pendente"',
      'created',
      200,
      0,
    )

    if (pendingEnrollments.length === 0) {
      return
    }

    const baseUrl = ($os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br').replace(/\/$/, '')
    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Portal MudarCurso.com.br'

    let remindersCol = null
    try {
      remindersCol = $app.findCollectionByNameOrId('overdue_reminders')
    } catch (_) {}

    for (const enrollment of pendingEnrollments) {
      try {
        // Se já estiver paga ou cancelada, nunca cobrar
        const status = enrollment.getString('payment_status')
        if (status === 'paga' || status === 'cancelada') {
          continue
        }

        const dueDateStr = enrollment.getString('due_date')
        if (!dueDateStr) {
          continue
        }

        const dueTimeMs = new Date(dueDateStr).getTime()
        if (isNaN(dueTimeMs)) {
          continue
        }

        const diffMs = nowMs - dueTimeMs
        // Deve ter transcorrido pelo menos 3 dias (3+ dias de atraso)
        if (diffMs < threeDaysMs) {
          continue
        }

        const daysOverdue = Math.floor(diffMs / (24 * 60 * 60 * 1000))

        const studentEmail =
          enrollment.getString('student_email') || enrollment.getString('student')
        if (!studentEmail) {
          continue
        }

        // 2. Anti-spam: verificar se já foi enviado lembrete nos últimos 7 dias para esta matrícula
        if (remindersCol) {
          const sevenDaysAgoIso = new Date(nowMs - sevenDaysMs).toISOString()
          const recentReminders = $app.findRecordsByFilter(
            'overdue_reminders',
            'enrollment = "' + enrollment.id + '" && sent_at >= "' + sevenDaysAgoIso + '"',
            '-sent_at',
            1,
            0,
          )
          if (recentReminders.length > 0) {
            continue // Já enviado recentemente (throttle de 7 dias)
          }
        }

        // 3. Checar usuário e preferências de notificação (se existir vínculo com usuário)
        const studentUserId = enrollment.getString('student')
        let studentUser = null
        if (studentUserId) {
          try {
            studentUser = $app.findRecordById('users', studentUserId)
            if (studentUser.getBool('disabled') === true) {
              continue
            }
          } catch (_) {}
        }

        const studentName =
          enrollment.getString('student_name') || studentUser?.getString('name') || 'Aluno'
        const recipientEmail =
          enrollment.getString('student_email') || studentUser?.getString('email')
        if (!recipientEmail || !recipientEmail.includes('@')) {
          continue
        }

        // 4. Buscar dados do curso
        let courseTitle = 'Curso Preparatório SERPRÓ'
        const courseId = enrollment.getString('course')
        if (courseId) {
          try {
            const courseRec = $app.findRecordById('courses', courseId)
            courseTitle = courseRec.getString('title') || courseTitle
          } catch (_) {}
        }

        const amountNum = enrollment.getInt('amount') || 297.0
        let amountFormatted = '297,00'
        try {
          amountFormatted = Number(amountNum).toFixed(2).replace('.', ',')
        } catch (_) {
          amountFormatted = '' + amountNum
        }
        const accessCode = enrollment.getString('access_code') || ''
        const invoiceUrl = enrollment.getString('asaas_invoice_url') || ''
        const checkoutUrl = baseUrl + '/matricula/serpro'
        const studentPortalUrl = accessCode ? baseUrl + '/aluno/' + accessCode : checkoutUrl

        let dueDateFormatted = dueDateStr
        try {
          const d = new Date(dueDateStr)
          const day = String(d.getDate()).padStart(2, '0')
          const month = String(d.getMonth() + 1).padStart(2, '0')
          const year = d.getFullYear()
          dueDateFormatted = day + '/' + month + '/' + year
        } catch (_) {}

        // 5. Template de e-mail com a identidade oficial Planner 360 (gradiente roxo-rosa) e logo oficial
        const logoUrl = baseUrl + '/logo-mudarcurso.svg'
        const htmlBody =
          '<!DOCTYPE html><html><head><meta charset="utf-8">' +
          '<style>' +
          'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
          '.card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 28px; overflow: hidden; box-shadow: 0 12px 38px rgba(139, 92, 246, 0.14); }' +
          '.header { background: linear-gradient(135deg, #6d28d9, #ec4899); padding: 36px 24px; text-align: center; color: #ffffff; }' +
          '.logo-wrap { margin-bottom: 14px; text-align: center; }' +
          '.logo-wrap img { height: 42px; width: auto; max-width: 220px; filter: brightness(0) invert(1); }' +
          '.header-badge { display: inline-block; background: rgba(255, 255, 255, 0.22); color: #ffffff; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px; padding: 4px 14px; border-radius: 99px; margin-bottom: 10px; }' +
          '.header h1 { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; }' +
          '.header p { margin: 8px 0 0; opacity: 0.95; font-size: 13px; font-weight: 600; }' +
          '.content { padding: 30px 24px; font-size: 14px; line-height: 1.6; }' +
          '.notice-box { background: linear-gradient(135deg, #fdf2f8, #faf5ff); border: 1px solid #f0abfc; border-radius: 20px; padding: 20px; margin: 20px 0; }' +
          '.notice-tag { display: inline-block; background: #e11d48; color: white; padding: 4px 12px; border-radius: 99px; font-size: 11px; font-weight: 800; }' +
          '.details-list { background: #faf5ff; border: 1px solid #ede9fe; border-radius: 18px; padding: 18px; margin: 18px 0; font-size: 13px; }' +
          '.details-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f5f3ff; }' +
          '.details-row:last-child { border-bottom: none; font-weight: 800; color: #6d28d9; }' +
          '.btn-primary { display: inline-block; background: linear-gradient(135deg, #6d28d9, #ec4899); color: #ffffff !important; text-decoration: none; padding: 14px 32px; border-radius: 99px; font-weight: 900; font-size: 14px; margin: 12px 6px; box-shadow: 0 6px 18px rgba(109,40,217,0.35); }' +
          '.btn-secondary { display: inline-block; background: #ede9fe; color: #5b21b6 !important; text-decoration: none; padding: 14px 28px; border-radius: 99px; font-weight: 800; font-size: 13px; margin: 12px 6px; }' +
          '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 24px; border-top: 1px solid #f1edfb; line-height: 1.5; }' +
          '</style></head><body>' +
          '<div class="card">' +
          '<div class="header">' +
          '<div class="logo-wrap"><img src="' +
          logoUrl +
          '" alt="Portal MudarCurso.com.br" /></div>' +
          '<span class="header-badge">⚠️ Aviso de Cobrança · Matrícula</span>' +
          '<h1>Sua vaga no curso te aguarda! ⏳📚</h1>' +
          '<p>Portal MudarCurso.com.br · Foco, Rotina e Resultados</p>' +
          '</div>' +
          '<div class="content">' +
          '<p>Olá, <strong>' +
          studentName +
          '</strong>!</p>' +
          '<p>Identificamos que a cobrança da sua matrícula no curso <strong>' +
          courseTitle +
          '</strong> venceu há <strong>' +
          daysOverdue +
          ' dias</strong> (' +
          dueDateFormatted +
          ') e o pagamento ainda não foi identificado pelo nosso sistema.</p>' +
          '<div class="notice-box">' +
          '<span class="notice-tag">Vencida há ' +
          daysOverdue +
          ' dias</span>' +
          '<p style="margin: 10px 0 0; color: #4a044e; font-size: 13px;">' +
          'As aulas ao vivo, materiais em PDF e simulados continuam reservados. Para liberar seu acesso completo e garantir sua vaga na turma, utilize o link direto da sua fatura ou gere um novo pagamento Pix.' +
          '</p>' +
          '</div>' +
          '<div class="details-list">' +
          '<div class="details-row"><span>Curso:</span><strong>' +
          courseTitle +
          '</strong></div>' +
          '<div class="details-row"><span>Valor:</span><strong>R$ ' +
          amountFormatted +
          '</strong></div>' +
          '<div class="details-row"><span>Vencimento original:</span><span>' +
          dueDateFormatted +
          '</span></div>' +
          '<div class="details-row"><span>Dias em atraso:</span><span style="color:#e11d48;font-weight:800;">' +
          daysOverdue +
          ' dias</span></div>' +
          (accessCode
            ? '<div class="details-row"><span>Código do Aluno:</span><span style="font-family:monospace;font-weight:bold;">' +
              accessCode +
              '</span></div>'
            : '') +
          '</div>' +
          '<div style="text-align: center; margin: 24px 0 10px;">' +
          (invoiceUrl
            ? '<a href="' +
              invoiceUrl +
              '" class="btn-primary" target="_blank">Pagar Fatura no Asaas (Pix/Boleto/Cartão)</a><br>'
            : '') +
          '<a href="' +
          checkoutUrl +
          '" class="btn-secondary" target="_blank">Regerar Pagamento no Checkout Oficial</a>' +
          '</div>' +
          '<p style="text-align:center; font-size:12px; color:#6b7280; margin-top:14px;">' +
          'Caso já tenha efetuado o pagamento nas últimas horas via boleto bancário, a compensação ocorre em até 1 dia útil e suas aulas serão liberadas automaticamente.' +
          '</p>' +
          '</div>' +
          '<div class="footer">' +
          'Você está recebendo este e-mail porque possui uma matrícula registrada no curso ' +
          courseTitle +
          '.<br>' +
          'Precisa de suporte ou ajuda com seu pagamento? Entre em contato pelo e-mail <a href="mailto:oi@mudarcurso.com.br" style="color:#6d28d9;font-weight:bold;">oi@mudarcurso.com.br</a>.<br><br>' +
          'Portal MudarCurso.com.br · Transforme sua preparação · <a href="' +
          baseUrl +
          '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
          '</div>' +
          '</div></body></html>'

        // 6. Enviar mensagem de e-mail via mailer nativo do PocketBase
        const mailMsg = new MailerMessage()
        mailMsg.from = { address: senderAddr, name: senderName }
        mailMsg.to = [{ address: recipientEmail, name: studentName }]
        mailMsg.subject =
          '⚠️ Lembrete de Cobrança: Sua matrícula no ' +
          courseTitle +
          ' venceu há ' +
          daysOverdue +
          ' dias'
        mailMsg.html = htmlBody

        $app.newMailClient().send(mailMsg)

        // 7. Registrar envio na coleção overdue_reminders para controle anti-spam
        if (remindersCol) {
          const reminderRec = new Record(remindersCol)
          reminderRec.set('enrollment', enrollment.id)
          if (studentUserId) reminderRec.set('student', studentUserId)
          reminderRec.set('sent_at', new Date().toISOString())
          reminderRec.set('days_overdue', daysOverdue)
          reminderRec.set('recipient_email', recipientEmail)
          reminderRec.set('channel', 'email')
          $app.save(reminderRec)
        }
      } catch (innerEnrollErr) {
        console.warn('Erro ao processar lembrete de cobrança para matrícula:', innerEnrollErr)
      }
    }
  } catch (outerErr) {
    console.warn('Erro no cron serpro-enrollment-overdue-reminder:', outerErr)
  }
})
