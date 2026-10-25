// Endpoint para o aluno consultar o status atualizado do pagamento do curso
// Verifica o Asaas diretamente caso o webhook ainda não tenha chegado,
// e se confirmado, matricula o aluno de forma idempotente.

routerAdd(
  'GET',
  '/backend/v1/asaas/check-payment/{paymentId}',
  (e) => {
    const authId = e.auth?.id
    if (!authId) return e.unauthorizedError('Autenticação necessária')

    const paymentId = (e.request.pathValue('paymentId') || '').trim()

    if (!paymentId) {
      return e.badRequestError('ID do pagamento é obrigatório.')
    }

    let paymentRec = null
    try {
      paymentRec = $app.findRecordById('course_payments', paymentId)
    } catch (_) {
      try {
        const records = $app.findRecordsByFilter(
          'course_payments',
          'asaas_payment_id = "' + paymentId.replace(/["\\]/g, '') + '"',
          '-created',
          1,
          0,
        )
        if (records.length > 0) paymentRec = records[0]
      } catch (_) {}
    }

    if (!paymentRec) {
      return e.notFoundError('Registro de pagamento não encontrado.')
    }

    // Apenas o dono do pagamento ou admin pode consultar
    const isAdmin = e.auth?.get('role') === 'admin_master'
    if (paymentRec.getString('user') !== authId && !isAdmin) {
      return e.forbiddenError('Acesso não autorizado a este pagamento.')
    }

    let currentStatus = paymentRec.getString('status')
    const asaasPaymentId = paymentRec.getString('asaas_payment_id')

    // Se já estiver confirmado, retorna direto
    if (currentStatus === 'confirmed') {
      return e.json(200, {
        confirmed: true,
        status: 'confirmed',
        payment_id: paymentRec.id,
        course_id: paymentRec.getString('course'),
        paid_at: paymentRec.getString('paid_at'),
        message: 'Pagamento confirmado! Acesso ao curso liberado.',
      })
    }

    // Se tiver asaasPaymentId e a chave estiver presente, consultar Asaas diretamente
    let asaasApiKey = ($os.getenv('ASAAS_API_KEY') || '').trim()
    let asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
    let asaasBaseUrl =
      asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'

    if (!asaasApiKey) {
      try {
        const records = $app.findRecordsByFilter('asaas_config', "id != ''", 'key', 10, 0)
        for (const rec of records) {
          const k = rec.getString('key')
          const v = rec.getString('value')
          if (k === 'api_key' && (!asaasApiKey || asaasApiKey.length < 10)) asaasApiKey = v.trim()
          if (k === 'environment') asaasEnv = v.trim()
          if (k === 'api_base_url') asaasBaseUrl = v.trim()
        }
      } catch (_) {}
    }

    if (asaasApiKey && asaasPaymentId) {
      try {
        const res = $http.send({
          url: asaasBaseUrl + '/payments/' + asaasPaymentId,
          method: 'GET',
          headers: { access_token: asaasApiKey },
          timeout: 15,
        })

        if (res.statusCode >= 200 && res.statusCode < 300) {
          const asaasStatus = res.json?.status // RECEIVED, CONFIRMED, PENDING, OVERDUE, REFUNDED, etc.
          const isReceivedOrConfirmed =
            asaasStatus === 'RECEIVED' ||
            asaasStatus === 'CONFIRMED' ||
            asaasStatus === 'RECEIVED_IN_CASH'

          if (isReceivedOrConfirmed) {
            currentStatus = 'confirmed'
            const paidAtIso =
              res.json?.paymentDate || res.json?.clientPaymentDate || new Date().toISOString()
            paymentRec.set('status', 'confirmed')
            paymentRec.set('paid_at', paidAtIso)
            $app.save(paymentRec)

            // Executar liberação de matrícula e notificações (idempotente)
            const courseId = paymentRec.getString('course')
            const userId = paymentRec.getString('user')
            const courseUser = $app.findRecordById('users', userId)
            let course = null
            try {
              course = $app.findRecordById('courses', courseId)
            } catch (_) {}

            // 1. Matrícula no enrollments (idempotente)
            const existingEnrollments = $app.findRecordsByFilter(
              'enrollments',
              'student = "' + userId + '" && course = "' + courseId + '"',
              '-created',
              1,
              0,
            )

            let enrollment = null
            if (existingEnrollments.length > 0) {
              enrollment = existingEnrollments[0]
              enrollment.set('payment_status', 'paga')
              if (!enrollment.getString('paid_at')) enrollment.set('paid_at', paidAtIso)
              $app.save(enrollment)
            } else {
              // Buscar uma turma para o curso se houver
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
              enrollment = new Record(enrollmentsCol)
              enrollment.set('student', userId)
              if (classId) enrollment.set('class', classId)
              enrollment.set('course', courseId)
              enrollment.set('payment_status', 'paga')
              enrollment.set('paid_at', paidAtIso)
              enrollment.set('amount', 497.0)
              enrollment.set('billing_type', paymentRec.getString('method').toUpperCase())
              enrollment.set('access_code', 'MC-' + $security.randomString(8).toUpperCase())
              enrollment.set('student_name', courseUser.getString('name') || 'Aluno')
              enrollment.set('student_email', courseUser.getString('email') || '')
              enrollment.set('enrollment_origin', 'asaas_course_checkout')
              $app.save(enrollment)
            }

            // 2. Notificação interna ao usuário (deduplicada)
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
            } catch (_) {}

            // 3. Creditar bônus de XP ao aluno (100 XP por matrícula de curso)
            try {
              const currentXp = courseUser.getInt('xp_total') || 0
              courseUser.set('xp_total', currentXp + 100)
              $app.save(courseUser)
            } catch (_) {}
          } else if (asaasStatus === 'OVERDUE') {
            paymentRec.set('status', 'expired')
            $app.save(paymentRec)
            currentStatus = 'expired'
          } else if (asaasStatus === 'REFUNDED') {
            paymentRec.set('status', 'refunded')
            $app.save(paymentRec)
            currentStatus = 'refunded'
          }
        }
      } catch (err) {
        console.warn('Erro ao consultar Asaas pelo paymentId:', err)
      }
    }

    return e.json(200, {
      confirmed: currentStatus === 'confirmed',
      status: currentStatus,
      payment_id: paymentRec.id,
      course_id: paymentRec.getString('course'),
      method: paymentRec.getString('method'),
      amount: paymentRec.getInt('amount') || 497.0,
      paid_at: paymentRec.getString('paid_at') || null,
      pix_qrcode_payload: paymentRec.getString('pix_qrcode_payload') || null,
      pix_qrcode_image: paymentRec.getString('pix_qrcode_image') || null,
      invoice_url: paymentRec.getString('invoice_url') || null,
      bank_slip_url: paymentRec.getString('bank_slip_url') || null,
      bank_slip_code: paymentRec.getString('bank_slip_code') || null,
      message:
        currentStatus === 'confirmed'
          ? 'Pagamento confirmado! Acesso ao curso liberado.'
          : currentStatus === 'expired'
            ? 'Cobrança expirada ou vencida.'
            : 'Aguardando compensação do pagamento pelo Asaas.',
    })
  },
  $apis.requireAuth(),
)
