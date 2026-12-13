// Hook financeiro — Frentes 2 e 3 (Portal Comunidade MudarCurso)
//
// Rotas admin (exigem login + role admin/admin_master):
//   GET  /backend/v1/financeiro/renewals-preview
//   POST /backend/v1/financeiro/renew-enrollment
//   GET  /backend/v1/financeiro/installments-due
//   POST /backend/v1/financeiro/send-installment-reminders
// Cron diário 07:00: financeiro_lembretes_diario (silencioso sem whatsapp_config).
//
// Convenções do projeto (JSVM v0.23+): toda a lógica DENTRO de cada callback
// (declarações de topo não são visíveis nos callbacks); filtros/sort/limit
// literais no findRecordsByFilter; sem e.requestInfo().pathParams; $os.getenv
// para segredos.
// Transporte WhatsApp = WATI (mesmo padrão de financial_send_reminder.js):
// config lida da COLEÇÃO whatsapp_config (endpoint + access_token), com
// fallback para env (WATI_API_ENDPOINT/WATI_ACCESS_TOKEN) e para app_settings
// key='whatsapp_config' campo value_text (JSON com endpoint/access_token).
// E-mail é enviado incondicionalmente ANTES do WhatsApp e nunca é bloqueado
// por canal ausente.

routerAdd(
  'GET',
  '/backend/v1/financeiro/renewals-preview',
  (e) => {
    const ADMIN_ROLES = ['admin', 'admin_master']
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || ADMIN_ROLES.indexOf(role) === -1) {
      return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
    }

    const items = []
    let active = []
    try {
      active = $app.findRecordsByFilter(
        'enrollments',
        'payment_status != "cancelada"',
        '-created',
        60,
        0,
      )
    } catch (err) {
      console.warn('[financeiro] erro ao ler enrollments (renováveis): ' + err)
    }

    for (const enr of active) {
      const courseId = enr.getString('course') || ''
      let courseTitle = ''
      let coursePrice = 0
      try {
        const course = $app.findRecordById('courses', courseId)
        courseTitle = course.getString('title')
        coursePrice = course.getFloat('price') || 0
      } catch (_) {}

      // Última cobrança confirmada/pendente desta matrícula (para valor e status)
      let lastPayment = null
      try {
        // course_payments não tem campo enrollment (verificado no schema live);
        // a matrícula guarda o id do pagamento Asaas mais recente.
        const enrAsaasId = (enr.getString('asaas_payment_id') || '').trim()
        let pays = []
        if (enrAsaasId) {
          pays = $app.findRecordsByFilter(
            'course_payments',
            'asaas_payment_id = "' + enrAsaasId + '"',
            '-created',
            1,
            0,
          )
        }
        if (pays.length > 0) lastPayment = pays[0]
      } catch (_) {}

      const currentDue = enr.get('due_date')
      items.push({
        enrollment_id: enr.id,
        student_name: enr.getString('student_name') || 'Aluno',
        course_id: courseId,
        course_title: courseTitle || 'Curso',
        amount: lastPayment ? Number(lastPayment.get('amount')) || 0 : coursePrice,
        due_date: currentDue || null,
        payment_status: enr.getString('payment_status') || '',
        last_renewal_at: enr.get('last_renewal_at') || null,
        renewals_count: Number(enr.get('renewals_count')) || 0,
        has_pending_renewal: lastPayment ? lastPayment.getString('status') === 'pending' : false,
      })
    }

    return e.json(200, { success: true, items: items })
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/financeiro/renew-enrollment',
  (e) => {
    const ADMIN_ROLES = ['admin', 'admin_master']
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || ADMIN_ROLES.indexOf(role) === -1) {
      return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
    }

    const body = e.requestInfo().body || {}
    const enrollmentId = (body.enrollment_id || '').toString().trim()
    const months = Math.max(1, Math.min(24, parseInt(body.months || 1, 10) || 1))
    const methodInput = (body.method || 'pix').toString().toLowerCase()
    if (!enrollmentId) {
      return e.json(400, { success: false, message: 'O campo enrollment_id é obrigatório.' })
    }

    let enrollment = null
    try {
      enrollment = $app.findRecordById('enrollments', enrollmentId)
    } catch (_) {
      return e.json(404, { success: false, message: 'Matrícula não encontrada.' })
    }

    const status = (enrollment.getString('payment_status') || '').toLowerCase()
    if (status === 'cancelada' || status === 'cancelled' || status === 'canceled') {
      return e.json(400, {
        success: false,
        message: 'Matrícula cancelada não pode ser renovada. Reabra-a antes de renovar.',
      })
    }

    const courseId = enrollment.getString('course') || ''
    let course = null
    try {
      course = $app.findRecordById('courses', courseId)
    } catch (_) {
      course = null
    }
    if (!course) {
      return e.json(404, { success: false, message: 'Curso da matrícula não encontrado.' })
    }

    const coursePrice = course.getFloat('price') || 0
    if (coursePrice <= 0) {
      return e.json(400, {
        success: false,
        message: 'Curso sem preço definido — defina o preço do curso antes de renovar.',
      })
    }

    const asaasApiKey = ($os.getenv('ASAAS_API_KEY') || '').trim()
    if (!asaasApiKey || asaasApiKey.length < 10) {
      return e.json(400, {
        success: false,
        message: 'Asaas não configurado no servidor (ASAAS_API_KEY ausente).',
      })
    }
    const asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
    const asaasBaseUrl =
      asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'

    const studentName = enrollment.getString('student_name') || 'Aluno'
    const studentEmail = enrollment.getString('student_email') || ''
    const cleanCpf = (enrollment.getString('student_cpf') || '').replace(/\D/g, '')

    // Localiza (ou cria) o pagante no Asaas
    let asaasCustomerId = enrollment.getString('asaas_customer_id') || ''
    if (!asaasCustomerId && studentEmail) {
      try {
        const s1 = $http.send({
          url: asaasBaseUrl + '/customers?email=' + encodeURIComponent(studentEmail),
          method: 'GET',
          headers: { access_token: asaasApiKey },
          timeout: 15,
        })
        if (s1.json?.data && s1.json.data.length > 0) asaasCustomerId = s1.json.data[0].id
      } catch (err) {
        console.warn('[financeiro] busca de customer por email falhou: ' + err)
      }
    }
    if (!asaasCustomerId && cleanCpf) {
      try {
        const s2 = $app ? null : null
        const s3 = $http.send({
          url: asaasBaseUrl + '/customers?cpfCnpj=' + encodeURIComponent(cleanCpf),
          method: 'GET',
          headers: { access_token: asaasApiKey },
          timeout: 15,
        })
        if (s3.json?.data && s3.json.data.length > 0) asaasCustomerId = s3.json.data[0].id
      } catch (err) {
        console.warn('[financeiro] busca de customer por cpf falhou: ' + err)
      }
    }
    if (!asaasCustomerId) {
      try {
        const custRes = $http.send({
          url: asaasBaseUrl + '/customers',
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            access_token: asaasApiKey,
          },
          body: JSON.stringify({
            name: studentName,
            email: studentEmail,
            cpfCnpj: cleanCpf || undefined,
            notificationDisabled: false,
          }),
          timeout: 20,
        })
        if (custRes.statusCode >= 200 && custRes.statusCode < 300) {
          asaasCustomerId = custRes.json?.id || ''
        }
      } catch (err) {
        console.warn('[financeiro] criação de customer falhou: ' + err)
      }
    }
    if (!asaasCustomerId) {
      return e.json(502, {
        success: false,
        message: 'Não foi possível localizar/criar o pagante no Asaas.',
      })
    }

    // Cobrança de renovação (vencimento em 7 dias)
    const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    let asaasBillingType = 'PIX'
    let internalMethod = 'pix'
    if (methodInput === 'boleto' || methodInput === 'bank_slip') {
      asaasBillingType = 'BOLETO'
      internalMethod = 'boleto'
    } else if (
      methodInput === 'cartao' ||
      methodInput === 'credit_card' ||
      methodInput === 'cartão'
    ) {
      asaasBillingType = 'CREDIT_CARD'
      internalMethod = 'cartao'
    }

    let asaasPaymentId = ''
    let invoiceUrl = ''
    let errorDetail = ''
    try {
      const payRes = $http.send({
        url: asaasBaseUrl + '/payments',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          access_token: asaasApiKey,
        },
        body: JSON.stringify({
          customer: asaasCustomerId,
          billingType: asaasBillingType,
          value: coursePrice,
          dueDate: dueDate,
          description:
            'Renovação de matrícula: ' +
            course.getString('title') +
            ' — Portal Comunidade MudarCurso',
          postalService: false,
        }),
        timeout: 20,
      })
      if (payRes.statusCode >= 200 && payRes.statusCode < 300) {
        asaasPaymentId = payRes.json?.id || ''
        invoiceUrl = payRes.json?.invoiceUrl || ''
      } else {
        errorDetail =
          (payRes.json?.errors && payRes.json.errors[0] && payRes.json.errors[0].description) ||
          'HTTP ' + payRes.statusCode
      }
    } catch (err) {
      console.warn('[financeiro] erro Asaas na renovação: ' + err)
      errorDetail = 'Falha de comunicação com o Asaas.'
    }

    if (!asaasPaymentId) {
      return e.json(502, {
        success: false,
        message: 'Não foi possível gerar a cobrança de renovação no Asaas: ' + errorDetail,
      })
    }

    // Registra em course_payments marcada como renovação (origin='renewal', mig 1775001000)
    const paymentsCol = $app.findCollectionByNameOrId('course_payments')
    const paymentRec = new Record(paymentsCol)
    paymentRec.set('user', enrollment.getString('student'))
    paymentRec.set('course', courseId)
    paymentRec.set('enrollment', enrollment.id)
    paymentRec.set('amount', coursePrice)
    paymentRec.set('currency', 'BRL')
    paymentRec.set('method', internalMethod)
    paymentRec.set('status', 'pending')
    paymentRec.set('origin', 'renewal')
    paymentRec.set('attempts', 1)
    paymentRec.set('asaas_payment_id', asaasPaymentId)
    paymentRec.set('asaas_customer_id', asaasCustomerId)
    if (invoiceUrl) paymentRec.set('invoice_url', invoiceUrl)
    paymentRec.set(
      'metadata',
      JSON.stringify({
        reason: 'enrollment_renewal',
        enrollment_id: enrollment.id,
        student_name: studentName,
        student_email: studentEmail,
        months: months,
      }),
    )
    $app.save(paymentRec)

    // Registra a renovação na matrícula (campos novos da migração 1775001000)
    try {
      enrollment.set('last_renewal_at', new Date().toISOString())
      enrollment.set('renewals_count', (Number(enrollment.get('renewals_count')) || 0) + 1)
      const currentDue = enrollment.get('due_date')
      const baseDue = currentDue ? new Date(currentDue).getTime() : Date.now()
      const newDue = Math.max(Date.now(), baseDue) + months * 30 * 24 * 60 * 60 * 1000
      enrollment.set('due_date', new Date(newDue).toISOString())
      if (asaasPaymentId) enrollment.set('asaas_payment_id', asaasPaymentId)
      $app.save(enrollment)
    } catch (errUpd) {
      console.warn('[financeiro] falha ao atualizar matrícula após renovação: ' + errUpd)
    }

    return e.json(200, {
      success: true,
      message: 'Renovação gerada! Cobrança Asaas criada e matrícula atualizada.',
      payment_id: paymentRec.id,
      asaas_payment_id: asaasPaymentId,
      invoice_url: invoiceUrl,
      enrollment_due_date: enrollment.get('due_date'),
    })
  },
  $apis.requireAuth(),
)

routerAdd(
  'GET',
  '/backend/v1/financeiro/installments-due',
  (e) => {
    const ADMIN_ROLES = ['admin', 'admin_master']
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || ADMIN_ROLES.indexOf(role) === -1) {
      return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
    }
    const q = e.requestInfo().query || {}
    let windowDays = parseInt(q.window_days || 3, 10) || 3
    if (windowDays < 0 || windowDays > 30) windowDays = 3

    const now = Date.now()
    const limitMs = now + windowDays * 24 * 60 * 60 * 1000
    const results = []
    let enrollments = []
    try {
      enrollments = $app.findRecordsByFilter(
        'enrollments',
        'payment_status != "cancelada"',
        '-created',
        500,
        0,
      )
    } catch (err) {
      console.warn('[financeiro] erro ao ler enrollments (parcelas): ' + err)
    }

    for (const enr of enrollments) {
      const installmentDataRaw = enr.getString('installment_data') || ''
      let schedule = []
      try {
        const parsed = installmentDataRaw ? JSON.parse(installmentDataRaw) : []
        if (Array.isArray(parsed)) schedule = parsed
      } catch (_) {
        schedule = []
      }
      if (schedule.length === 0) {
        const count = Number(enr.get('installment_count')) || 0
        const value = Number(enr.get('installment_value')) || 0
        if (count > 0 && value > 0) {
          const base = new Date(enr.get('created') || Date.now()).getTime()
          for (let i = 0; i < count; i++) {
            schedule.push({
              number: i + 1,
              due_date: new Date(base + i * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
              value: value,
            })
          }
        }
      }
      if (schedule.length === 0) continue

      for (const inst of schedule) {
        if (!inst || inst.paid) continue
        const dueRaw = inst.due_date || inst.dueDate || ''
        if (!dueRaw) continue
        const dueMs = new Date(dueRaw).getTime()
        if (isNaN(dueMs)) continue
        if (dueMs < now - 24 * 60 * 60 * 1000) continue
        if (dueMs > limitMs) continue
        let courseTitle = 'Curso'
        try {
          const course = $app.findRecordById('courses', enr.getString('course'))
          courseTitle = course.getString('title')
        } catch (_) {}
        results.push({
          enrollment_id: enr.id,
          student_name: enr.getString('student_name') || 'Aluno',
          student_phone: (enr.getString('student_phone') || '').replace(/\D/g, ''),
          course_id: enr.getString('course') || '',
          course_title: courseTitle,
          installment_number: Number(inst.number) || 0,
          amount: Number(inst.value) || Number(enr.get('amount')) || 0,
          due_date: dueRaw,
          reminder_sent_at: enr.get('last_reminder_sent_at') || null,
        })
        break
      }
    }

    // Estado do WhatsApp — WATI (só leitura — nada é enviado aqui).
    // Fonte: coleção whatsapp_config (endpoint/access_token) → env → app_settings value_text.
    let waConfigured = false
    let waReason = null
    try {
      let wUrl = ''
      let wTok = ''
      let cfgRows = []
      try {
        cfgRows = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 15, 0)
      } catch (errCol) {
        cfgRows = []
        console.warn('[financeiro] erro ao ler coleção whatsapp_config: ' + errCol)
      }
      for (const wrec of cfgRows) {
        const k = (wrec.getString('key') || '').trim()
        const v = (wrec.getString('value') || '').trim()
        if (k === 'endpoint' && !wUrl) wUrl = v
        if (k === 'access_token' && !wTok) wTok = v
      }
      if (!wUrl) {
        wUrl = ($os.getenv('WATI_API_ENDPOINT') || $os.getenv('WHATSAPP_ENDPOINT') || '').trim()
      }
      if (!wTok) {
        wTok = ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim()
      }
      if (!wUrl || !wTok) {
        try {
          const fb = $app.findRecordsByFilter(
            'app_settings',
            "key = 'whatsapp_config'",
            '-created',
            1,
            0,
          )
          if (fb.length > 0) {
            const raw = fb[0].getString('value_text') || ''
            const parsed = raw ? JSON.parse(raw) : null
            const fbUrl = ((parsed && parsed.endpoint) || '').toString().trim()
            const fbTok = ((parsed && parsed.access_token) || '').toString().trim()
            if (fbUrl && fbTok) {
              wUrl = fbUrl
              wTok = fbTok
            }
          }
        } catch (_) {}
      }
      if (wUrl && wTok) {
        // Token normalizado (remove prefixo 'Bearer ' se existir) e endpoint com barra final
        wTok = wTok.replace(/^Bearer\s+/i, '').trim()
        if (!/\/$/.test(wUrl)) wUrl += '/'
        waConfigured = true
      } else {
        waReason = 'whatsapp_config ausente ou sem endpoint/access_token (WATI)'
      }
    } catch (err) {
      waReason = 'whatsapp_config ilegível: ' + err
    }

    return e.json(200, {
      success: true,
      window_days: windowDays,
      items: results,
      whatsapp_configured: waConfigured,
      whatsapp_reason: waReason,
    })
  },
  $apis.requireAuth(),
)

routerAdd(
  'POST',
  '/backend/v1/financeiro/send-installment-reminders',
  (e) => {
    const ADMIN_ROLES = ['admin', 'admin_master']
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || ADMIN_ROLES.indexOf(role) === -1) {
      return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
    }
    const body = e.requestInfo().body || {}
    let windowDays = parseInt(body.window_days || 3, 10) || 3
    if (windowDays < 0 || windowDays > 30) windowDays = 3

    const now = Date.now()
    const limitMs = now + windowDays * 24 * 60 * 60 * 1000
    const due = []
    let enrollments = []
    try {
      enrollments = $app.findRecordsByFilter(
        'enrollments',
        'payment_status != "cancelada"',
        '-created',
        500,
        0,
      )
    } catch (err) {
      console.warn('[financeiro] erro ao ler enrollments (disparo): ' + err)
    }

    for (const enr of enrollments) {
      const installmentDataRaw = enr.getString('installment_data') || ''
      let schedule = []
      try {
        const parsed = installmentDataRaw ? JSON.parse(installmentDataRaw) : []
        if (Array.isArray(parsed)) schedule = parsed
      } catch (_) {
        schedule = []
      }
      if (schedule.length === 0) {
        const count = Number(enr.get('installment_count')) || 0
        const value = Number(enr.get('installment_value')) || 0
        if (count > 0 && value > 0) {
          const base = new Date(enr.get('created') || Date.now()).getTime()
          for (let i = 0; i < count; i++) {
            schedule.push({
              number: i + 1,
              due_date: new Date(base + i * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
              value: value,
            })
          }
        }
      }
      if (schedule.length === 0) continue

      for (const inst of schedule) {
        if (!inst || inst.paid) continue
        const dueRaw = inst.due_date || inst.dueDate || ''
        if (!dueRaw) continue
        const dueMs = new Date(dueRaw).getTime()
        if (isNaN(dueMs)) continue
        if (dueMs < now - 24 * 60 * 60 * 1000) continue
        if (dueMs > limitMs) continue
        due.push({
          enrollment_id: enr.id,
          student_name: enr.getString('student_name') || 'Aluno',
          student_email: (enr.getString('student_email') || '').trim(),
          student_phone: (enr.getString('student_phone') || '').replace(/\D/g, ''),
          course_id: enr.getString('course') || '',
          installment_number: Number(inst.number) || 0,
          amount: Number(inst.value) || Number(enr.get('amount')) || 0,
          due_date: dueRaw,
          reminder_sent_at: enr.get('last_reminder_sent_at') || null,
        })
        break
      }
    }

    if (due.length === 0) {
      return e.json(200, {
        success: true,
        sent: 0,
        email_sent: 0,
        skipped: 0,
        message: 'Nenhuma parcela a vencer na janela de ' + windowDays + ' dia(s).',
      })
    }

    // Carrega e valida a config WATI (padrão do projeto: sem config → avisa e pula;
    // e-mail segue sendo enviado — o canal não configurado nunca bloqueia o outro).
    // Fonte: coleção whatsapp_config (endpoint/access_token) → env → app_settings value_text.
    let waCfg = null
    let waReason = null
    try {
      let wUrl = ''
      let wTok = ''
      let cfgRows = []
      try {
        cfgRows = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 15, 0)
      } catch (errCol) {
        cfgRows = []
        console.warn('[financeiro] erro ao ler coleção whatsapp_config: ' + errCol)
      }
      for (const wrec of cfgRows) {
        const k = (wrec.getString('key') || '').trim()
        const v = (wrec.getString('value') || '').trim()
        if (k === 'endpoint' && !wUrl) wUrl = v
        if (k === 'access_token' && !wTok) wTok = v
      }
      if (!wUrl) {
        wUrl = ($os.getenv('WATI_API_ENDPOINT') || $os.getenv('WHATSAPP_ENDPOINT') || '').trim()
      }
      if (!wTok) {
        wTok = ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim()
      }
      if (!wUrl || !wTok) {
        try {
          const fb = $app.findRecordsByFilter(
            'app_settings',
            "key = 'whatsapp_config'",
            '-created',
            1,
            0,
          )
          if (fb.length > 0) {
            const raw = fb[0].getString('value_text') || ''
            const parsed = raw ? JSON.parse(raw) : null
            const fbUrl = ((parsed && parsed.endpoint) || '').toString().trim()
            const fbTok = ((parsed && parsed.access_token) || '').toString().trim()
            if (fbUrl && fbTok) {
              wUrl = fbUrl
              wTok = fbTok
            }
          }
        } catch (_) {}
      }
      if (wUrl && wTok) {
        // Token normalizado (remove prefixo 'Bearer ' se existir) e endpoint com barra final
        wTok = wTok.replace(/^Bearer\s+/i, '').trim()
        if (!/\/$/.test(wUrl)) wUrl += '/'
        waCfg = { endpoint: wUrl, token: wTok }
      } else {
        waReason = 'whatsapp_config ausente ou sem endpoint/access_token (WATI)'
      }
    } catch (err) {
      waReason = 'whatsapp_config ilegível: ' + err
    }

    function fmtBrlLocal(v) {
      return 'R$ ' + (Number(v) || 0).toFixed(2).replace('.', ',')
    }
    function fmtDateLocal(d) {
      const dt = new Date(d)
      return (
        String(dt.getDate()).padStart(2, '0') +
        '/' +
        String(dt.getMonth() + 1).padStart(2, '0') +
        '/' +
        dt.getFullYear()
      )
    }

    let sent = 0
    let emailSent = 0
    let emailFailed = 0
    let skipped = 0
    let lastError = ''
    for (const item of due) {
      let courseTitle = 'seu curso'
      try {
        const course = $app.findRecordById('courses', item.course_id)
        courseTitle = course.getString('title')
      } catch (_) {}

      const msg =
        'Olá, ' +
        item.student_name +
        '! Passando para lembrar que a parcela ' +
        (item.installment_number || 1) +
        ' do curso "' +
        courseTitle +
        '" no valor de ' +
        fmtBrlLocal(item.amount) +
        ' vence em ' +
        fmtDateLocal(item.due_date) +
        '.' +
        ' Qualquer dúvida, responda esta mensagem. 💙'

      let ok = false
      let sendErr = ''

      // ---- E-mail transacional (mailer do PocketBase) — sempre que houver e-mail
      if (item.student_email) {
        try {
          const message = new MailerMessage()
          message.setFrom({
            address: $os.getenv('MAILER_FROM') || 'nao-responder@mudarcurso.com.br',
          })
          message.setTo([{ address: item.student_email }])
          message.setSubject(
            'Lembrete: parcela ' +
              (item.installment_number || 1) +
              ' vence em ' +
              fmtDateLocal(item.due_date) +
              ' — ' +
              courseTitle,
          )
          message.setHtml(
            '<p>Olá, <strong>' +
              item.student_name +
              '</strong>!</p>' +
              '<p>Passando para lembrar que a <strong>parcela ' +
              (item.installment_number || 1) +
              '</strong> do curso <strong>"' +
              courseTitle +
              '"</strong> no valor de <strong>' +
              fmtBrlLocal(item.amount) +
              '</strong> vence em <strong>' +
              fmtDateLocal(item.due_date) +
              '</strong>.</p>' +
              '<p>Qualquer dúvida, responda este e-mail. 💙</p>' +
              '<p style="color:#888;font-size:12px">Portal Comunidade MudarCurso</p>',
          )
          $app.newMailClient().send(message)
          emailSent++
        } catch (mailErr) {
          emailFailed++
          console.warn(
            '[financeiro] falha ao enviar e-mail p/ ' + item.student_email + ': ' + mailErr,
          )
        }
      }

      // ---- WhatsApp (WATI) — só quando a config completa existir
      if (waCfg && item.student_phone) {
        const cleanPhone = (item.student_phone || '').replace(/\D/g, '')
        if (cleanPhone && cleanPhone.length >= 10) {
          const normalizedPhone = cleanPhone.startsWith('55') ? cleanPhone : '55' + cleanPhone
          try {
            const res = $http.send({
              url:
                waCfg.endpoint +
                'api/v1/sendSessionMessage/' +
                normalizedPhone +
                '?messageText=' +
                encodeURIComponent(msg),
              method: 'POST',
              headers: {
                Authorization: 'Bearer ' + waCfg.token,
                accept: '*/*',
              },
              timeout: 15,
            })
            if (res.statusCode >= 200 && res.statusCode < 300) {
              ok = true
            } else {
              sendErr = 'WATI HTTP ' + res.statusCode + ': ' + ((res.raw || '') + '').slice(0, 120)
            }
          } catch (err) {
            sendErr = String(err)
          }
        } else {
          sendErr = 'telefone inválido'
        }
      }

      if (ok) {
        sent++
        try {
          const enr = $app.findRecordById('enrollments', item.enrollment_id)
          enr.set('last_reminder_sent_at', new Date().toISOString())
          $app.save(enr)
        } catch (errSave) {
          console.warn('[financeiro] falha ao marcar lembrete enviado: ' + errSave)
        }
      } else if (!item.student_phone || !waCfg) {
        skipped++
      } else {
        skipped++
        lastError = sendErr || 'erro desconhecido'
        console.warn(
          '[financeiro] falha ao enviar lembrete p/ ' + item.student_phone + ': ' + lastError,
        )
      }
    }

    // Marca último disparo também quando só o e-mail saiu (evita reenvio em dobro)
    if (sent === 0 && emailSent > 0) {
      for (const item of due) {
        if (!item.student_email) continue
        try {
          const enr = $app.findRecordById('enrollments', item.enrollment_id)
          enr.set('last_reminder_sent_at', new Date().toISOString())
          $app.save(enr)
        } catch (_) {}
      }
    }

    const parts = []
    if (emailSent > 0) parts.push(emailSent + ' e-mail(s) enviado(s)')
    if (emailFailed > 0) parts.push(emailFailed + ' e-mail(s) falhado(s)')
    if (sent > 0) parts.push(sent + ' WhatsApp(s) enviado(s)')
    if (!waCfg) parts.push('WhatsApp não configurado (' + waReason + ')')

    const anySent = sent > 0 || emailSent > 0

    // Registra o último disparo (manual) para o painel exibir o histórico
    try {
      const settingsCol = $app.findCollectionByNameOrId('app_settings')
      let runRec = null
      try {
        runRec = $app.findFirstRecordByFilter(
          'app_settings',
          "key = 'financeiro_reminders_last_run'",
        )
      } catch (_) {
        runRec = null
      }
      const payload = JSON.stringify({
        at: new Date().toISOString(),
        source: 'manual',
        email_sent: emailSent,
        email_failed: emailFailed,
        whatsapp_sent: sent,
        skipped: skipped,
        window_days: windowDays,
        whatsapp_configured: Boolean(waCfg),
      })
      if (!runRec) {
        runRec = new Record(settingsCol)
        runRec.set('key', 'financeiro_reminders_last_run')
      }
      runRec.set('value_text', payload)
      $app.save(runRec)
    } catch (errStore) {
      console.warn('[financeiro] falha ao registrar último disparo: ' + errStore)
    }

    return e.json(200, {
      success: anySent,
      sent: sent,
      email_sent: emailSent,
      email_failed: emailFailed,
      skipped: skipped,
      whatsapp_configured: Boolean(waCfg),
      whatsapp_reason: waCfg ? null : waReason,
      message: anySent
        ? parts.join(' · ') + ' (' + skipped + ' sem contato/pulado(s)).'
        : 'Nenhum lembrete enviado. ' + parts.join(' · '),
    })
  },
  $apis.requireAuth(),
)

// ---------- Cron diário 07:00 (e-mail SEMPRE; WhatsApp só com config completa) ----------
cronAdd('financeiro_lembretes_diario', '0 7 * * *', () => {
  try {
    const now = Date.now()
    const limitMs = now + 3 * 24 * 60 * 60 * 1000

    let waCfg = null
    let waReason = null
    try {
      let wUrl = ''
      let wTok = ''
      let cfgRows = []
      try {
        cfgRows = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 15, 0)
      } catch (errCol) {
        cfgRows = []
        console.warn('[financeiro][cron] erro ao ler coleção whatsapp_config: ' + errCol)
      }
      for (const wrec of cfgRows) {
        const k = (wrec.getString('key') || '').trim()
        const v = (wrec.getString('value') || '').trim()
        if (k === 'endpoint' && !wUrl) wUrl = v
        if (k === 'access_token' && !wTok) wTok = v
      }
      if (!wUrl) {
        wUrl = ($os.getenv('WATI_API_ENDPOINT') || $os.getenv('WHATSAPP_ENDPOINT') || '').trim()
      }
      if (!wTok) {
        wTok = ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim()
      }
      if (!wUrl || !wTok) {
        try {
          const fb = $app.findRecordsByFilter(
            'app_settings',
            "key = 'whatsapp_config'",
            '-created',
            1,
            0,
          )
          if (fb.length > 0) {
            const raw = fb[0].getString('value_text') || ''
            const parsed = raw ? JSON.parse(raw) : null
            const fbUrl = ((parsed && parsed.endpoint) || '').toString().trim()
            const fbTok = ((parsed && parsed.access_token) || '').toString().trim()
            if (fbUrl && fbTok) {
              wUrl = fbUrl
              wTok = fbTok
            }
          }
        } catch (_) {}
      }
      if (wUrl && wTok) {
        // Token normalizado (remove prefixo 'Bearer ' se existir) e endpoint com barra final
        wTok = wTok.replace(/^Bearer\s+/i, '').trim()
        if (!/\/$/.test(wUrl)) wUrl += '/'
        waCfg = { endpoint: wUrl, token: wTok }
      } else {
        waReason = 'whatsapp_config ausente ou sem endpoint/access_token (WATI)'
      }
    } catch (errWa) {
      waReason = 'whatsapp_config ilegível: ' + errWa
    }

    let enrollments = []
    try {
      enrollments = $app.findRecordsByFilter(
        'enrollments',
        'payment_status != "cancelada"',
        '-created',
        500,
        0,
      )
    } catch (errRead) {
      console.warn('[financeiro][cron] erro ao ler enrollments: ' + errRead)
      return
    }

    function fmtBrlCron(v) {
      return 'R$ ' + (Number(v) || 0).toFixed(2).replace('.', ',')
    }
    function fmtDateCron(d) {
      const dt = new Date(d)
      return (
        String(dt.getDate()).padStart(2, '0') +
        '/' +
        String(dt.getMonth() + 1).padStart(2, '0') +
        '/' +
        dt.getFullYear()
      )
    }

    let emailSent = 0
    let emailFailed = 0
    let waSent = 0
    let skipped = 0
    let lastError = ''

    for (const enr of enrollments) {
      const installmentDataRaw = enr.getString('installment_data') || ''
      let schedule = []
      try {
        const parsed = installmentDataRaw ? JSON.parse(installmentDataRaw) : []
        if (Array.isArray(parsed)) schedule = parsed
      } catch (_) {
        schedule = []
      }
      if (schedule.length === 0) {
        const count = Number(enr.get('installment_count')) || 0
        const value = Number(enr.get('installment_value')) || 0
        if (count > 0 && value > 0) {
          const base = new Date(enr.get('created') || Date.now()).getTime()
          for (let i = 0; i < count; i++) {
            schedule.push({
              number: i + 1,
              due_date: new Date(base + i * 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
              value: value,
            })
          }
        }
      }
      if (schedule.length === 0) continue

      // Próxima parcela na janela (uma por matrícula por rodada)
      let nextInst = null
      for (const inst of schedule) {
        if (!inst || inst.paid) continue
        const dueRaw = inst.due_date || inst.dueDate || ''
        if (!dueRaw) continue
        const dueMs = new Date(dueRaw).getTime()
        if (isNaN(dueMs)) continue
        if (dueMs < now - 24 * 60 * 60 * 1000) continue
        if (dueMs > limitMs) continue
        nextInst = {
          number: Number(inst.number) || 0,
          value: Number(inst.value) || Number(enr.get('amount')) || 0,
          dueRaw: dueRaw,
        }
        break
      }
      if (!nextInst) continue

      // Evita reenvio em menos de 24h (o disparo manual também marca)
      const lastSent = enr.get('last_reminder_sent_at')
      if (lastSent && Date.now() - new Date(lastSent).getTime() < 24 * 60 * 60 * 1000) continue

      const studentName = enr.getString('student_name') || 'Aluno'
      const studentEmail = (enr.getString('student_email') || '').trim()
      const studentPhone = (enr.getString('student_phone') || '').replace(/\D/g, '')
      if (!studentEmail && !studentPhone) {
        skipped++
        continue
      }

      let courseTitle = 'seu curso'
      try {
        const course = $app.findRecordById('courses', enr.getString('course'))
        courseTitle = course.getString('title')
      } catch (_) {}

      const msg =
        'Olá, ' +
        studentName +
        '! Passando para lembrar que a parcela ' +
        (nextInst.number || 1) +
        ' do curso "' +
        courseTitle +
        '" no valor de ' +
        fmtBrlCron(nextInst.value) +
        ' vence em ' +
        fmtDateCron(nextInst.dueRaw) +
        '. Qualquer dúvida, responda esta mensagem. 💙'

      let anySent = false

      // ---- E-mail transacional — sempre que houver e-mail (nunca bloqueado pelo WhatsApp)
      if (studentEmail) {
        try {
          const message = new MailerMessage()
          message.setFrom({
            address: $os.getenv('MAILER_FROM') || 'nao-responder@mudarcurso.com.br',
          })
          message.setTo([{ address: studentEmail }])
          message.setSubject(
            'Lembrete: parcela ' +
              (nextInst.number || 1) +
              ' vence em ' +
              fmtDateCron(nextInst.dueRaw) +
              ' — ' +
              courseTitle,
          )
          message.setHtml(
            '<p>Olá, <strong>' +
              studentName +
              '</strong>!</p>' +
              '<p>Passando para lembrar que a <strong>parcela ' +
              (nextInst.number || 1) +
              '</strong> do curso <strong>"' +
              courseTitle +
              '"</strong> no valor de <strong>' +
              fmtBrlCron(nextInst.value) +
              '</strong> vence em <strong>' +
              fmtDateCron(nextInst.dueRaw) +
              '</strong>.</p>' +
              '<p>Qualquer dúvida, responda este e-mail. 💙</p>' +
              '<p style="color:#888;font-size:12px">Portal Comunidade MudarCurso</p>',
          )
          $app.newMailClient().send(message)
          emailSent++
          anySent = true
        } catch (mailErr) {
          emailFailed++
          console.warn(
            '[financeiro][cron] falha ao enviar e-mail p/ ' + studentEmail + ': ' + mailErr,
          )
        }
      }

      // ---- WhatsApp (WATI) — só quando a config completa existir
      if (waCfg && studentPhone && studentPhone.length >= 10) {
        const normalizedPhone = studentPhone.startsWith('55') ? studentPhone : '55' + studentPhone
        try {
          const res = $http.send({
            url:
              waCfg.endpoint +
              'api/v1/sendSessionMessage/' +
              normalizedPhone +
              '?messageText=' +
              encodeURIComponent(msg),
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + waCfg.token,
              accept: '*/*',
            },
            timeout: 15,
          })
          if (res.statusCode >= 200 && res.statusCode < 300) {
            waSent++
            anySent = true
          } else {
            lastError = 'WATI HTTP ' + res.statusCode + ': ' + ((res.raw || '') + '').slice(0, 120)
          }
        } catch (errSend) {
          lastError = String(errSend)
        }
      }

      if (anySent) {
        try {
          enr.set('last_reminder_sent_at', new Date().toISOString())
          $app.save(enr)
        } catch (_) {}
      } else {
        skipped++
      }
    }

    // Registra o último disparo do automático para o painel exibir
    try {
      const settingsCol = $app.findCollectionByNameOrId('app_settings')
      let runRec = null
      try {
        runRec = $app.findFirstRecordByFilter(
          'app_settings',
          "key = 'financeiro_reminders_last_run'",
        )
      } catch (_) {
        runRec = null
      }
      const payload = JSON.stringify({
        at: new Date().toISOString(),
        source: 'automatico',
        schedule: 'diário 07:00',
        email_sent: emailSent,
        email_failed: emailFailed,
        whatsapp_sent: waSent,
        skipped: skipped,
        window_days: 3,
        last_error: lastError || null,
        whatsapp_configured: Boolean(waCfg),
      })
      if (!runRec) {
        runRec = new Record(settingsCol)
        runRec.set('key', 'financeiro_reminders_last_run')
      }
      runRec.set('value_text', payload)
      $app.save(runRec)
    } catch (errStore) {
      console.warn('[financeiro][cron] falha ao registrar último disparo: ' + errStore)
    }

    console.log(
      '[financeiro][cron] lembretes diários: ' +
        emailSent +
        ' e-mail(s), ' +
        waSent +
        ' WhatsApp(s), ' +
        skipped +
        ' pulado(s)' +
        (waCfg ? '' : ' (WhatsApp: ' + (waReason || 'não configurado') + ')'),
    )
  } catch (errFatal) {
    console.warn('[financeiro][cron] erro inesperado: ' + errFatal)
  }
})

// ---------- Status do automático (painel) ----------
routerAdd(
  'GET',
  '/backend/v1/financeiro/reminders-status',
  (e) => {
    const ADMIN_ROLES = ['admin', 'admin_master']
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || ADMIN_ROLES.indexOf(role) === -1) {
      return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
    }

    let lastRun = null
    try {
      const recs = $app.findRecordsByFilter(
        'app_settings',
        "key = 'financeiro_reminders_last_run'",
        '-created',
        1,
        0,
      )
      if (recs.length > 0) {
        const raw = recs[0].getString('value_text') || ''
        lastRun = raw ? JSON.parse(raw) : null
      }
    } catch (_) {
      lastRun = null
    }

    let waConfigured = false
    let waReason = null
    try {
      let wUrl = ''
      let wTok = ''
      let cfgRows = []
      try {
        cfgRows = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 15, 0)
      } catch (errCol) {
        cfgRows = []
        console.warn('[financeiro] erro ao ler coleção whatsapp_config: ' + errCol)
      }
      for (const wrec of cfgRows) {
        const k = (wrec.getString('key') || '').trim()
        const v = (wrec.getString('value') || '').trim()
        if (k === 'endpoint' && !wUrl) wUrl = v
        if (k === 'access_token' && !wTok) wTok = v
      }
      if (!wUrl) {
        wUrl = ($os.getenv('WATI_API_ENDPOINT') || $os.getenv('WHATSAPP_ENDPOINT') || '').trim()
      }
      if (!wTok) {
        wTok = ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim()
      }
      if (!wUrl || !wTok) {
        try {
          const fb = $app.findRecordsByFilter(
            'app_settings',
            "key = 'whatsapp_config'",
            '-created',
            1,
            0,
          )
          if (fb.length > 0) {
            const raw = fb[0].getString('value_text') || ''
            const parsed = raw ? JSON.parse(raw) : null
            const fbUrl = ((parsed && parsed.endpoint) || '').toString().trim()
            const fbTok = ((parsed && parsed.access_token) || '').toString().trim()
            if (fbUrl && fbTok) {
              wUrl = fbUrl
              wTok = fbTok
            }
          }
        } catch (_) {}
      }
      if (wUrl && wTok) {
        waConfigured = true
      } else {
        waReason = 'whatsapp_config ausente ou sem endpoint/access_token (WATI)'
      }
    } catch (err) {
      waReason = 'whatsapp_config ilegível: ' + err
    }

    return e.json(200, {
      success: true,
      active: true,
      schedule: 'diário 07:00',
      last_run: lastRun,
      whatsapp_configured: waConfigured,
      whatsapp_reason: waReason,
    })
  },
  $apis.requireAuth(),
)

// ---------- Histórico de pagamentos por aluno (Frente 3) ----------
// Leitura admin com filtro por aluno — sem leitura de coleção inteira:
// busca em users por campo exato (name/email com params literais) e lista
// course_payments do aluno com limit.
routerAdd(
  'GET',
  '/backend/v1/financeiro/student-payment-history',
  (e) => {
    const ADMIN_ROLES = ['admin', 'admin_master']
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || ADMIN_ROLES.indexOf(role) === -1) {
      return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
    }

    const q = e.requestInfo().query || {}
    const term = ((q.q || '') + '').trim()
    if (term.length < 2) {
      return e.json(200, { success: true, students: [], payments: [], total: 0 })
    }

    // Busca o aluno por nome OU e-mail exato (termo literal, sem like em users)
    let student = null
    try {
      const found = $app.findRecordsByFilter(
        'users',
        'name = "' + term.replace(/"/g, '') + '" || email = "' + term.replace(/"/g, '') + '"',
        '-created',
        5,
        0,
      )
      if (found.length > 0) student = found[0]
    } catch (_) {
      student = null
    }

    // Fallback: alunos com esse trecho no nome (filtro literal com limit baixo)
    if (!student) {
      try {
        const byName = $app.findRecordsByFilter(
          'users',
          'name ~ "' + term.replace(/"/g, '') + '"',
          '-created',
          5,
          0,
        )
        if (byName.length > 0) student = byName[0]
      } catch (_) {
        student = null
      }
    }

    if (!student) {
      return e.json(200, {
        success: true,
        students: [],
        payments: [],
        total: 0,
        message: 'Nenhum aluno encontrado para "' + term + '".',
      })
    }

    const payments = []
    let total = 0
    try {
      const rows = $app.findRecordsByFilter(
        'course_payments',
        'user = "' + student.id + '"',
        '-created',
        100,
        0,
      )
      for (const p of rows) {
        let courseTitle = ''
        try {
          const course = $app.findRecordById('courses', p.getString('course'))
          courseTitle = course.getString('title')
        } catch (_) {
          courseTitle = ''
        }
        let discount = 0
        try {
          const meta = JSON.parse(p.getString('metadata') || '{}') || {}
          discount = Number(meta.discount_amount) || 0
        } catch (_) {
          discount = 0
        }
        payments.push({
          id: p.id,
          date: p.get('paid_at') || p.get('created'),
          course_title: courseTitle || 'Curso',
          method: p.getString('method') || '',
          status: p.getString('status') || '',
          amount: Number(p.get('amount')) || 0,
          installments: Number(p.get('installments')) || 0,
          coupon_code: p.getString('coupon_code') || '',
          discount_amount: discount,
          origin: p.getString('origin') || 'normal',
          invoice_url: p.getString('invoice_url') || '',
        })
      }
      total = payments.length
    } catch (errPays) {
      console.warn('[financeiro] erro ao ler pagamentos do aluno: ' + errPays)
    }

    return e.json(200, {
      success: true,
      students: [
        {
          id: student.id,
          name: student.getString('name') || 'Aluno',
          email: student.getString('email') || '',
        },
      ],
      payments: payments,
      total: total,
    })
  },
  $apis.requireAuth(),
)
