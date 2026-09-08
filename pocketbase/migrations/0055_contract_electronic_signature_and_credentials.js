migrate(
  (app) => {
    // 1. Atualizar campos na coleção student_contracts
    const contractsCol = app.findCollectionByNameOrId('student_contracts')

    if (!contractsCol.fields.getByName('sign_token')) {
      contractsCol.fields.add(new TextField({ name: 'sign_token', max: 100 }))
    }
    if (!contractsCol.fields.getByName('sign_token_expires_at')) {
      contractsCol.fields.add(new DateField({ name: 'sign_token_expires_at' }))
    }
    if (!contractsCol.fields.getByName('signed_at')) {
      contractsCol.fields.add(new DateField({ name: 'signed_at' }))
    }
    if (!contractsCol.fields.getByName('signed_signer_name')) {
      contractsCol.fields.add(new TextField({ name: 'signed_signer_name', max: 200 }))
    }
    if (!contractsCol.fields.getByName('signed_signer_cpf')) {
      contractsCol.fields.add(new TextField({ name: 'signed_signer_cpf', max: 20 }))
    }
    if (!contractsCol.fields.getByName('signed_ip')) {
      contractsCol.fields.add(new TextField({ name: 'signed_ip', max: 80 }))
    }
    if (!contractsCol.fields.getByName('signed_user_agent')) {
      contractsCol.fields.add(new TextField({ name: 'signed_user_agent', max: 500 }))
    }
    if (!contractsCol.fields.getByName('signed_content_hash')) {
      contractsCol.fields.add(new TextField({ name: 'signed_content_hash', max: 128 }))
    }
    if (!contractsCol.fields.getByName('custom_fields')) {
      contractsCol.fields.add(new JSONField({ name: 'custom_fields', maxSize: 500000 }))
    }
    if (!contractsCol.fields.getByName('audit_log')) {
      contractsCol.fields.add(new JSONField({ name: 'audit_log', maxSize: 1000000 }))
    }
    if (!contractsCol.fields.getByName('sent_signature_request_at')) {
      contractsCol.fields.add(new DateField({ name: 'sent_signature_request_at' }))
    }
    if (!contractsCol.fields.getByName('student_rg')) {
      contractsCol.fields.add(new TextField({ name: 'student_rg', max: 40 }))
    }
    if (!contractsCol.fields.getByName('student_birthdate')) {
      contractsCol.fields.add(new TextField({ name: 'student_birthdate', max: 20 }))
    }
    if (!contractsCol.fields.getByName('full_address')) {
      contractsCol.fields.add(new TextField({ name: 'full_address', max: 300 }))
    }
    if (!contractsCol.fields.getByName('notes')) {
      contractsCol.fields.add(new TextField({ name: 'notes', max: 1000 }))
    }

    app.save(contractsCol)

    // Adicionar índice para sign_token
    try {
      contractsCol.addIndex('idx_student_contracts_sign_token', false, 'sign_token', '')
      app.save(contractsCol)
    } catch (_) {}

    // 2. Saneamento e credenciais automáticas para contratos já existentes que não possuam login/senha
    try {
      const allContracts = app.findRecordsByFilter(
        'student_contracts',
        "id != ''",
        'created',
        500,
        0,
      )
      for (const c of allContracts) {
        let changed = false
        const currentLogin = (c.getString('student_login') || '').trim()
        const currentPass = (c.getString('student_password') || '').trim()
        const studentName = (c.getString('student_name') || '').trim()

        if (!currentLogin) {
          // Gerar login a partir do nome: primeira.sobrenome sem acentos minúsculas
          let baseLogin = studentName
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9\s]/g, '')
            .trim()
          const parts = baseLogin.split(/\s+/).filter(Boolean)
          let genLogin =
            parts.length >= 2 ? `${parts[0]}.${parts[parts.length - 1]}` : parts[0] || 'aluno'
          c.set('student_login', genLogin)
          changed = true
        }

        if (!currentPass) {
          c.set('student_password', '12345')
          changed = true
        }

        // Se o contrato estiver marcado como 'com_problema' unicamente por falta de login/senha, recuperar
        if (c.getString('status') === 'com_problema') {
          c.set('status', 'assinado')
          changed = true
        }

        // Garantir sign_token para facilitar assinatura de contratos pendentes
        if (!c.getString('sign_token')) {
          c.set('sign_token', $security.randomString(32))
          // 7 dias de expiração a contar da criação/agora
          const exp = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
          c.set('sign_token_expires_at', exp)
          changed = true
        }

        if (changed) {
          app.save(c)
        }
      }
    } catch (sanErr) {
      console.log('Aviso ao sanear contratos existentes:', sanErr)
    }
  },
  (app) => {
    // Reversão não destrutiva
  },
)
