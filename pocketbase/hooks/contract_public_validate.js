routerAdd('GET', '/backend/v1/contract/validate/{code}', (e) => {
  const code = (e.request.pathValue('code') || e.requestInfo()?.pathParams?.code || '').trim()
  if (!code) {
    return e.badRequestError('Código de validação é obrigatório.')
  }

  const safeCode = code.replace(/["\\]/g, '')
  // Buscar por contract_number ou signature_code
  let contract = null
  try {
    const list = $app.findRecordsByFilter(
      'student_contracts',
      'contract_number = "' +
        safeCode +
        '" || signature_code = "' +
        safeCode +
        '" || sign_token = "' +
        safeCode +
        '"',
      '-created',
      1,
      0,
    )
    if (list.length > 0) {
      contract = list[0]
    }
  } catch (err) {
    console.log('Erro ao buscar contrato para validação:', err)
  }

  if (!contract) {
    return e.notFoundError('Contrato não localizado para o código fornecido.')
  }

  // Retornar dados públicos de validação (sem dados ultra-sensíveis como senha ou CPF completo)
  const fullCpf = contract.getString('student_cpf') || ''
  const maskedCpf =
    fullCpf.length >= 11 ? fullCpf.slice(0, 3) + '.***.***-' + fullCpf.slice(-2) : fullCpf

  const studentName = contract.getString('student_name') || ''
  const courseTitle = contract.getString('course_title') || ''
  const contractNumber = contract.getString('contract_number') || ''
  const signatureCode = contract.getString('signature_code') || ''
  const issuedAt = contract.getString('issued_at') || contract.getString('created') || ''
  const status = contract.getString('status') || 'pendente'
  const signedAt =
    contract.getString('signed_at') ||
    (status === 'assinado' ? contract.getString('accepted_at') : '')
  const signerName =
    contract.getString('signed_signer_name') || (status === 'assinado' ? studentName : '')
  const contentHash = contract.getString('signed_content_hash') || ''

  return e.json(200, {
    valid: true,
    contract_number: contractNumber,
    signature_code: signatureCode,
    student_name: studentName,
    student_cpf_masked: maskedCpf,
    course_title: courseTitle,
    class_name: contract.getString('class_name') || '',
    issued_at: issuedAt,
    status: status,
    signed_at: signedAt,
    signer_name: signerName,
    content_hash: contentHash,
    is_electronically_signed: Boolean(signedAt && status === 'assinado'),
    institution: 'Comunidade MudarCurso / Conectinove Ensino',
    director_role: 'Diretor(a) de Ensino - Conectinove',
  })
})
