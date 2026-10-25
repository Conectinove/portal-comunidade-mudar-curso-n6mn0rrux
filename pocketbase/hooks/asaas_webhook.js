routerAdd('POST', '/backend/v1/asaas/webhook', (e) => {
  const body = e.requestInfo().body || {}
  const event = body.event // PAYMENT_RECEIVED, PAYMENT_CONFIRMED, PAYMENT_OVERDUE, etc.
  const payment = body.payment || {}
  const paymentId = payment.id
  const installmentId = payment.installment || ''

  if (!paymentId && !installmentId) {
    return e.json(200, { received: true, ignored: 'no payment or installment id' })
  }

  const isConfirmed = event === 'PAYMENT_RECEIVED' || event === 'PAYMENT_CONFIRMED'
  const isOverdue = event === 'PAYMENT_OVERDUE'
  const isCancelled = event === 'PAYMENT_DELETED' || event === 'PAYMENT_REFUNDED'

  // Buscar enrollment pelo asaas_payment_id ou asaas_installment_id
  let records = []
  if (paymentId) {
    records = $app.findRecordsByFilter(
      'enrollments',
      'asaas_payment_id = "' + paymentId + '"',
      'created',
      1,
      0,
    )
  }

  if (records.length === 0 && installmentId) {
    records = $app.findRecordsByFilter(
      'enrollments',
      'asaas_installment_id = "' + installmentId + '"',
      'created',
      1,
      0,
    )
  }

  if (records.length > 0) {
    const enrollment = records[0]

    // 1. Atualizar cache de installment_data da parcela específica
    let installmentList = []
    const rawJson = enrollment.getString('installment_data') || ''
    if (rawJson) {
      try {
        installmentList = JSON.parse(rawJson)
      } catch (_) {
        installmentList = []
      }
    }

    let foundParcel = false
    let totalParcels = installmentList.length || enrollment.getInt('installment_count') || 1
    let paidParcelsCount = 0

    if (Array.isArray(installmentList) && installmentList.length > 0) {
      for (let i = 0; i < installmentList.length; i++) {
        const item = installmentList[i]
        if (item.id === paymentId) {
          foundParcel = true
          if (isConfirmed) {
            item.status = 'RECEIVED'
            item.payment_date =
              payment.paymentDate || payment.clientPaymentDate || new Date().toISOString()
            if (payment.value) item.paid_value = payment.value
          } else if (isCancelled) {
            item.status = 'CANCELLED'
          } else if (isOverdue) {
            item.status = 'OVERDUE'
          }
        }
        if (
          item.status === 'RECEIVED' ||
          item.status === 'CONFIRMED' ||
          item.status === 'RECEIVED_IN_CASH'
        ) {
          paidParcelsCount++
        }
      }

      if (foundParcel) {
        enrollment.set('installment_data', JSON.stringify(installmentList))
      }
    }

    if (isConfirmed) {
      // Regra: libera acesso na primeira parcela confirmada;
      // se for carnê, registra o pagamento individual
      const wasAlreadyPaid = enrollment.getString('payment_status') === 'paga'
      enrollment.set('payment_status', 'paga')
      if (!enrollment.getString('paid_at')) {
        enrollment.set('paid_at', new Date().toISOString())
      }
      if (payment.billingType) {
        enrollment.set('billing_type', payment.billingType)
      }
      if (payment.invoiceUrl) {
        enrollment.set('asaas_invoice_url', payment.invoiceUrl)
      }
      $app.save(enrollment)

      // Se ainda não tinha disparado confirmação (primeira confirmação)
      if (!wasAlreadyPaid) {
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
            console.warn(
              'Aviso: falha ao sincronizar checkout_leads no webhook Asaas:',
              leadSyncErr,
            )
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
              address: 'oi@mudarcurso.com.br',
              name: 'Portal MudarCurso.com.br',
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
                let rawToken = String(watiToken).trim()
                if (rawToken.toLowerCase().startsWith('bearer ')) {
                  rawToken = rawToken.slice(7).trim()
                }
                const authHdr = 'Bearer ' + rawToken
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

              // Iniciar conta no Onboarding Automatizado (Etapa 1: Boas-vindas & Acesso)
              try {
                const onbAccCol = $app.findCollectionByNameOrId('onboarding_accounts')
                const onbEventsCol = $app.findCollectionByNameOrId('onboarding_events')
                const existingOnb = $app.findRecordsByFilter(
                  'onboarding_accounts',
                  'enrollment = "' + enrollment.id + '"',
                  'created',
                  1,
                  0,
                )

                if (existingOnb.length === 0) {
                  const onbRec = new Record(onbAccCol)
                  onbRec.set('name', enrollment.getString('student_name') || 'Aluno')
                  onbRec.set('phone', studentPhone || '')
                  onbRec.set('email', enrollment.getString('student_email') || '')
                  onbRec.set('product', 'SERPRÓ')
                  onbRec.set('enrollment', enrollment.id)
                  if (studentUserId) onbRec.set('user', studentUserId)
                  onbRec.set('is_active', true)
                  onbRec.set('progress_status', 'no_prazo')
                  onbRec.set('current_step', 1)
                  onbRec.set('days_active', 1)
                  onbRec.set('failures_count', 0)
                  onbRec.set('last_step_advanced_at', new Date().toISOString())
                  onbRec.set('notes', 'Criado automaticamente via confirmação Asaas')
                  $app.save(onbRec)

                  const ev = new Record(onbEventsCol)
                  ev.set('account', onbRec.id)
                  ev.set('step_order', 1)
                  ev.set('step_title', 'Boas-vindas & Acesso')
                  ev.set('channel', 'whatsapp')
                  ev.set('status', 'enviado')
                  ev.set('version_used', 1)
                  ev.set('recipient', studentPhone || 'whatsapp')
                  ev.set('attempts', 1)
                  ev.set(
                    'dispatched_message',
                    'Boas-vindas disparado automaticamente no pagamento Asaas',
                  )
                  $app.save(ev)
                }
              } catch (onbErr) {
                console.warn(
                  'Aviso: falha ao vincular onboarding automático ao pagamento Asaas:',
                  onbErr,
                )
              }
            }
          }
        } catch (waErr) {
          console.warn('Aviso: falha resiliente no envio de WhatsApp de confirmação Asaas:', waErr)
        }
      }
    } else if (isCancelled) {
      if (totalParcels <= 1) {
        enrollment.set('payment_status', 'cancelada')
        $app.save(enrollment)
      }
    } else if (isOverdue) {
      if (payment.dueDate) {
        enrollment.set('due_date', payment.dueDate)
        $app.save(enrollment)
      }
    }
  }

  // ==============================================================
  // 2. BUSCAR E ATUALIZAR EM `course_payments` (CHECKOUT DE CURSOS)
  // ==============================================================
  if (paymentId) {
    try {
      const coursePaymentRecs = $app.findRecordsByFilter(
        'course_payments',
        'asaas_payment_id = "' + paymentId + '"',
        '-created',
        1,
        0,
      )

      if (coursePaymentRecs.length > 0) {
        const cp = coursePaymentRecs[0]
        const wasAlreadyConfirmed = cp.getString('status') === 'confirmed'

        if (isConfirmed) {
          cp.set('status', 'confirmed')
          const paidAtDate =
            payment.paymentDate || payment.clientPaymentDate || new Date().toISOString()
          if (!cp.getString('paid_at')) {
            cp.set('paid_at', paidAtDate)
          }
          if (payment.invoiceUrl) {
            cp.set('invoice_url', payment.invoiceUrl)
          }
          if (payment.bankSlipUrl) {
            cp.set('bank_slip_url', payment.bankSlipUrl)
          }
          $app.save(cp)

          // Se for a primeira confirmação para este curso: matricular e notificar
          if (!wasAlreadyConfirmed) {
            const courseId = cp.getString('course')
            const userId = cp.getString('user')
            let course = null
            let courseUser = null

            try {
              course = $app.findRecordById('courses', courseId)
            } catch (_) {}

            try {
              courseUser = $app.findRecordById('users', userId)
            } catch (_) {}

            // Matrícula em enrollments (idempotente)
            const existingCourseEnrollments = $app.findRecordsByFilter(
              'enrollments',
              'student = "' + userId + '" && course = "' + courseId + '"',
              '-created',
              1,
              0,
            )

            let courseEnrollment = null
            if (existingCourseEnrollments.length > 0) {
              courseEnrollment = existingCourseEnrollments[0]
              courseEnrollment.set('payment_status', 'paga')
              if (!courseEnrollment.getString('paid_at')) {
                courseEnrollment.set('paid_at', paidAtDate)
              }
              $app.save(courseEnrollment)
            } else {
              let classId = null
              try {
                const classes = $app.findRecordsByFilter(
                  'course_classes',
                  'course = "' + courseId + '"',
                  '-created',
                  1,
                  0,
                )
                if (classes.length > 0) classId = classes[0].id
              } catch (_) {}

              const enrollmentsCol = $app.findCollectionByNameOrId('enrollments')
              courseEnrollment = new Record(enrollmentsCol)
              courseEnrollment.set('student', userId)
              if (classId) courseEnrollment.set('class', classId)
              courseEnrollment.set('course', courseId)
              courseEnrollment.set('payment_status', 'paga')
              courseEnrollment.set('paid_at', paidAtDate)
              courseEnrollment.set('amount', cp.getInt('amount') || 497.0)
              courseEnrollment.set('billing_type', (cp.getString('method') || 'PIX').toUpperCase())
              courseEnrollment.set('access_code', 'MC-' + $security.randomString(8).toUpperCase())
              courseEnrollment.set(
                'student_name',
                courseUser ? courseUser.getString('name') || 'Aluno' : 'Aluno',
              )
              courseEnrollment.set(
                'student_email',
                courseUser ? courseUser.getString('email') || '' : '',
              )
              courseEnrollment.set('enrollment_origin', 'asaas_webhook')
              $app.save(courseEnrollment)
            }

            // Notificação interna comemorativa
            try {
              const notifsCol = $app.findCollectionByNameOrId('notifications')
              const existingNotif = $app.findRecordsByFilter(
                'notifications',
                'user = "' + userId + '" && title ~ "Pagamento confirmado"',
                '-created',
                1,
                0,
              )
              if (existingNotif.length === 0) {
                const notif = new Record(notifsCol)
                notif.set('user', userId)
                notif.set('title', 'Pagamento confirmado! 🎉')
                notif.set(
                  'body',
                  'Seu pagamento de R$ 497,00 para o curso ' +
                    (course ? course.getString('title') : '') +
                    ' foi confirmado com sucesso. Bons estudos!',
                )
                notif.set('read', false)
                $app.save(notif)
              }
            } catch (notifErr) {
              console.warn('Aviso: falha ao criar notificação de pagamento:', notifErr)
            }

            // Creditar XP ao aluno (100 XP pela compra e matrícula do curso)
            if (courseUser) {
              try {
                const curXp = courseUser.getInt('xp_total') || 0
                courseUser.set('xp_total', curXp + 100)
                $app.save(courseUser)
              } catch (xpErr) {
                console.warn('Aviso: falha ao creditar XP:', xpErr)
              }
            }
          }
        } else if (isCancelled) {
          cp.set('status', 'cancelled')
          $app.save(cp)
        } else if (isOverdue) {
          cp.set('status', 'expired')
          $app.save(cp)
        }
      }
    } catch (coursePayErr) {
      console.warn('Aviso: falha ao sincronizar course_payments no webhook Asaas:', coursePayErr)
    }
  }

  return e.json(200, { received: true, event: event })
})
