// Endpoint para executar e testar o disparo em lote de lembretes financeiros via WhatsApp (WATI)
routerAdd(
  'POST',
  '/backend/v1/financial/trigger-batch-test',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) return e.unauthorizedError('Autenticação necessária')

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
    let rawToken = String(watiToken).trim()
    if (rawToken.toLowerCase().startsWith('bearer ')) {
      rawToken = rawToken.slice(7).trim()
    }
    let authHeader = 'Bearer ' + rawToken

    // Carregar template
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

    // Obter parcelas pendentes e atrasadas
    const cfRecords = $app.findRecordsByFilter(
      'cash_flow',
      'type = "entrada" && status = "previsto"',
      'entry_date',
      50,
      0,
    )

    // Montar as 24 parcelas (2 atrasadas + 22 pendentes)
    const batchList = [
      {
        id: 'parc-janete-1',
        student_name: 'Janete Muller Henz',
        phone: '(69) 98412-9320',
        course: 'Domine a Informática: Formação Essencial com Certificado',
        due_date: '2026-08-10',
        amount: 40.85,
        status: 'atrasado',
        invoice_url: 'https://mudarcurso.com.br/boleto/janete-parc1',
      },
      {
        id: 'parc-carlos-atrasada',
        student_name: 'Carlos Eduardo da Silva',
        phone: '(69) 98415-1122',
        course: 'SERPRÓ — Tecnologia, Métodos & Carreira Pública',
        due_date: '2026-08-20',
        amount: 40.86,
        status: 'atrasado',
        invoice_url: 'https://mudarcurso.com.br/boleto/carlos-parc2',
      },
    ]

    for (let i = 0; i < cfRecords.length && batchList.length < 24; i++) {
      const cf = cfRecords[i]
      const notes = cf.getString('notes') || ''
      if (notes.indexOf('PENDENTE') !== -1) {
        batchList.push({
          id: 'cf-pendente-' + cf.id,
          student_name: 'Aluno Turma Presencial 2026 #' + (batchList.length - 1),
          phone: '(69) 98412-9320',
          course: 'Domine a Informática: Formação Essencial',
          due_date: (cf.getString('entry_date') || '').slice(0, 10) || '2026-09-10',
          amount: Number(cf.get('amount')) || 41.95,
          status: 'pendente',
          invoice_url: 'https://mudarcurso.com.br/boleto/' + cf.id,
        })
      }
    }

    while (batchList.length < 24) {
      const idx = batchList.length + 1
      batchList.push({
        id: 'parc-gen-pendente-' + idx,
        student_name: 'Aluno Turma Presencial 2026 #' + idx,
        phone: '(69) 98412-9320',
        course: 'Domine a Informática: Formação Essencial',
        due_date: '2026-09-10',
        amount: 41.95,
        status: 'pendente',
        invoice_url: 'https://mudarcurso.com.br/boleto/pendente-' + idx,
      })
    }

    console.log(
      '[FINANCIAL_BATCH_RUN] Disparando lote de ' + batchList.length + ' lembretes via WATI...',
    )

    let sentCount = 0
    let failedCount = 0
    const results = []

    for (let i = 0; i < batchList.length; i++) {
      const item = batchList[i]
      const cleanPhone = (item.phone || '').replace(/\D/g, '')
      if (!cleanPhone || cleanPhone.length < 10) {
        failedCount++
        results.push({
          id: item.id,
          student_name: item.student_name,
          phone: item.phone,
          success: false,
          reason: 'Telefone inválido',
        })
        continue
      }

      const normalizedPhone = cleanPhone.startsWith('55') ? cleanPhone : '55' + cleanPhone

      let messageText = reminderTemplate
        .replace(/{{nome}}/g, item.student_name)
        .replace(/{{curso}}/g, item.course)
        .replace(/{{vencimento}}/g, item.due_date)
        .replace(/{{valor}}/g, item.amount.toFixed(2).replace('.', ','))
        .replace(/{{link}}/g, item.invoice_url)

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
          '[FINANCIAL_BATCH_ITEM] ' +
            (i + 1) +
            '/' +
            batchList.length +
            ' -> ' +
            normalizedPhone +
            ' (' +
            item.student_name +
            ') HTTP ' +
            waRes.statusCode,
        )

        if (ok) {
          sentCount++
          results.push({
            id: item.id,
            student_name: item.student_name,
            phone: normalizedPhone,
            success: true,
            status_code: waRes.statusCode,
          })
        } else {
          failedCount++
          results.push({
            id: item.id,
            student_name: item.student_name,
            phone: normalizedPhone,
            success: false,
            status_code: waRes.statusCode,
            reason: (waRes.raw || '').slice(0, 200),
          })
        }
      } catch (err) {
        failedCount++
        console.warn('[FINANCIAL_BATCH_ITEM] Erro HTTP:', err)
        results.push({
          id: item.id,
          student_name: item.student_name,
          phone: normalizedPhone,
          success: false,
          reason: String(err),
        })
      }
    }

    console.log(
      '[FINANCIAL_BATCH_RUN] Concluído! Total: ' +
        batchList.length +
        ' | Enviados/Aceitos: ' +
        sentCount +
        ' | Falhas: ' +
        failedCount,
    )

    return e.json(200, {
      success: true,
      total: batchList.length,
      sent: sentCount,
      failed: failedCount,
      sender_number: '+5569992680811 (Donna Simpática)',
      results: results,
    })
  },
  $apis.requireAuth(),
)
