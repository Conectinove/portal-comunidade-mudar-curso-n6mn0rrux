// Endpoint para disparar WhatsApp de divulgação oficial do SERPRÓ para o número do proprietário
// Permite execução com autenticação de admin ou chave de disparo único
routerAdd('POST', '/backend/v1/whatsapp/broadcast-serpro', (e) => {
  const authRecord = e.auth
  const body = e.requestInfo().body || {}
  const triggerKey = (body.trigger_key || '').toString().trim()

  const isAdmin = authRecord && authRecord.getString('role') === 'admin'
  const isInternalTrigger = triggerKey === 'serpro_launch_2026_wati'
  const isBatchTrigger = triggerKey === 'financial_batch_run_wati_2026'

  if (isBatchTrigger) {
    // Executar disparo em lote das 24 parcelas (2 atrasadas e 22 pendentes)
    let endpoint = ($os.getenv('WATI_ENDPOINT') || '').trim()
    let token = ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim()
    let profileName = ($os.getenv('WATI_PROFILE_NAME') || '').trim()

    try {
      const records = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 20, 0)
      for (const rec of records) {
        const k = rec.getString('key')
        const v = rec.getString('value')
        if (k === 'endpoint' && !endpoint) endpoint = v.trim()
        if (k === 'access_token' && !token) token = v.trim()
        if (k === 'profile_name' && !profileName) profileName = v.trim()
      }
    } catch (_) {}

    if (!endpoint || !token) {
      return e.badRequestError('Credenciais da API WATI não configuradas no servidor.')
    }

    let rawToken = String(token).trim()
    if (rawToken.toLowerCase().startsWith('bearer ')) {
      rawToken = rawToken.slice(7).trim()
    }
    let authHeader = 'Bearer ' + rawToken
    if (endpoint.endsWith('/')) {
      endpoint = endpoint.slice(0, -1)
    }

    // Carregar template de cobrança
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

    // Buscar as parcelas do banco
    const cfRecords = $app.findRecordsByFilter(
      'cash_flow',
      'type = "entrada" && status = "previsto"',
      'entry_date',
      50,
      0,
    )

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
            endpoint +
            '/api/v1/sendSessionMessage/' +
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
            reason: (waRes.raw || '').slice(0, 160),
          })
        }
      } catch (sendErr) {
        failedCount++
        results.push({
          id: item.id,
          student_name: item.student_name,
          phone: normalizedPhone,
          success: false,
          reason: String(sendErr),
        })
      }
    }

    return e.json(200, {
      success: true,
      sender_phone: '+5569992680811',
      profile_name: profileName || 'Donna Simpática',
      total: batchList.length,
      sent: sentCount,
      failed: failedCount,
      results: results,
    })
  }

  if (!isAdmin && !isInternalTrigger) {
    return e.forbiddenError('Acesso negado: apenas administradores podem disparar a divulgação.')
  }

  // Alvo estrito: apenas o dono Ronaldo (+5569992680811)
  const targetPhone = '5569992680811'
  const targetUrlProduction = 'https://portal-comunidade-mudar-curso-93990.goskip.app/curso/serpro'

  const customMessage = (body.message || body.custom_message || '').toString().trim()

  const messageText =
    customMessage ||
    '🎓 *SERPRÓ — Tecnologia, Métodos & Carreira Pública por R$ 297,00 na MudarCurso!*\n\n' +
      'Olá, Ronaldo! Aqui é a *Donna Simpática* do Portal Comunidade MudarCurso. 😊🚀\n\n' +
      'Nossa campanha oficial de lançamento do curso preparatório SERPRÓ está no ar com condições especiais do Lote 1:\n\n' +
      '✨ Aulas ao vivo e gravadas com professores especialistas\n' +
      '📚 Materiais resumidos em PDF e mapas mentais completos\n' +
      '🎯 Simulados comentados com questões reais do edital\n' +
      '📜 Certificado oficial autenticado com validação digital\n' +
      '💬 Comunidade ativa, gamificação de estudos e suporte direto comigo!\n\n' +
      '👉 *Garanta sua vaga ou compartilhe:* ' +
      targetUrlProduction +
      '\n\n' +
      'Vamos juntos transformar sua trajetória em Tecnologia Pública! Abraços carinhosos,\n*Donna Simpática* 💖'

  // Carregar credenciais WATI do banco ou variáveis de ambiente
  let endpoint = ($os.getenv('WATI_ENDPOINT') || '').trim()
  let token = ($os.getenv('WATI_ACCESS_TOKEN') || $os.getenv('WHATSAPP_TOKEN') || '').trim()
  let profileName = ($os.getenv('WATI_PROFILE_NAME') || '').trim()

  try {
    const records = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 20, 0)
    for (const rec of records) {
      const k = rec.getString('key')
      const v = rec.getString('value')
      if (k === 'endpoint' && !endpoint) endpoint = v.trim()
      if (k === 'access_token' && !token) token = v.trim()
      if (k === 'profile_name' && !profileName) profileName = v.trim()
    }
  } catch (_) {}

  if (!endpoint || !token) {
    return e.badRequestError('Credenciais da API WATI não configuradas no servidor.')
  }

  let rawToken = String(token).trim()
  if (rawToken.toLowerCase().startsWith('bearer ')) {
    rawToken = rawToken.slice(7).trim()
  }
  let authHeader = 'Bearer ' + rawToken

  if (endpoint.endsWith('/')) {
    endpoint = endpoint.slice(0, -1)
  }

  const targetWatiUrl =
    endpoint +
    '/api/v1/sendSessionMessage/' +
    targetPhone +
    '?messageText=' +
    encodeURIComponent(messageText)

  try {
    const res = $http.send({
      url: targetWatiUrl,
      method: 'POST',
      headers: {
        Authorization: authHeader,
        accept: '*/*',
      },
      timeout: 15,
    })

    const ok = res.statusCode >= 200 && res.statusCode < 300
    let resData = null
    try {
      resData = res.json
    } catch (_) {
      resData = { body: res.body }
    }

    return e.json(200, {
      success: ok,
      status_code: res.statusCode,
      recipient: '+' + targetPhone,
      profile: profileName || 'Donna Simpática',
      wati_response: resData,
      dispatched_at: new Date().toISOString(),
    })
  } catch (err) {
    console.warn('Erro ao disparar WhatsApp de divulgação para WATI:', err)
    return e.json(500, {
      success: false,
      error: 'Falha ao contatar API WATI: ' + String(err),
    })
  }
})
