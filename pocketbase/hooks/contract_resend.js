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
    const studentLogin = contract.getString('student_login')
    const studentPassword = contract.getString('student_password')
    const eadUrl = contract.getString('ead_url') || 'http://ead.conectinove.com.br'
    const contractHtml = contract.getString('contract_html')

    let emailSent = false
    let whatsappSent = false
    let emailError = ''
    let waError = ''

    // 1. Enviar E-mail
    if (channel === 'email' || channel === 'all') {
      if (studentEmail && studentEmail.includes('@')) {
        try {
          const mailer = $app.newMailClient()
          const emailSubject = `📄 Contrato de Matrícula ${contractNumber} — ${courseTitle}`
          const emailBody = `Olá, ${studentName}!\n\nSegue em anexo o documento do seu contrato de matrícula nº ${contractNumber}.\n\nCurso: ${courseTitle}\nCódigo de Assinatura: ${signatureCode || contractNumber}\nPortal do Aluno / EAD: ${eadUrl}\n${studentLogin ? `Login: ${studentLogin}\n` : ''}${studentPassword ? `Senha: ${studentPassword}\n` : ''}\nPara validar a autenticidade deste contrato a qualquer momento, acesse o portal MudarCurso.\n\nAtenciosamente,\nDireção de Ensino Conectinove / Comunidade MudarCurso`

          mailer.send(
            new Mail({
              from: {
                address: 'nao-responda@mudarcurso.com.br',
                name: 'Comunidade MudarCurso',
              },
              to: [{ address: studentEmail, name: studentName }],
              subject: emailSubject,
              text: emailBody,
              html: contractHtml || emailBody,
            }),
          )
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

            let waText = `Olá, *${studentName}*! 📄\n\nAqui está a via digital do seu contrato de matrícula no curso *${courseTitle}*.\n\n`
            waText += `🔹 *Nº Contrato:* ${contractNumber}\n`
            if (signatureCode) waText += `🔹 *Código Validador:* ${signatureCode}\n`
            waText += `🔹 *Ambiente EAD:* ${eadUrl}\n`
            if (studentLogin) waText += `👤 *Login:* ${studentLogin}\n`
            if (studentPassword) waText += `🔑 *Senha:* ${studentPassword}\n`
            waText += `\nCaso precise de suporte ou 2ª via física, procure a secretaria do seu polo.\n_Donna Simpática — MudarCurso / Conectinove_`

            const waRes = $http.send({
              url:
                watiUrl +
                'api/v1/sendSessionMessage/' +
                normalizedPhone +
                '?messageText=' +
                encodeURIComponent(waText),
              method: 'POST',
              headers: {
                Authorization: 'Bearer ' + watiToken,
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

    $app.save(contract)

    return e.json(200, {
      success: emailSent || whatsappSent,
      email_sent: emailSent,
      whatsapp_sent: whatsappSent,
      email_error: emailError || null,
      whatsapp_error: waError || null,
      contract_id: contract.id,
      contract_number: contractNumber,
    })
  },
  $apis.requireAuth(),
)
