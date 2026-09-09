routerAdd(
  'POST',
  '/backend/v1/contract/admin/update-full',
  (e) => {
    const authRecord = e.auth
    if (!authRecord) {
      return e.forbiddenError('Apenas administradores autenticados podem editar contratos.')
    }

    const userRole = authRecord.getString('role')
    const userEmail = authRecord.getString('email')
    const isAdmin = userRole === 'admin' || userEmail === 'ronaldoconectinove@gmail.com'
    if (!isAdmin) {
      return e.forbiddenError(
        'Permissão negada. Apenas administradores podem executar esta operação.',
      )
    }

    const body = e.requestInfo().body || {}
    const contractId = (body.contract_id || body.id || '').trim()
    if (!contractId) {
      return e.badRequestError('ID do contrato é obrigatório.')
    }

    let contract = null
    try {
      contract = $app.findFirstRecordByData('student_contracts', 'id', contractId)
    } catch (_) {
      try {
        contract = $app.findFirstRecordByData('student_contracts', 'contract_number', contractId)
      } catch (_) {}
    }

    if (!contract) {
      return e.notFoundError('Contrato não encontrado.')
    }

    const previousStatus = contract.getString('status')
    const previousSignedAt = contract.getString('signed_at')
    const previousSignerName = contract.getString('signed_signer_name')
    const previousContentHash = contract.getString('signed_content_hash')
    const invalidateSignature = Boolean(body.invalidate_signature)

    const changes = []

    function trackChange(field, newVal) {
      const oldVal = contract.getString(field)
      if (newVal !== undefined && newVal !== null && String(newVal) !== String(oldVal)) {
        changes.push({
          field: field,
          old_value: oldVal,
          new_value: newVal,
        })
        contract.set(field, newVal)
      }
    }

    // 1. Dados Pessoais
    if (body.student_name !== undefined)
      trackChange('student_name', String(body.student_name).trim())
    if (body.student_cpf !== undefined) trackChange('student_cpf', String(body.student_cpf).trim())
    if (body.student_rg !== undefined) trackChange('student_rg', String(body.student_rg).trim())
    if (body.student_birthdate !== undefined)
      trackChange('student_birthdate', String(body.student_birthdate).trim())
    if (body.student_email !== undefined)
      trackChange('student_email', String(body.student_email).trim())
    if (body.student_phone !== undefined)
      trackChange('student_phone', String(body.student_phone).trim())
    if (body.full_address !== undefined)
      trackChange('full_address', String(body.full_address).trim())

    // 2. Dados do Curso e Turma
    if (body.course_title !== undefined)
      trackChange('course_title', String(body.course_title).trim())
    if (body.class_name !== undefined) trackChange('class_name', String(body.class_name).trim())
    if (body.course_type !== undefined) trackChange('course_type', String(body.course_type).trim())
    if (body.selected_day !== undefined)
      trackChange('selected_day', String(body.selected_day).trim())
    if (body.selected_time !== undefined)
      trackChange('selected_time', String(body.selected_time).trim())

    // 3. Financeiro
    if (body.payment_method !== undefined)
      trackChange('payment_method', String(body.payment_method).trim())
    if (body.original_amount !== undefined) {
      const val = Number(body.original_amount)
      if (!isNaN(val)) trackChange('original_amount', val)
    }
    if (body.discount_amount !== undefined) {
      const val = Number(body.discount_amount)
      if (!isNaN(val)) trackChange('discount_amount', val)
    }
    if (body.total_amount !== undefined) {
      const val = Number(body.total_amount)
      if (!isNaN(val)) trackChange('total_amount', val)
    }
    if (body.installments_count !== undefined) {
      const val = parseInt(body.installments_count, 10)
      if (!isNaN(val)) trackChange('installments_count', val)
    }

    // 4. Credenciais EAD
    if (body.student_login !== undefined)
      trackChange('student_login', String(body.student_login).trim())
    if (body.student_password !== undefined)
      trackChange('student_password', String(body.student_password).trim())
    if (body.ead_url !== undefined) trackChange('ead_url', String(body.ead_url).trim())

    // 5. Conteúdo / Cláusulas do Contrato
    if (body.contract_html !== undefined) {
      trackChange('contract_html', String(body.contract_html))
    }

    // 6. Campos / Cláusulas Personalizadas (custom_fields)
    if (body.custom_fields !== undefined) {
      const oldCf = JSON.stringify(contract.get('custom_fields') || {})
      const newCf = JSON.stringify(body.custom_fields || {})
      if (oldCf !== newCf) {
        changes.push({
          field: 'custom_fields',
          old_value: oldCf,
          new_value: newCf,
        })
        contract.set('custom_fields', body.custom_fields)
      }
    }

    // 7. Observações
    if (body.notes !== undefined) trackChange('notes', String(body.notes).trim())

    // 8. Se estava assinado e houve alterações substanciais (ou flag explícita), invalidar a assinatura
    let signatureInvalidated = false
    if (
      (previousStatus === 'assinado' || previousSignedAt) &&
      (invalidateSignature || changes.length > 0)
    ) {
      signatureInvalidated = true
      contract.set('status', 'pendente')
      contract.set('signed_at', null)
      contract.set('terms_accepted', false)
      contract.set('accepted_at', null)
      contract.set('signed_signer_name', '')
      contract.set('signed_signer_cpf', '')
      contract.set('signed_content_hash', '')
      // Gerar novo token de assinatura para ser refeito
      const newToken = $security.randomString(32)
      contract.set('sign_token', newToken)
      contract.set(
        'sign_token_expires_at',
        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      )
    }

    // 9. Registrar Auditoria
    const nowIso = new Date().toISOString()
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
      action: signatureInvalidated
        ? 'EDICAO_ADMIN_COM_INVALIDACAO_ASSINATURA'
        : 'EDICAO_ADMIN_CONTRATO',
      performed_by: authRecord.getString('name') || userEmail,
      performed_by_id: authRecord.id,
      timestamp: nowIso,
      changes_count: changes.length,
      changes: changes,
      signature_invalidated: signatureInvalidated,
      previous_hash: previousContentHash,
      previous_signed_at: previousSignedAt,
      previous_signer: previousSignerName,
    })

    try {
      contract.set('audit_log', JSON.stringify(auditLogs))
    } catch (_) {
      contract.set('audit_log', auditLogs)
    }

    try {
      $app.save(contract)
    } catch (saveErr) {
      console.log('Aviso ao salvar auditoria em update-full:', saveErr)
      // Tenta fallback sem o log se foi a auditoria que falhou
      try {
        contract.set('audit_log', null)
        $app.save(contract)
      } catch (e2) {
        throw e2
      }
    }

    return e.json(200, {
      success: true,
      contract_id: contract.id,
      contract_number: contract.getString('contract_number'),
      status: contract.getString('status'),
      signature_invalidated: signatureInvalidated,
      changes_count: changes.length,
      sign_token: contract.getString('sign_token'),
      updated_contract: {
        id: contract.id,
        contract_number: contract.getString('contract_number'),
        student_name: contract.getString('student_name'),
        student_cpf: contract.getString('student_cpf'),
        student_rg: contract.getString('student_rg'),
        student_birthdate: contract.getString('student_birthdate'),
        student_email: contract.getString('student_email'),
        student_phone: contract.getString('student_phone'),
        full_address: contract.getString('full_address'),
        course_title: contract.getString('course_title'),
        class_name: contract.getString('class_name'),
        course_type: contract.getString('course_type'),
        selected_day: contract.getString('selected_day'),
        selected_time: contract.getString('selected_time'),
        original_amount: contract.getInt('original_amount') || 0,
        discount_amount: contract.getInt('discount_amount') || 0,
        total_amount: contract.getInt('total_amount') || 0,
        payment_method: contract.getString('payment_method'),
        installments_count: contract.getInt('installments_count') || 1,
        student_login: contract.getString('student_login'),
        student_password: contract.getString('student_password'),
        ead_url: contract.getString('ead_url'),
        contract_html: contract.getString('contract_html'),
        status: contract.getString('status'),
        custom_fields: contract.get('custom_fields') || {},
        audit_log: auditLogs,
        sign_token: contract.getString('sign_token'),
        sign_token_expires_at: contract.getString('sign_token_expires_at'),
      },
    })
  },
  $apis.requireAuth(),
)
