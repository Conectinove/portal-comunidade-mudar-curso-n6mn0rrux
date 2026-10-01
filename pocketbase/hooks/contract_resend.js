routerAdd(
  'POST',
  '/backend/v1/contract/resend',
  (e) => {
    const body = e.requestInfo().body || {}
    const contractId = (body.contract_id || '').trim()
    const channel = (body.channel || 'all').toLowerCase() // 'email', 'whatsapp', 'all'
    const customEmail = (body.email || '').trim()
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
    const studentEmail = customEmail || contract.getString('student_email')
    const studentPhone = customPhone || contract.getString('student_phone')
    const courseTitle = contract.getString('course_title')
    const contractNumber = contract.getString('contract_number')
    const signatureCode = contract.getString('signature_code')
    let studentLogin = contract.getString('student_login')
    let studentPassword = contract.getString('student_password')
    let eadUrl =
      contract.getString('ead_url') || 'https://portal-comunidade-mudar-curso-93990.goskip.app'
    if (!eadUrl || eadUrl.includes('ead.conectinove.com.br')) {
      eadUrl = 'https://portal-comunidade-mudar-curso-93990.goskip.app'
    }
    const contractHtml = contract.getString('contract_html')

    // Garantir credenciais se ainda não existirem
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

    // Garantir token de assinatura eletrônica
    let signToken = contract.getString('sign_token')
    if (!signToken) {
      signToken = $security.randomString(32)
      contract.set('sign_token', signToken)
      const exp = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      contract.set('sign_token_expires_at', exp)
    }

    const appOrigin = (body.origin || 'https://mudarcurso.com.br').toString().replace(/\/$/, '')
    const signUrl = `${appOrigin}/contrato/assinar/${signToken}`
    const isSignatureRequest = Boolean(body.is_signature_request || body.for_signature)

    let emailSent = false
    let whatsappSent = false
    let emailError = ''
    let waError = ''

    // 1. Enviar E-mail
    if (channel === 'email' || channel === 'all') {
      if (studentEmail && studentEmail.includes('@')) {
        try {
          const mailer = $app.newMailClient()
          const emailSubject = isSignatureRequest
            ? `✍️ Assinatura Eletrônica Pendente: Contrato ${contractNumber} — ${courseTitle}`
            : `📄 Contrato de Matrícula ${contractNumber} — ${courseTitle}`

          let emailBody = ''
          if (isSignatureRequest) {
            emailBody =
              `Olá, ${studentName}!\n\nSeu contrato de matrícula no curso "${courseTitle}" foi gerado e requer sua assinatura eletrônica.\n\n` +
              `Por favor, acesse o link seguro abaixo para ler os termos e assinar online em poucos segundos:\n` +
              `👉 ${signUrl}\n\n` +
              `🔹 Contrato nº: ${contractNumber}\n` +
              `🔹 Validador: ${signatureCode || contractNumber}\n\n` +
              `Suas credenciais de acesso ao EAD:\n` +
              `Portal: ${eadUrl}\n` +
              `Login: ${studentLogin}\n` +
              `Senha Padrão: ${studentPassword}\n\n` +
              `Atenciosamente,\nPortal MudarCurso.com.br · Direção de Ensino\nSuporte: oi@mudarcurso.com.br`
          } else {
            emailBody = `Olá, ${studentName}!\n\nSegue o documento do seu contrato de matrícula nº ${contractNumber}.\n\nCurso: ${courseTitle}\nCódigo de Assinatura: ${signatureCode || contractNumber}\nPortal do Aluno / EAD: ${eadUrl}\n${studentLogin ? `Login: ${studentLogin}\n` : ''}${studentPassword ? `Senha: ${studentPassword}\n` : ''}\nLink para assinatura/2ª via: ${signUrl}\n\nAtenciosamente,\nPortal MudarCurso.com.br · Direção de Ensino\nSuporte: oi@mudarcurso.com.br`
          }

          const mail = new MailerMessage()
          mail.from = {
            address: 'oi@mudarcurso.com.br',
            name: 'Portal MudarCurso.com.br',
          }
          mail.to = [{ address: studentEmail, name: studentName }]
          mail.subject = emailSubject
          mail.text = emailBody
          mail.html = contractHtml || emailBody
          mailer.send(mail)
          emailSent = true
          contract.set('sent_email', true)
        } catch (err) {
          emailError = String(err)
          console.log('Erro ao reenviar e-mail de contrato:', err)
        }
      }
    }

    // 2. Enviar WhatsApp via Donna Simpática / WATI
    if (channel === 'whatsapp' || channel === 'all') {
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
            const watiConfigs = $app.findRecordsByFilter(
              'whatsapp_config',
              "id != ''",
              'key',
              15,
              0,
            )
            for (const wrec of watiConfigs) {
              const k = wrec.getString('key')
              const v = wrec.getString('value')
              if (k === 'endpoint' && (!watiUrl || watiUrl.length < 5)) watiUrl = v.trim()
              if (k === 'access_token' && (!watiToken || watiToken.length < 10))
                watiToken = v.trim()
            }
          } catch (_) {}

          if (watiUrl && watiToken) {
            if (!watiUrl.endsWith('/')) watiUrl += '/'
            const cleanPhone = studentPhone.replace(/\D/g, '')
            const normalizedPhone = cleanPhone.startsWith('55') ? cleanPhone : '55' + cleanPhone

            let waText = ''
            // Carregar mensagem customizada das configurações se disponível
            let customWaTemplate = ''
            try {
              const sett = $app.findFirstRecordByData(
                'contract_settings',
                'setting_key',
                'default_settings',
              )
              customWaTemplate = (sett.getString('whatsapp_contract_message') || '').trim()
            } catch (_) {}

            if (isSignatureRequest) {
              if (customWaTemplate) {
                waText = customWaTemplate
                  .replace(/\{\{nome\}\}/g, studentName)
                  .replace(/\{\{nome_aluno\}\}/g, studentName)
                  .replace(/\{\{contract_url\}\}/g, signUrl)
                  .replace(/\{\{link\}\}/g, signUrl)
                  .replace(/\{\{ead_url\}\}/g, eadUrl)
                  .replace(/\{\{login\}\}/g, studentLogin)
                  .replace(/\{\{senha\}\}/g, studentPassword)
                  .replace(/\{\{curso\}\}/g, courseTitle)
              } else {
                waText = `Olá ${studentName}! 📋 Seu contrato de matrícula está pronto. Acesse o link para visualizar e assinar: ${signUrl}`
              }
            } else {
              waText = `Olá ${studentName}! 📋 Seu contrato de matrícula está pronto. Acesse o link para visualizar e assinar: ${signUrl}`
            }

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
                encodeURIComponent(waText),
              method: 'POST',
              headers: {
                Authorization: authHdr,
                accept: '*/*',
              },
              timeout: 15,
            })

            if (waRes.statusCode >= 200 && waRes.statusCode < 300) {
              whatsappSent = true
              contract.set('sent_whatsapp', true)
            } else {
              waError = 'Status ' + waRes.statusCode + ': ' + waRes.raw
            }
          } else {
            waError = 'Configuração WATI não encontrada.'
          }
        } catch (err) {
          waError = String(err)
          console.log('Erro ao reenviar WhatsApp de contrato:', err)
        }
      }
    }

    if (isSignatureRequest) {
      contract.set('sent_signature_request_at', new Date().toISOString())
    }

    try {
      $app.save(contract)
    } catch (saveErr) {
      console.log('Aviso ao salvar status de envio no contrato:', saveErr)
    }

    return e.json(200, {
      success: emailSent || whatsappSent,
      email_sent: emailSent,
      whatsapp_sent: whatsappSent,
      sign_url: signUrl,
      sign_token: signToken,
      email_error: emailError || null,
      whatsapp_error: waError || null,
      contract_id: contract.id,
      contract_number: contractNumber,
    })
  },
  $apis.requireAuth(),
)
