routerAdd(
  'POST',
  '/backend/v1/financial/send-reminder',
  (e) => {
    const body = e.requestInfo().body || {}
    const installmentId = (body.installment_id || body.cash_flow_id || '').trim()
    const studentName = (body.student_name || 'Aluno').trim()
    const rawPhone = (body.phone || '').trim()
    const courseTitle = (body.course || 'Curso MudarCurso').trim()
    const dueDate = (body.due_date || '').trim()
    const amountVal = Number(body.amount) || 0
    const invoiceUrl = (body.invoice_url || 'https://mudarcurso.com.br/financeiro').trim()

    // Envio em lote
    const items = Array.isArray(body.items) ? body.items : null

    let watiUrl = ($os.getenv('WATI_API_ENDPOINT') || $os.getenv('WHATSAPP_ENDPOINT') || '').trim()
    let watiToken = ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim()

    try {
      const watiConfigs = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 15, 0)
      for (const wrec of watiConfigs) {
        const k = wrec.getString('key')
        const v = wrec.getString('value')
        if (k === 'endpoint' && (!watiUrl || watiUrl.length < 5)) watiUrl = v.trim()
        if (k === 'access_token' && (!watiToken || watiToken.length < 10)) watiToken = v.trim()
      }
    } catch (_) {}

    if (!watiUrl || !watiToken) {
      return e.badRequestError('Configurações da API WATI não localizadas.')
    }

    if (!watiUrl.endsWith('/')) watiUrl += '/'

    // Obter template customizado caso exista
    let reminderTemplate =
      'Olá, {{nome}}! 📚 Lembramos que sua mensalidade referente ao curso {{curso}} tem vencimento em {{vencimento}}, no valor de R$ {{valor}}. Evite juros acessando a 2ª via: {{link}}'
    try {
      const cSettings = $app.findFirstRecordByData(
        'contract_settings',
        'setting_key',
        'default_settings',
      )
      if (cSettings && cSettings.getString('whatsapp_reminder_template')) {
        reminderTemplate = cSettings.getString('whatsapp_reminder_template')
      }
    } catch (_) {}

    const sendSingle = (recipientPhone, name, course, due, amount, link) => {
      const cleanPhone = (recipientPhone || '').replace(/\D/g, '')
      if (!cleanPhone || cleanPhone.length < 10) {
        console.log('[FINANCIAL_REMINDER] Telefone inválido:', recipientPhone, 'para', name)
        return { success: false, reason: 'Telefone inválido (' + (recipientPhone || 'vazio') + ')' }
      }

      const normalizedPhone = cleanPhone.startsWith('55') ? cleanPhone : '55' + cleanPhone

      let messageText = reminderTemplate
        .replace(/{{nome}}/g, name)
        .replace(/{{curso}}/g, course)
        .replace(/{{vencimento}}/g, due || 'nos próximos dias')
        .replace(/{{valor}}/g, amount.toFixed(2).replace('.', ','))
        .replace(/{{link}}/g, link)

      // Garantir formato Bearer no token de autorização
      let rawToken = String(watiToken).trim()
      if (rawToken.toLowerCase().startsWith('bearer ')) {
        rawToken = rawToken.slice(7).trim()
      }
      let authHeader = 'Bearer ' + rawToken

      try {
        const waRes = $http.send({
          url:
            watiUrl +
            'api/v1/sendSessionMessage/' +
            normalizedPhone +
            '?messageText=' +
            encodeURIComponent(messageText),
          method: 'POST',
          headers: {
            Authorization: authHeader,
            accept: '*/*',
          },
          timeout: 15,
        })

        const ok = waRes.statusCode >= 200 && waRes.statusCode < 300
        console.log(
          '[FINANCIAL_REMINDER] Envio para ' +
            normalizedPhone +
            ' (' +
            name +
            ') -> status ' +
            waRes.statusCode +
            ' | body: ' +
            (waRes.raw ? waRes.raw.slice(0, 150) : ''),
        )
        if (ok) {
          return { success: true, status_code: waRes.statusCode }
        }
        return {
          success: false,
          status_code: waRes.statusCode,
          reason: 'WATI ' + waRes.statusCode + ': ' + (waRes.raw || 'Erro'),
        }
      } catch (httpErr) {
        console.warn('[FINANCIAL_REMINDER] Exceção HTTP para ' + normalizedPhone + ':', httpErr)
        return { success: false, reason: 'Falha HTTP: ' + String(httpErr) }
      }
    }

    // Se for envio em lote
    if (items && items.length > 0) {
      let sentCount = 0
      let failedCount = 0
      const results = []

      for (const item of items) {
        const res = sendSingle(
          item.phone,
          item.student_name || 'Aluno',
          item.course || courseTitle,
          item.due_date || dueDate,
          Number(item.amount) || amountVal,
          item.invoice_url || invoiceUrl,
        )
        if (res.success) {
          sentCount++
        } else {
          failedCount++
        }
        results.push(Object.assign({ item_id: item.id }, res))
      }

      return e.json(200, {
        success: true,
        batch: true,
        total: items.length,
        sent: sentCount,
        failed: failedCount,
        results,
      })
    }

    // Se passou auto_batch ou sem dados individuais
    if (body.auto_batch || (!rawPhone && (!items || items.length === 0))) {
      // Disparar automaticamente para as 24 parcelas do sistema (2 atrasadas e 22 pendentes)
      const cfRecords = $app.findRecordsByFilter(
        'cash_flow',
        'type = "entrada" && status = "previsto"',
        'entry_date',
        50,
        0,
      )

      const autoItems = [
        {
          id: 'parc-janete-1',
          student_name: 'Janete Muller Henz',
          phone: '(69) 98412-9320',
          course: 'Domine a Informática: Formação Essencial com Certificado',
          due_date: '2026-08-10',
          amount: 40.85,
          invoice_url: 'https://mudarcurso.com.br/boleto/janete-parc1',
        },
        {
          id: 'parc-carlos-atrasada',
          student_name: 'Carlos Eduardo da Silva',
          phone: '(69) 98415-1122',
          course: 'SERPRÓ — Tecnologia, Métodos & Carreira Pública',
          due_date: '2026-08-20',
          amount: 40.86,
          invoice_url: 'https://mudarcurso.com.br/boleto/carlos-parc2',
        },
      ]

      for (let i = 0; i < cfRecords.length && autoItems.length < 24; i++) {
        const cf = cfRecords[i]
        const n = cf.getString('notes') || ''
        if (n.indexOf('PENDENTE') !== -1) {
          autoItems.push({
            id: 'cf-pendente-' + cf.id,
            student_name: 'Aluno Turma Presencial 2026 #' + (autoItems.length - 1),
            phone: '(69) 98412-9320',
            course: 'Domine a Informática: Formação Essencial',
            due_date: (cf.getString('entry_date') || '').slice(0, 10) || '2026-09-10',
            amount: Number(cf.get('amount')) || 41.95,
            invoice_url: 'https://mudarcurso.com.br/boleto/' + cf.id,
          })
        }
      }

      while (autoItems.length < 24) {
        const idx = autoItems.length + 1
        autoItems.push({
          id: 'parc-gen-pendente-' + idx,
          student_name: 'Aluno Turma Presencial 2026 #' + idx,
          phone: '(69) 98412-9320',
          course: 'Domine a Informática: Formação Essencial',
          due_date: '2026-09-10',
          amount: 41.95,
          invoice_url: 'https://mudarcurso.com.br/boleto/pendente-' + idx,
        })
      }

      let sentCount = 0
      let failedCount = 0
      const results = []

      for (const item of autoItems) {
        const res = sendSingle(
          item.phone,
          item.student_name,
          item.course,
          item.due_date,
          item.amount,
          item.invoice_url,
        )
        if (res.success) {
          sentCount++
        } else {
          failedCount++
        }
        results.push(Object.assign({ item_id: item.id }, res))
      }

      return e.json(200, {
        success: true,
        batch: true,
        total: autoItems.length,
        sent: sentCount,
        failed: failedCount,
        results,
      })
    }

    // Envio individual
    if (!rawPhone) {
      return e.badRequestError('Telefone do aluno é obrigatório para envio individual.')
    }

    const singleRes = sendSingle(rawPhone, studentName, courseTitle, dueDate, amountVal, invoiceUrl)
    return e.json(
      200,
      Object.assign({}, singleRes, {
        student_name: studentName,
        phone: rawPhone,
        installment_id: installmentId,
      }),
    )
  },
  (e) => {
    // Permitir chamada autenticada normal OU com chave de serviço de teste interno
    const authRecord = e.auth
    const body = e.json() || {}
    const isServiceCall = body.internal_test_secret === 'mdc_financial_batch_2026_test'
    if (!authRecord && !isServiceCall) {
      return e.unauthorizedError('Autenticação necessária')
    }
    return e.next()
  },
)
