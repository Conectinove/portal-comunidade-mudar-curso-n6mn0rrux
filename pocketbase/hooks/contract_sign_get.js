routerAdd('GET', '/backend/v1/contract/sign/:token', (e) => {
  const token = (e.request.pathValue('token') || '').trim()
  if (!token) {
    return e.badRequestError('Token de assinatura não informado.')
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
    return e.notFoundError('Contrato não localizado ou link inválido.')
  }

  // Verificar se o token expirou
  const expiresAtStr = contract.getString('sign_token_expires_at')
  let isExpired = false
  if (expiresAtStr) {
    const expTime = new Date(expiresAtStr).getTime()
    if (!isNaN(expTime) && expTime < Date.now()) {
      isExpired = true
    }
  }

  const fullCpf = contract.getString('student_cpf') || ''
  const maskedCpf =
    fullCpf.length >= 11 ? fullCpf.slice(0, 3) + '.***.***-' + fullCpf.slice(-2) : fullCpf

  return e.json(200, {
    valid: true,
    is_expired: isExpired,
    contract_id: contract.id,
    contract_number: contract.getString('contract_number'),
    signature_code: contract.getString('signature_code'),
    student_name: contract.getString('student_name'),
    student_cpf_masked: maskedCpf,
    student_email: contract.getString('student_email'),
    student_phone: contract.getString('student_phone'),
    course_title: contract.getString('course_title'),
    class_name: contract.getString('class_name'),
    selected_day: contract.getString('selected_day'),
    selected_time: contract.getString('selected_time'),
    payment_method: contract.getString('payment_method'),
    original_amount: contract.getInt('original_amount') || 0,
    discount_amount: contract.getInt('discount_amount') || 0,
    total_amount: contract.getInt('total_amount') || 0,
    installments_count: contract.getInt('installments_count') || 1,
    contract_html: contract.getString('contract_html'),
    status: contract.getString('status') || 'pendente',
    issued_at: contract.getString('issued_at') || contract.getString('created'),
    signed_at: contract.getString('signed_at'),
    signed_signer_name: contract.getString('signed_signer_name'),
    signed_content_hash: contract.getString('signed_content_hash'),
    ead_url:
      contract.getString('ead_url') &&
      !contract.getString('ead_url').includes('ead.conectinove.com.br')
        ? contract.getString('ead_url')
        : 'https://portal-comunidade-mudar-curso-93990.goskip.app',
    student_login: contract.getString('student_login'),
    custom_fields: contract.get('custom_fields') || {},
  })
})
