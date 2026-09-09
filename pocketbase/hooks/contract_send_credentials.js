routerAdd(
  'POST',
  '/backend/v1/contract/send-credentials',
  (e) => {
    const body = e.requestInfo().body || {}
    const contractId = (body.contract_id || body.id || '').trim()
    const customPhone = (body.phone || '').trim()

    if (!contractId) {
      return e.badRequestError('ID do contrato é obrigatório.')
    }

    let contract = null
    try {
      contract = $app.findCollectionByNameOrId('student_contracts')
      contract = $app.findFirstRecordByData('student_contracts', 'id', contractId)
    } catch (_) {
      try {
        contract = $app.findFirstRecordByData('student_contracts', 'contract_number', contractId)
      } catch (_) {}
    }

    if (!contract) {
      return e.notFoundError('Contrato não encontrado.')
    }

    const studentName = contract.getString('student_name')
    const studentPhone = customPhone || contract.getString('student_phone')
    let studentLogin = contract.getString('student_login')
    let studentPassword = contract.getString('student_password')

    // Gerar credenciais se ainda não existirem
    if (!studentLogin) {
      let baseLogin = studentName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s]/g, '')
        .trim()
      const parts = baseLogin.split(/\s+/).filter(Boolean)
      studentLogin =
        parts.length >= 2 ? `${parts[0]}.${parts[parts.length - 1]}` : parts[0] || 'aluno'
      contract.set('student_login', studentLogin)
    }
    if (!studentPassword) {
      studentPassword = '12345'
      contract.set('student_password', studentPassword)
    }

    // Obter URL do EAD/Portal configurável nas configurações de contrato (padrão oficial do portal)
    let eadUrl = 'https://portal-comunidade-mudar-curso-93990.goskip.app'
    try {
      const sett = $app.findFirstRecordByData(
        'contract_settings',
        'setting_key',
        'default_settings',
      )
      const customEad = (sett.getString('ead_default_url') || '').trim()
      if (customEad && !customEad.includes('ead.conectinove.com.br')) {
        eadUrl = customEad
      }
    } catch (_) {}

    // Garantir que a URL do contrato reflete a configuração do portal
    contract.set('ead_url', eadUrl)

    // Formato exato do Screenshot 1:
    // 🎓 Olá, tudo bem?
    //
    // Aqui estão as informações para suas aulas 👇
    //
    // 👤 L: {login}
    // 🔒 S: {senha}
    // 🌐 Acesse aqui: {ead_url}
    //
    // ℹ️ Esta mensagem contém apenas informações do seu curso. Não é necessário responder.
    //
    // Desejamos uma excelente experiência de aprendizado! 🚀📚
    const messageText =
      `🎓 Olá, tudo bem?\n\n` +
      `Aqui estão as informações para suas aulas 👇\n\n` +
      `👤 L: ${studentLogin}\n` +
      `🔒 S: ${studentPassword}\n` +
      `🌐 Acesse aqui: ${eadUrl}\n\n` +
      `ℹ️ Esta mensagem contém apenas informações do seu curso. Não é necessário responder.\n\n` +
      `Desejamos uma excelente experiência de aprendizado! 🚀📚`

    let sent = false
    let sendError = ''
    let watiFound = false

    if (studentPhone) {
      try {
        let watiUrl = (
          $os.getenv('WATI_API_ENDPOINT') ||
          $os.getenv('WHATSAPP_ENDPOINT') ||
          ''
        ).trim()
        let watiToken = (
          $os.getenv('WATI_ACCESS_TOKEN') ||
          $os.getenv('WHATSAPP_TOKEN') ||
          ''
        ).trim()

        try {
          const watiConfigs = $app.findRecordsByFilter('whatsapp_config', "id != ''", 'key', 15, 0)
          for (const wrec of watiConfigs) {
            const k = wrec.getString('key')
            const v = wrec.getString('value')
            if (k === 'endpoint' && (!watiUrl || watiUrl.length < 5)) watiUrl = v.trim()
            if (k === 'access_token' && (!watiToken || watiToken.length < 10)) watiToken = v.trim()
          }
        } catch (_) {}

        if (watiUrl && watiToken) {
          watiFound = true
          if (!watiUrl.endsWith('/')) watiUrl += '/'
          const cleanPhone = studentPhone.replace(/\D/g, '')
          const normalizedPhone = cleanPhone.startsWith('55') ? cleanPhone : '55' + cleanPhone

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
            sent = true
          } else {
            sendError = `WATI retornou status ${waRes.statusCode}: ${waRes.raw || 'Erro na entrega'}`
          }
        } else {
          sendError = 'Credenciais da WATI não configuradas no sistema.'
        }
      } catch (err) {
        sendError = String(err)
      }
    } else {
      sendError = 'Aluno não possui telefone cadastrado.'
    }

    // Registrar no histórico de auditoria do contrato sem quebrar fluxo
    try {
      let auditLogs = []
      try {
        const cur = contract.get('audit_log')
        if (Array.isArray(cur)) {
          auditLogs = cur
        } else if (typeof cur === 'string' && cur.trim().startsWith('[')) {
          auditLogs = JSON.parse(cur)
        }
      } catch (_) {}

      auditLogs.push({
        action: 'DISPARO_CREDENCIAIS_WHATSAPP',
        performed_by: 'Administrador / Donna Simpática',
        timestamp: new Date().toISOString(),
        recipient: studentPhone,
        success: sent,
        details: sent
          ? 'Credenciais EAD enviadas com sucesso no formato padrão.'
          : `Tentativa de envio de credenciais registrada (WATI janela/status): ${sendError}`,
        login: studentLogin,
        ead_url: eadUrl,
      })

      // Serializar adequadamente para evitar validação rejeitada no campo JSON
      try {
        contract.set('audit_log', JSON.stringify(auditLogs))
      } catch (_) {
        contract.set('audit_log', auditLogs)
      }
      $app.save(contract)
    } catch (saveErr) {
      console.log('Aviso ao salvar auditoria de credenciais:', saveErr)
    }

    return e.json(200, {
      success: sent,
      wati_configured: watiFound,
      phone: studentPhone,
      login: studentLogin,
      password: studentPassword,
      ead_url: eadUrl,
      message_preview: messageText,
      error: sent ? null : sendError,
      logged_in_audit: true,
    })
  },
  $apis.requireAuth(),
)
