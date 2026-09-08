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
      if (!cleanPhone || cleanPhone.length < 10)
        return { success: false, reason: 'Telefone inválido' }

      const normalizedPhone = cleanPhone.startsWith('55') ? cleanPhone : '55' + cleanPhone

      let messageText = reminderTemplate
        .replace(/{{nome}}/g, name)
        .replace(/{{curso}}/g, course)
        .replace(/{{vencimento}}/g, due || 'nos próximos dias')
        .replace(/{{valor}}/g, amount.toFixed(2).replace('.', ','))
        .replace(/{{link}}/g, link)

      const waRes = $http.send({
        url:
          watiUrl +
          'api/v1/sendSessionMessage/' +
          normalizedPhone +
          '?messageText=' +
          encodeURIComponent(messageText),
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + watiToken,
        },
        timeout: 15,
      })

      if (waRes.statusCode >= 200 && waRes.statusCode < 300) {
        return { success: true }
      }
      return { success: false, reason: 'WATI ' + waRes.statusCode + ': ' + waRes.raw }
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
        results.push({ item_id: item.id, ...res })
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

    // Envio individual
    if (!rawPhone) {
      return e.badRequestError('Telefone do aluno é obrigatório para envio individual.')
    }

    const singleRes = sendSingle(rawPhone, studentName, courseTitle, dueDate, amountVal, invoiceUrl)
    return e.json(200, {
      ...singleRes,
      student_name: studentName,
      phone: rawPhone,
      installment_id: installmentId,
    })
  },
  $apis.requireAuth(),
)
