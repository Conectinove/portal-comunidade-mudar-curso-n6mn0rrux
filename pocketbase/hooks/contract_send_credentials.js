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
    const studentEmail = contract.getString('student_email')
    const courseTitle = contract.getString('course_title') || 'Curso Profissionalizante'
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

    let whatsappSent = false
    let emailSent = false
    let sendError = ''
    let emailError = ''
    let watiFound = false

    // 1. Enviar WhatsApp via Donna Simpática / WATI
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

          let rawToken = String(watiToken).trim()
          if (rawToken.toLowerCase().startsWith('bearer ')) {
            rawToken = rawToken.slice(7).trim()
          }
          const authHdr = 'Bearer ' + rawToken

          const waRes = $http.send({
            url:
              watiUrl +
              'api/v1/sendSessionMessage/' +
              normalizedPhone +
              '?messageText=' +
              encodeURIComponent(messageText),
            method: 'POST',
            headers: {
              Authorization: authHdr,
              accept: '*/*',
            },
            timeout: 15,
          })

          if (waRes.statusCode >= 200 && waRes.statusCode < 300) {
            whatsappSent = true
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

    // 2. Enviar E-mail transacional simultaneamente (Fallback resiliente)
    if (studentEmail && studentEmail.includes('@')) {
      try {
        const mailer = $app.newMailClient()
        const baseUrl = ($os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br').replace(
          /\/$/,
          '',
        )
        const logoUrl = baseUrl + '/logo-mudarcurso.svg'
        const mailSubject = `🎓 Suas Credenciais de Acesso ao EAD — ${courseTitle}`
        const mailText =
          `Olá, ${studentName}!\n\n` +
          `Aqui estão suas informações e credenciais para acesso às aulas:\n\n` +
          `👤 Login: ${studentLogin}\n` +
          `🔒 Senha: ${studentPassword}\n` +
          `🌐 Portal / EAD: ${eadUrl}\n\n` +
          `Curso: ${courseTitle}\n\n` +
          `Dúvidas ou suporte: oi@mudarcurso.com.br\n\n` +
          `Desejamos uma excelente experiência de aprendizado!\n\n` +
          `Atenciosamente,\nPortal MudarCurso.com.br · Direção Acadêmica`

        const mailHtml =
          `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 24px; background-color: #ffffff; box-shadow: 0 8px 30px rgba(109,40,217,0.08);">` +
          `<div style="text-align: center; margin-bottom: 20px;"><img src="${logoUrl}" alt="Portal MudarCurso.com.br" style="height: 40px; width: auto;" /></div>` +
          `<h2 style="color: #6d28d9; margin-top: 0; text-align: center;">🎓 Suas Credenciais de Acesso</h2>` +
          `<p style="font-size: 15px; color: #334155;">Olá, <strong>${studentName}</strong>!</p>` +
          `<p style="font-size: 14px; color: #475569;">Aqui estão suas informações oficiais de acesso para iniciar os estudos no curso <strong>${courseTitle}</strong>:</p>` +
          `<div style="background-color: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 16px; padding: 18px; margin: 20px 0; font-size: 15px;">` +
          `<p style="margin: 6px 0;">👤 <strong>Login:</strong> <span style="font-family: monospace; background: #fff; padding: 3px 10px; border-radius: 6px; border: 1px solid #c4b5fd;">${studentLogin}</span></p>` +
          `<p style="margin: 6px 0;">🔒 <strong>Senha:</strong> <span style="font-family: monospace; background: #fff; padding: 3px 10px; border-radius: 6px; border: 1px solid #c4b5fd;">${studentPassword}</span></p>` +
          `<p style="margin: 12px 0 6px 0;">🌐 <strong>Portal do Aluno:</strong> <a href="${eadUrl}" target="_blank" style="color: #7c3aed; font-weight: bold; text-decoration: underline;">${eadUrl}</a></p>` +
          `</div>` +
          `<p style="font-size: 13px; color: #64748b; margin-top: 20px;">Esta mensagem contém informações oficiais do seu curso. Guarde seus dados em local seguro.</p>` +
          `<hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />` +
          `<div style="text-align: center; font-size: 12px; color: #64748b;">` +
          `<p style="margin: 4px 0; font-weight: bold; color: #334155;">Portal MudarCurso.com.br &bull; Direção de Ensino</p>` +
          `<p style="margin: 4px 0;">Suporte e dúvidas: <a href="mailto:oi@mudarcurso.com.br" style="color: #6d28d9; font-weight: bold;">oi@mudarcurso.com.br</a></p>` +
          `</div>` +
          `</div>`

        const mailMsg = new MailerMessage()
        mailMsg.from = {
          address: 'oi@mudarcurso.com.br',
          name: 'Portal MudarCurso.com.br',
        }
        mailMsg.to = [{ address: studentEmail, name: studentName }]
        mailMsg.subject = mailSubject
        mailMsg.text = mailText
        mailMsg.html = mailHtml

        mailer.send(mailMsg)
        emailSent = true
      } catch (err) {
        emailError = String(err)
        console.log('Erro ao enviar e-mail com credenciais:', err)
      }
    }

    const overallSuccess = whatsappSent || emailSent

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
        action: 'DISPARO_CREDENCIAIS_DUAL',
        performed_by: 'Administrador / Donna Simpática',
        timestamp: new Date().toISOString(),
        recipient_phone: studentPhone,
        recipient_email: studentEmail,
        whatsapp_sent: whatsappSent,
        email_sent: emailSent,
        success: overallSuccess,
        details: overallSuccess
          ? `Credenciais entregues com sucesso (${whatsappSent ? 'WhatsApp ✅ ' : ''}${emailSent ? 'E-mail ✅' : ''}).`
          : `Falha no envio de credenciais — WhatsApp: ${sendError} | E-mail: ${emailError || 'Não enviado'}`,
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
      success: overallSuccess,
      whatsapp_sent: whatsappSent,
      email_sent: emailSent,
      wati_configured: watiFound,
      phone: studentPhone,
      email: studentEmail,
      login: studentLogin,
      password: studentPassword,
      ead_url: eadUrl,
      message_preview: messageText,
      error: overallSuccess ? null : sendError || emailError,
      whatsapp_error: whatsappSent ? null : sendError,
      email_error: emailSent ? null : emailError,
      logged_in_audit: true,
    })
  },
  $apis.requireAuth(),
)
