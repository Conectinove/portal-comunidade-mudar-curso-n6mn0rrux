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

      // Se houver cupom utilizado, incrementar used_count no registro da coleção coupons
      const usedCouponCode = (enrollment.getString('coupon_code') || '').trim()
      if (usedCouponCode) {
        try {
          const couponRec = $app.findFirstRecordByData('coupons', 'code', usedCouponCode)
          if (couponRec) {
            const currentUses = couponRec.getInt('used_count') || 0
            couponRec.set('used_count', currentUses + 1)
            $app.save(couponRec)
          }
        } catch (couponCountErr) {
          console.warn('Aviso: falha ao incrementar contador do cupom:', couponCountErr)
        }
      }

      // Marcar lead correspondente em checkout_leads como matriculado=true
      const studentEmailLower = (enrollment.getString('student_email') || '').trim().toLowerCase()
      if (studentEmailLower) {
        try {
          const leadRecs = $app.findRecordsByFilter(
            'checkout_leads',
            'email = "' + studentEmailLower + '"',
            '-created',
            1,
            0,
          )
          if (leadRecs.length > 0) {
            const lrec = leadRecs[0]
            lrec.set('matriculado', true)
            $app.save(lrec)
          }
        } catch (leadSyncErr) {
          console.warn('Aviso: falha ao sincronizar checkout_leads no webhook Asaas:', leadSyncErr)
        }
      }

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

      // Enviar WhatsApp via WATI para o aluno (se tiver celular e opt-in ou telefone cadastrado no enrollment/usuário)
      try {
        const studentUserId = enrollment.getString('student')
        let studentUser = null
        if (studentUserId) {
          try {
            studentUser = $app.findRecordById('users', studentUserId)
          } catch (_) {}
        }

        let studentPhone = studentUser ? studentUser.getString('phone') || '' : ''
        let notifyWhatsapp = false
        if (studentUserId) {
          try {
            const userSettingsList = $app.findRecordsByFilter(
              'user_settings',
              'user = "' + studentUserId + '"',
              'created',
              1,
              0,
            )
            if (userSettingsList.length > 0) {
              notifyWhatsapp = userSettingsList[0].getBool('notify_whatsapp') === true
            }
          } catch (_) {}
        }

        // Se tem opt-in e telefone
        if (notifyWhatsapp && studentPhone) {
          let cleanPhone = studentPhone.replace(/\D/g, '')
          if (cleanPhone.length === 10 || cleanPhone.length === 11) {
            cleanPhone = '55' + cleanPhone
          }

          if (cleanPhone.length >= 12) {
            let watiEndpoint = ($os.getenv('WATI_ENDPOINT') || '').trim()
            let watiToken = (
              $os.getenv('WATI_ACCESS_TOKEN') ||
              $os.getenv('WHATSAPP_TOKEN') ||
              ''
            ).trim()

            try {
              const watiConfigs = $app.findRecordsByFilter(
                'whatsapp_config',
                "id != ''",
                'key',
                10,
                0,
              )
              for (const wc of watiConfigs) {
                const k = wc.getString('key')
                const v = wc.getString('value')
                if (k === 'endpoint' && !watiEndpoint) watiEndpoint = v.trim()
                if (k === 'access_token' && !watiToken) watiToken = v.trim()
              }
            } catch (_) {}

            if (watiEndpoint && watiToken) {
              if (watiEndpoint.endsWith('/')) watiEndpoint = watiEndpoint.slice(0, -1)
              let authHdr = watiToken.toLowerCase().startsWith('bearer ')
                ? watiToken
                : 'Bearer ' + watiToken
              const siteUrl = ($os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br').replace(
                /\/$/,
                '',
              )
              const accessCode = enrollment.getString('access_code')
              const studentName = enrollment.getString('student_name') || 'Aluno'

              const studentUrl = siteUrl + '/aluno/' + accessCode
              const waText =
                'Bem-vindo ao SERPRÓ! 🎉\n\n' +
                'Olá, ' +
                studentName +
                '! Parabéns pela sua matrícula no *SERPRÓ — Tecnologia, Métodos & Carreira Pública*!\n\n' +
                'Seu pagamento foi confirmado com sucesso e suas aulas já estão 100% liberadas.\n\n' +
                '🔑 *Seu código de acesso único:* ' +
                accessCode +
                '\n' +
                '🔗 *Acesse sua área de estudos:* ' +
                studentUrl +
                '\n\n' +
                'Qualquer dúvida, conte sempre com a Donna Simpática e a equipe MudarCurso!'

              $http.send({
                url:
                  watiEndpoint +
                  '/api/v1/sendSessionMessage/' +
                  cleanPhone +
                  '?messageText=' +
                  encodeURIComponent(waText),
                method: 'POST',
                headers: {
                  Authorization: authHdr,
                  accept: '*/*',
                },
                timeout: 10,
              })
            }
          }
        }
      } catch (waErr) {
        console.warn('Aviso: falha resiliente no envio de WhatsApp de confirmação Asaas:', waErr)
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
