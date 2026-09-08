routerAdd('POST', '/backend/v1/asaas/webhook', (e) => {
  const body = e.requestInfo().body || {}
  const event = body.event // PAYMENT_RECEIVED, PAYMENT_CONFIRMED, PAYMENT_OVERDUE, etc.
  const payment = body.payment || {}
  const paymentId = payment.id

  if (!paymentId) {
    return e.json(200, { received: true, ignored: 'no payment id' })
  }

  const isConfirmed = event === 'PAYMENT_RECEIVED' || event === 'PAYMENT_CONFIRMED'
  const isOverdue = event === 'PAYMENT_OVERDUE'
  const isCancelled = event === 'PAYMENT_DELETED' || event === 'PAYMENT_REFUNDED'

  const records = $app.findRecordsByFilter(
    'enrollments',
    'asaas_payment_id = "' + paymentId + '"',
    'created',
    1,
    0,
  )

  if (records.length > 0) {
    const enrollment = records[0]

    if (isConfirmed) {
      enrollment.set('payment_status', 'paga')
      enrollment.set('paid_at', new Date().toISOString())
      if (payment.billingType) {
        enrollment.set('billing_type', payment.billingType)
      }
      if (payment.invoiceUrl) {
        enrollment.set('asaas_invoice_url', payment.invoiceUrl)
      }
      $app.save(enrollment)

      // Enviar e-mail de confirmação ao aluno se tiver e-mail
      const studentEmail = enrollment.getString('student_email')
      if (studentEmail) {
        try {
          const accessCode = enrollment.getString('access_code')
          const siteUrl = (
            $os.getenv('SITE_URL') || 'https://comunidade.mudarcurso.com.br'
          ).replace(/\/$/, '')
          const publicUrl = siteUrl + '/aluno/' + accessCode

          const mail = new MailerMessage()
          mail.from = {
            address: 'nao-responda@mudarcurso.com.br',
            name: 'Comunidade MudarCurso',
          }
          mail.to = [{ address: studentEmail }]
          mail.subject = '🎉 Matrícula Confirmada e Aulas Liberadas — MudarCurso'
          mail.html =
            '<h2>Olá, ' +
            (enrollment.getString('student_name') || 'Aluno') +
            '!</h2>' +
            '<p>Seu pagamento via Asaas foi confirmado com sucesso. Sua vaga e suas aulas na turma estão 100% liberadas!</p>' +
            '<p>Acompanhe seu progresso, histórico e certificado pela sua <strong>Página Pública do Aluno</strong>:</p>' +
            '<p><a href="' +
            publicUrl +
            '">' +
            publicUrl +
            '</a></p>' +
            '<p>Código de acesso único: <strong>' +
            accessCode +
            '</strong></p>'
          $app.newMailClient().send(mail)
        } catch (mailErr) {
          console.log('Erro ao enviar e-mail de confirmação de matrícula:', mailErr)
        }
      }
    } else if (isCancelled) {
      enrollment.set('payment_status', 'cancelada')
      $app.save(enrollment)
    } else if (isOverdue) {
      // Deixar pendente, com due_date registrada
      if (payment.dueDate) {
        enrollment.set('due_date', payment.dueDate)
        $app.save(enrollment)
      }
    }
  }

  return e.json(200, { received: true, event: event })
})
