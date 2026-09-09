routerAdd('GET', '/backend/v1/contract/sign/{token}', (e) => {
  const token = (e.request.pathValue('token') || e.requestInfo()?.pathParams?.token || '').trim()
  if (!token) {
    return e.badRequestError('Token de assinatura não informado.')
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

  let contractHtml = contract.getString('contract_html') || ''

  // Se o conteúdo HTML estiver ausente ou muito curto, regenerar on-the-fly usando o modelo padrão
  if (!contractHtml || contractHtml.trim().length < 30) {
    try {
      let templateContent = ''
      try {
        const cSett = $app.findFirstRecordByData(
          'contract_settings',
          'setting_key',
          'default_settings',
        )
        if (cSett) {
          const defaultModelId = cSett.getString('default_model_id')
          if (defaultModelId) {
            try {
              const mRec = $app.findFirstRecordByData('contract_models', 'id', defaultModelId)
              if (mRec && mRec.getString('content')) {
                templateContent = mRec.getString('content')
              }
            } catch (_) {}
          }
          if (!templateContent && cSett.getString('contract_template')) {
            templateContent = cSett.getString('contract_template')
          }
        }
      } catch (_) {}

      if (!templateContent) {
        try {
          const fallbackModel = $app.findFirstRecordByData(
            'contract_models',
            'slug',
            'conectinove-ead-oficial',
          )
          if (fallbackModel && fallbackModel.getString('content')) {
            templateContent = fallbackModel.getString('content')
          }
        } catch (_) {}
      }

      const contractNumber = contract.getString('contract_number') || 'MDC-000000'
      const studentName = contract.getString('student_name') || 'Aluno'
      const courseTitle = contract.getString('course_title') || 'Curso Profissionalizante'
      const studentLogin = contract.getString('student_login') || 'aluno'
      const studentPassword = contract.getString('student_password') || '12345'
      const origAmount = contract.getInt('original_amount') || contract.getInt('total_amount') || 0
      const totalAmount = contract.getInt('total_amount') || origAmount
      const instCount = contract.getInt('installments_count') || 1
      const studentPhone = contract.getString('student_phone') || '—'
      const studentRg = contract.getString('student_rg') || '—'
      const studentBirth = contract.getString('student_birthdate') || '—'
      const fullAddr = contract.getString('full_address') || 'Rolim de Moura - RO'
      const className = contract.getString('class_name') || 'Turma Oficial'
      const paymentMethod = contract.getString('payment_method') || 'À vista'
      const eadUrlCurrent =
        contract.getString('ead_url') &&
        !contract.getString('ead_url').includes('ead.conectinove.com.br')
          ? contract.getString('ead_url')
          : 'https://portal-comunidade-mudar-curso-93990.goskip.app'

      const nowD = new Date()
      const dStr = nowD.getDate().toString().padStart(2, '0')
      const mStr = (nowD.getMonth() + 1).toString().padStart(2, '0')
      const yStr = nowD.getFullYear().toString()
      const todayPtBr = `${dStr}/${mStr}/${yStr}`

      const valParcela =
        instCount > 0
          ? (totalAmount / instCount).toFixed(2).replace('.', ',')
          : totalAmount.toFixed(2).replace('.', ',')
      let parcelasStr = `1ª parcela — R$ ${valParcela} — venc. ${todayPtBr}`
      if (instCount > 1) {
        const lines = []
        for (let i = 1; i <= instCount; i++) {
          lines.push(`${i}ª parcela — R$ ${valParcela}${i === 1 ? ' — venc. ' + todayPtBr : ''}`)
        }
        parcelasStr = lines.join('\n')
      }

      if (templateContent) {
        const vMap = {
          numerodocontrato: contractNumber,
          login: studentLogin,
          senha: studentPassword,
          nome: studentName,
          nascimento: studentBirth,
          sexo: 'solteiro(a)',
          cpf: fullCpf || '—',
          rg: studentRg,
          rua: fullAddr,
          numero: 'S/N',
          bairro: '—',
          cidade: 'Rolim de Moura',
          estado: 'RO',
          cep: '76940-000',
          email: contract.getString('student_email') || '—',
          fone: studentPhone,
          fone2: '—',
          responsavel: '—',
          rg_responsavel: '—',
          cpf_responsavel: '—',
          nomep: courseTitle,
          precopacote: 'R$ ' + origAmount.toFixed(2).replace('.', ','),
          quant_parcelas: String(instCount),
          dataprimeira_parcela: todayPtBr,
          entrada: 'R$ 0,00',
          valor_parcela_normal: 'R$ ' + valParcela,
          precopromo_pacote: 'R$ ' + totalAmount.toFixed(2).replace('.', ','),
          cargapacote: '120h',
          nomecurso: courseTitle,
          todasasparcelas: parcelasStr,
          datahoje: todayPtBr,
          nomeempresa: 'Conectinove Escola de Profissões Lucrativas Ltda',
          cnpj: '61.638.611/0001-54',
          numero_contrato: contractNumber,
          codigo_assinatura: contract.getString('signature_code') || contractNumber,
          login_aluno: studentLogin,
          senha_aluno: studentPassword,
          nome_aluno: studentName,
          cpf_aluno: fullCpf || '—',
          rg_aluno: studentRg,
          email_aluno: contract.getString('student_email') || '—',
          telefone_aluno: studentPhone,
          nome_curso: courseTitle,
          turma: className,
          valor_total: 'R$ ' + origAmount.toFixed(2).replace('.', ','),
          desconto: 'R$ ' + (contract.getInt('discount_amount') || 0).toFixed(2).replace('.', ','),
          valor_final: 'R$ ' + totalAmount.toFixed(2).replace('.', ','),
          parcelamento: instCount > 1 ? `${instCount}x` : 'À vista',
          forma_pagamento: paymentMethod,
          ead_url: eadUrlCurrent,
          data_hoje: todayPtBr,
        }

        let rendered = templateContent
        for (const k in vMap) {
          const reDollar = new RegExp('\\$' + k + '\\$', 'gi')
          rendered = rendered.replace(reDollar, vMap[k])
          const reMustache = new RegExp('\\{\\{\\s*' + k + '\\s*\\}\\}', 'gi')
          rendered = rendered.replace(reMustache, vMap[k])
        }

        contractHtml =
          rendered.indexOf('<p>') !== -1 || rendered.indexOf('<div>') !== -1
            ? rendered
            : `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e1b4b; padding: 24px; white-space: pre-wrap;">${rendered}</div>`
      } else {
        contractHtml = `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1e1b4b; padding: 24px;"><h2>Contrato de Prestação de Serviços Educacionais</h2><p><strong>Contrato nº:</strong> ${contractNumber}</p><p><strong>Aluno(a):</strong> ${studentName}</p><p><strong>CPF:</strong> ${maskedCpf}</p><p><strong>Curso:</strong> ${courseTitle}</p><p><strong>Turma:</strong> ${className}</p><p><strong>Valor:</strong> R$ ${totalAmount.toFixed(2).replace('.', ',')}</p><p><strong>Portal:</strong> ${eadUrlCurrent}</p><p><strong>Login:</strong> ${studentLogin}</p></div>`
      }

      contract.set('contract_html', contractHtml)
      $app.save(contract)
    } catch (regenErr) {
      console.log('Aviso ao regenerar HTML do contrato on-the-fly:', regenErr)
    }
  }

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
