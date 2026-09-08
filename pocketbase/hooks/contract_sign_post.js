routerAdd('POST', '/backend/v1/contract/sign/:token', (e) => {
  const token = (e.request.pathValue('token') || '').trim()
  const body = e.requestInfo().body || {}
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

  let contract = null
  try {
    const list = $app.findRecordsByFilter(
      'student_contracts',
      'sign_token = "' + token + '"',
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

  // Registrar na trilha de auditoria
  let auditLogs = []
  try {
    const curLogs = contract.get('audit_log')
    if (Array.isArray(curLogs)) {
      auditLogs = curLogs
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
  contract.set('audit_log', auditLogs)

  $app.save(contract)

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
