routerAdd('POST', '/backend/v1/contract/sign/{token}', (e) => {
  const token = (e.request.pathValue('token') || e.requestInfo()?.pathParams?.token || '').trim()
  const body = e.requestInfo()?.body || {}
  const signerName = (body.signer_name || '').trim()
  const signerCpf = (body.signer_cpf || '').toString().replace(/\D/g, '').trim()
  const agreedTerms = Boolean(body.agreed_terms)

  if (!token) {
    return e.badRequestError('Token de assinatura não informado.')
  }
  if (!agreedTerms) {
    return e.badRequestError('É obrigatório aceitar expressamente os termos do contrato.')
  }
  if (!signerName || signerName.length < 3) {
    return e.badRequestError('Nome completo do signatário é obrigatório.')
  }

  const safeToken = token.replace(/["\\]/g, '')
  let contract = null
  try {
    const list = $app.findRecordsByFilter(
      'student_contracts',
      'sign_token = "' +
        safeToken +
        '" || id = "' +
        safeToken +
        '" || contract_number = "' +
        safeToken +
        '"',
      '-created',
      1,
      0,
    )
    if (list.length > 0) {
      contract = list[0]
    }
  } catch (err) {
    console.log('Erro ao buscar contrato por sign_token:', err)
  }

  if (!contract) {
    try {
      contract = $app.findRecordById('student_contracts', safeToken)
    } catch (_) {}
  }

  if (!contract) {
    return e.notFoundError('Contrato não localizado para este link.')
  }

  // Verificar expiração
  const expiresAtStr = contract.getString('sign_token_expires_at')
  if (expiresAtStr) {
    const expTime = new Date(expiresAtStr).getTime()
    if (!isNaN(expTime) && expTime < Date.now()) {
      return e.badRequestError(
        'Este link de assinatura expirou. Solicite um novo link à administração.',
      )
    }
  }

  // Validação opcional de CPF (se informado pelo signatário)
  const contractCpfClean = (contract.getString('student_cpf') || '').replace(/\D/g, '')
  if (signerCpf && contractCpfClean && signerCpf !== contractCpfClean) {
    return e.badRequestError('O CPF digitado não confere com o cadastrado no contrato.')
  }

  // Coletar rastro eletrônico: IP, User-Agent, Data/Hora
  const realIp = (
    e.request.header.get('x-forwarded-for') ||
    e.request.header.get('x-real-ip') ||
    e.realIP() ||
    '127.0.0.1'
  )
    .split(',')[0]
    .trim()
  const userAgent = (e.request.header.get('user-agent') || 'Desconhecido').slice(0, 500)
  const nowIso = new Date().toISOString()

  // Gerar hash de integridade do conteúdo do contrato renderizado
  const contractTextContent = contract.getString('contract_html') || ''
  const contractNumber = contract.getString('contract_number')
  const toHashString = `${contractNumber}|${contract.getString('student_cpf')}|${signerName}|${nowIso}|${contractTextContent}`
  const contentHash = $security.sha256(toHashString)

  // Atualizar contrato
  contract.set('terms_accepted', true)
  contract.set('accepted_at', nowIso)
  contract.set('signed_at', nowIso)
  contract.set('signed_signer_name', signerName)
  contract.set('signed_signer_cpf', signerCpf || contractCpfClean)
  contract.set('signed_ip', realIp)
  contract.set('signed_user_agent', userAgent)
  contract.set('signed_content_hash', contentHash)
  contract.set('status', 'assinado')

  // Garantir credenciais se ainda não existirem
  let studentLogin = contract.getString('student_login')
  let studentPassword = contract.getString('student_password')
  if (!studentLogin) {
    let baseLogin = signerName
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

  // Obter URL do Portal configurada
  let eadUrl = 'https://portal-comunidade-mudar-curso-93990.goskip.app'
  try {
    const sett = $app.findFirstRecordByData('contract_settings', 'setting_key', 'default_settings')
    const customEad = (sett.getString('ead_default_url') || '').trim()
    if (customEad && !customEad.includes('ead.conectinove.com.br')) eadUrl = customEad
  } catch (_) {}
  contract.set('ead_url', eadUrl)

  // Envio automático das credenciais via WhatsApp após assinatura eletrônica (Screenshot 1)
  const studentPhone = contract.getString('student_phone')
  let waSent = false
  let waErr = ''
  if (studentPhone) {
    try {
      let watiUrl = (
        $os.getenv('WATI_API_ENDPOINT') ||
        $os.getenv('WHATSAPP_ENDPOINT') ||
        ''
      ).trim()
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

      if (watiUrl && watiToken) {
        if (!watiUrl.endsWith('/')) watiUrl += '/'
        const cleanPhone = studentPhone.replace(/\D/g, '')
        const normalizedPhone = cleanPhone.startsWith('55') ? cleanPhone : '55' + cleanPhone

        const credentialsMsg =
          `🎓 Olá, tudo bem?\n\n` +
          `Aqui estão as informações para suas aulas 👇\n\n` +
          `👤 L: ${studentLogin}\n` +
          `🔒 S: ${studentPassword}\n` +
          `🌐 Acesse aqui: ${eadUrl}\n\n` +
          `ℹ️ Esta mensagem contém apenas informações do seu curso. Não é necessário responder.\n\n` +
          `Desejamos uma excelente experiência de aprendizado! 🚀📚`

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
            encodeURIComponent(credentialsMsg),
          method: 'POST',
          headers: {
            Authorization: authHdr,
            accept: '*/*',
          },
          timeout: 15,
        })

        if (waRes.statusCode >= 200 && waRes.statusCode < 300) {
          waSent = true
          contract.set('sent_whatsapp', true)
        } else {
          waErr = `WATI status ${waRes.statusCode}: ${waRes.raw || 'Erro janela 24h'}`
        }
      }
    } catch (sendErr) {
      waErr = String(sendErr)
    }
  }

  // Registrar na trilha de auditoria protegendo a persistência
  try {
    let auditLogs = []
    try {
      const curLogs = contract.get('audit_log')
      if (Array.isArray(curLogs)) {
        auditLogs = curLogs
      } else if (typeof curLogs === 'string' && curLogs.trim().startsWith('[')) {
        auditLogs = JSON.parse(curLogs)
      }
    } catch (_) {}

    auditLogs.push({
      action: 'ASSINATURA_ELETRONICA_CONCLUIDA',
      performed_by: signerName,
      ip: realIp,
      user_agent: userAgent,
      timestamp: nowIso,
      hash: contentHash,
      details: 'Contrato assinado eletronicamente via link seguro público.',
    })

    auditLogs.push({
      action: 'DISPARO_CREDENCIAIS_WHATSAPP_AUTO',
      performed_by: 'Sistema / Donna Simpática',
      timestamp: nowIso,
      recipient: studentPhone,
      success: waSent,
      details: waSent
        ? 'Credenciais enviadas automaticamente após assinatura eletrônica.'
        : `Disparo automático de credenciais registrado (janela/status WATI): ${waErr || 'Sem telefone ou resposta fora da janela'}`,
    })

    try {
      contract.set('audit_log', JSON.stringify(auditLogs))
    } catch (_) {
      contract.set('audit_log', auditLogs)
    }
    $app.save(contract)
  } catch (auditErr) {
    console.log('Aviso ao registrar auditoria de assinatura:', auditErr)
    try {
      // Salva o contrato mesmo se a auditoria falhar
      contract.set('audit_log', null)
      $app.save(contract)
    } catch (_) {}
  }

  return e.json(200, {
    success: true,
    message: 'Contrato assinado eletronicamente com sucesso!',
    contract_number: contractNumber,
    signature_code: contract.getString('signature_code'),
    signed_at: nowIso,
    signer_name: signerName,
    content_hash: contentHash,
  })
})
