routerAdd(
  'POST',
  '/backend/v1/enrollment/presencial/submit',
  (e) => {
    const body = e.requestInfo().body || {}
    const studentName = (body.student_name || body.name || '').trim()
    const studentEmail = (body.student_email || body.email || '').trim().toLowerCase()
    const rawCpf = (body.student_cpf || body.cpf || '').toString()
    const cleanCpf = rawCpf.replace(/\D/g, '')
    const studentRg = (body.student_rg || body.rg || '').toString().trim()
    const studentBirthdate = (body.student_birthdate || body.birthdate || '').toString().trim()
    const studentPhone = (body.student_phone || body.phone || body.whatsapp || '').toString().trim()
    const phoneSecondary = (body.phone_secondary || body.secondary_phone || '').toString().trim()

    // Endereço
    const cep = (body.cep || '').toString().trim()
    const logradouro = (body.logradouro || '').toString().trim()
    const numero = (body.numero || '').toString().trim()
    const complemento = (body.complemento || '').toString().trim()
    const bairro = (body.bairro || '').toString().trim()
    const cidade = (body.cidade || '').toString().trim()
    const uf = (body.uf || '').toString().trim()
    const fullAddress = [
      logradouro,
      numero,
      complemento,
      bairro,
      cidade,
      uf,
      cep ? 'CEP: ' + cep : '',
    ]
      .filter(Boolean)
      .join(', ')

    // Turma, Dia, Horário
    const classId = (body.class_id || '').trim()
    const attendanceDay = (body.attendance_day || 'Seg').trim()
    const attendanceTime = (body.attendance_time || '19:00 - 21:00').trim()

    // Pagamento
    // Opções: GRATIS, ASSINATURA, PIX, CARTAO, BOLETO
    const paymentMethod = (body.payment_method || 'PIX').toString().toUpperCase().trim()
    const includeOrderBump = Boolean(body.include_order_bump || body.order_bump)
    const couponCode = (body.coupon_code || '').toString().trim().toUpperCase()

    if (!studentName || studentName.length < 3) {
      return e.badRequestError('Nome completo do aluno é obrigatório.')
    }
    if (!studentEmail || !studentEmail.includes('@')) {
      return e.badRequestError('E-mail válido é obrigatório.')
    }
    if (!cleanCpf || cleanCpf.length !== 11) {
      return e.badRequestError('CPF válido com 11 dígitos é obrigatório.')
    }

    // 1. Obter configurações de checkout do produto ("matricula-presencial" ou customizado)
    const checkoutSlug = (body.checkout_slug || 'matricula-presencial').trim()
    let checkoutConfig = null
    try {
      checkoutConfig = $app.findFirstRecordByData('checkout_settings', 'slug', checkoutSlug)
    } catch (_) {
      try {
        checkoutConfig = $app.findFirstRecordByData(
          'checkout_settings',
          'slug',
          'matricula-presencial',
        )
      } catch (_) {}
    }

    const basePrice = checkoutConfig ? checkoutConfig.getInt('promo_price') || 197.0 : 197.0
    const originalPrice = checkoutConfig ? checkoutConfig.getInt('original_price') || 397.0 : 397.0
    const bumpPrice =
      includeOrderBump && checkoutConfig && checkoutConfig.getBool('bump_enabled')
        ? checkoutConfig.getInt('bump_price') || 75.0
        : 0

    // 2. Validação de Cupom
    let discountAmount = 0
    let appliedCouponCode = ''
    if (couponCode) {
      try {
        const cRecord = $app.findFirstRecordByData('coupons', 'code', couponCode)
        if (cRecord && cRecord.getBool('active')) {
          let isExpired = false
          const expStr = cRecord.getString('expires_at')
          if (expStr && new Date(expStr).getTime() < Date.now()) {
            isExpired = true
          }
          const maxU = cRecord.getInt('max_uses')
          const usedU = cRecord.getInt('used_count') || 0
          const isLimitReached = maxU > 0 && usedU >= maxU

          if (!isExpired && !isLimitReached) {
            appliedCouponCode = cRecord.getString('code')
            const dtype = cRecord.getString('discount_type')
            const dval = cRecord.getInt('discount_value') || 0
            if (dtype === 'percentage') {
              discountAmount = Math.round(((basePrice * dval) / 100) * 100) / 100
            } else {
              discountAmount = Math.min(basePrice, dval)
            }
          }
        }
      } catch (_) {}
    }

    // 3. Regra de desconto PIX (10% no print)
    let pixDiscount = 0
    if (paymentMethod === 'PIX') {
      const subtotalBeforePix = basePrice - discountAmount
      pixDiscount = Math.round(subtotalBeforePix * 0.1 * 100) / 100
    }

    let totalAmount = 0
    let paymentStatus = 'pendente'

    if (paymentMethod === 'GRATIS') {
      totalAmount = 0
      paymentStatus = 'paga'
    } else {
      totalAmount = Math.max(0, basePrice + bumpPrice - discountAmount - pixDiscount)
      totalAmount = Math.round(totalAmount * 100) / 100
    }

    // 4. Localizar ou criar usuário do aluno
    let studentUser = null
    try {
      studentUser = $app.findAuthRecordByEmail('users', studentEmail)
    } catch (_) {
      try {
        const usersCol = $app.findCollectionByNameOrId('users')
        studentUser = new Record(usersCol)
        studentUser.setEmail(studentEmail)
        studentUser.setPassword('MudarCurso@' + $security.randomString(8))
        studentUser.setVerified(true)
        studentUser.set('name', studentName)
        studentUser.set('role', 'member')
        if (studentPhone) studentUser.set('phone', studentPhone)
        $app.save(studentUser)
      } catch (err) {
        console.log('Falha ao criar usuário:', err)
        try {
          studentUser = $app.findAuthRecordByEmail('users', studentEmail)
        } catch (_) {}
      }
    }

    if (!studentUser) {
      return e.badRequestError('Não foi possível identificar o aluno.')
    }

    // Se o aluno já existia e não tinha telefone, salvar
    if (studentPhone && !studentUser.getString('phone')) {
      try {
        studentUser.set('phone', studentPhone)
        $app.save(studentUser)
      } catch (_) {}
    }

    // 5. Salvar / Atualizar Endereço do Aluno
    try {
      const addrCol = $app.findCollectionByNameOrId('student_addresses')
      let addrRecord = null
      const existingAddrs = $app.findRecordsByFilter(
        'student_addresses',
        'user = "' + studentUser.id + '" || student_cpf = "' + cleanCpf + '"',
        '-created',
        1,
        0,
      )
      if (existingAddrs.length > 0) {
        addrRecord = existingAddrs[0]
      } else {
        addrRecord = new Record(addrCol)
      }
      addrRecord.set('user', studentUser.id)
      addrRecord.set('student_cpf', cleanCpf)
      addrRecord.set('student_name', studentName)
      addrRecord.set('cep', cep)
      addrRecord.set('logradouro', logradouro)
      addrRecord.set('numero', numero)
      addrRecord.set('complemento', complemento)
      addrRecord.set('bairro', bairro)
      addrRecord.set('cidade', cidade)
      addrRecord.set('uf', uf)
      $app.save(addrRecord)
    } catch (addrErr) {
      console.log('Erro ao salvar endereço do aluno:', addrErr)
    }

    // 6. Localizar Turma e Curso correspondentes
    let courseClass = null
    let course = null
    if (classId) {
      try {
        courseClass = $app.findCollectionByNameOrId('course_classes')
        courseClass = $app.findFirstRecordByData('course_classes', 'id', classId)
        if (courseClass) {
          const cId = courseClass.getString('course')
          if (cId) {
            try {
              course = $app.findFirstRecordByData('courses', 'id', cId)
            } catch (_) {}
          }
        }
      } catch (_) {}
    }

    if (!courseClass) {
      try {
        const classes = $app.findRecordsByFilter(
          'course_classes',
          'status = "ativa"',
          'created',
          1,
          0,
        )
        if (classes.length > 0) courseClass = classes[0]
      } catch (_) {}
    }

    if (!course && courseClass) {
      try {
        const cId = courseClass.getString('course')
        if (cId) course = $app.findFirstRecordByData('courses', 'id', cId)
      } catch (_) {}
    }

    // 7. Criar Registro de Matrícula (enrollments)
    const enrollmentsCol = $app.findCollectionByNameOrId('enrollments')
    const enrollment = new Record(enrollmentsCol)
    const accessCode = 'MAT-PRES-' + $security.randomString(6).toUpperCase()

    enrollment.set('student', studentUser.id)
    if (courseClass) enrollment.set('class', courseClass.id)
    if (course) enrollment.set('course', course.id)
    enrollment.set('access_code', accessCode)
    enrollment.set('payment_status', paymentStatus)
    if (paymentStatus === 'paga') {
      enrollment.set('paid_at', new Date().toISOString())
    }
    enrollment.set('amount', totalAmount)
    enrollment.set('student_name', studentName)
    enrollment.set('student_email', studentEmail)
    enrollment.set('student_cpf', cleanCpf)
    enrollment.set('student_phone', studentPhone)
    enrollment.set('student_rg', studentRg)
    enrollment.set('student_birthdate', studentBirthdate)
    enrollment.set('phone_secondary', phoneSecondary)
    enrollment.set('attendance_day', attendanceDay)
    enrollment.set('attendance_time', attendanceTime)
    enrollment.set('enrollment_origin', 'presencial_admin')
    enrollment.set('full_address', fullAddress)
    enrollment.set('billing_type', paymentMethod)
    if (appliedCouponCode) enrollment.set('coupon_code', appliedCouponCode)
    if (discountAmount > 0) enrollment.set('discount_amount', discountAmount)
    enrollment.set('product_slug', checkoutSlug)

    // 8. Integração Asaas (quando aplicável: PIX, CARTAO, BOLETO)
    let asaasApiKey = ($os.getenv('ASAAS_API_KEY') || $os.getenv('ASAAS_TOKEN') || '').trim()
    let asaasEnv = ($os.getenv('ASAAS_ENV') || 'production').trim()
    let asaasBaseUrl =
      asaasEnv === 'sandbox' ? 'https://sandbox.asaas.com/api/v3' : 'https://api.asaas.com/v3'

    try {
      const records = $app.findRecordsByFilter('asaas_config', "id != ''", 'key', 10, 0)
      for (const rec of records) {
        const k = rec.getString('key')
        const v = rec.getString('value')
        if (k === 'api_key' && (!asaasApiKey || asaasApiKey.length < 10)) asaasApiKey = v.trim()
        if (k === 'environment') asaasEnv = v.trim()
        if (k === 'api_base_url') asaasBaseUrl = v.trim()
      }
    } catch (_) {}

    let asaasPaymentId = ''
    let asaasCustomerId = ''
    let asaasInvoiceUrl = ''
    let pixQrCode = ''
    let pixCopyPaste = ''
    let bankSlipCode = ''

    if (paymentMethod !== 'GRATIS' && asaasApiKey && asaasApiKey.length > 10 && totalAmount > 0) {
      try {
        // Criar ou localizar cliente Asaas
        const custRes = $http.send({
          url: asaasBaseUrl + '/customers',
          method: 'POST',
          headers: { 'Content-Type': 'application/json', access_token: asaasApiKey },
          body: JSON.stringify({
            name: studentName,
            email: studentEmail,
            cpfCnpj: cleanCpf,
            mobilePhone: studentPhone ? studentPhone.replace(/\D/g, '') : '',
            notificationDisabled: false,
          }),
          timeout: 20,
        })

        if (custRes.statusCode >= 200 && custRes.statusCode < 300) {
          asaasCustomerId = custRes.json?.id || ''
        } else {
          const searchCpf = $http.send({
            url: asaasBaseUrl + '/customers?cpfCnpj=' + encodeURIComponent(cleanCpf),
            method: 'GET',
            headers: { access_token: asaasApiKey },
            timeout: 15,
          })
          if (searchCpf.json?.data && searchCpf.json.data.length > 0) {
            asaasCustomerId = searchCpf.json.data[0].id
          }
        }

        if (asaasCustomerId) {
          let billingTypeToSend = 'UNDEFINED'
          if (paymentMethod === 'PIX') billingTypeToSend = 'PIX'
          else if (paymentMethod === 'BOLETO') billingTypeToSend = 'BOLETO'
          else if (paymentMethod === 'CARTAO') billingTypeToSend = 'CREDIT_CARD'

          const dueDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
          const itemTitle = checkoutConfig
            ? checkoutConfig.getString('product_title')
            : 'Matrícula Presencial'

          const payRes = $http.send({
            url: asaasBaseUrl + '/payments',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', access_token: asaasApiKey },
            body: JSON.stringify({
              customer: asaasCustomerId,
              billingType: billingTypeToSend,
              dueDate: dueDate,
              value: totalAmount,
              description:
                'Matrícula: ' + itemTitle + ' (' + attendanceDay + ' ' + attendanceTime + ')',
              postalService: false,
            }),
            timeout: 20,
          })

          if (payRes.statusCode >= 200 && payRes.statusCode < 300 && payRes.json?.id) {
            asaasPaymentId = payRes.json.id
            asaasInvoiceUrl = payRes.json.invoiceUrl || payRes.json.bankSlipUrl || ''
            bankSlipCode = payRes.json.identificationField || payRes.json.nossoNumero || ''

            // Se for PIX, buscar QR Code e copia e cola
            if (paymentMethod === 'PIX') {
              const qrRes = $http.send({
                url: asaasBaseUrl + '/payments/' + asaasPaymentId + '/pixQrCode',
                method: 'GET',
                headers: { access_token: asaasApiKey },
                timeout: 15,
              })
              if (qrRes.statusCode >= 200 && qrRes.statusCode < 300) {
                pixQrCode = qrRes.json?.encodedImage || ''
                pixCopyPaste = qrRes.json?.payload || ''
              }
            }
          }
        }
      } catch (asaasErr) {
        console.log('Aviso: erro na chamada Asaas:', asaasErr)
      }
    }

    // Fallback demo para PIX caso asaas não responda ou em ambiente de testes
    if (paymentMethod === 'PIX' && !pixCopyPaste) {
      pixCopyPaste =
        '00020126580014br.gov.bcb.pix0136' +
        $security.randomString(32) +
        '520400005303986540' +
        totalAmount.toFixed(2) +
        '5802BR5916MUDARCURSO COMUN6009SAO PAULO62070503***6304E8A2'
    }

    enrollment.set('asaas_customer_id', asaasCustomerId)
    enrollment.set('asaas_payment_id', asaasPaymentId)
    enrollment.set('asaas_invoice_url', asaasInvoiceUrl)
    enrollment.set('pix_qr_code', pixQrCode)
    enrollment.set('pix_copy_paste', pixCopyPaste)
    enrollment.set('bank_slip_code', bankSlipCode)

    $app.save(enrollment)

    // 9. Gerar Contrato de Matrícula (student_contracts) com Credenciais Automáticas
    const contractsCol = $app.findCollectionByNameOrId('student_contracts')
    const contract = new Record(contractsCol)

    // Obter prefixo do contrato configurado nas configurações de contrato
    let contractPrefix = 'CTR'
    let signaturePrefix = 'MDC'
    let eadUrlVal = 'http://ead.conectinove.com.br'
    try {
      const cSett = $app.findFirstRecordByData(
        'contract_settings',
        'setting_key',
        'default_settings',
      )
      if (cSett) {
        if (cSett.getString('code_prefix')) signaturePrefix = cSett.getString('code_prefix').trim()
        if (cSett.getString('ead_default_url'))
          eadUrlVal = cSett.getString('ead_default_url').trim()
      }
    } catch (_) {}

    const nowDt = new Date()
    const yearMonth =
      nowDt.getFullYear().toString() + (nowDt.getMonth() + 1).toString().padStart(2, '0')
    const randPart = $security.randomString(6).toUpperCase()
    const contractNumber = contractPrefix + '-' + yearMonth + '-' + randPart
    const signatureCode = signaturePrefix + '-' + yearMonth + '-' + randPart
    const courseTitle = course
      ? course.getString('title')
      : checkoutConfig
        ? checkoutConfig.getString('product_title')
        : 'Descubra Seu Propósito'
    const classNameStr = courseClass ? courseClass.getString('name') : 'Turma Presencial 2026'

    // Credenciais Padrão Automáticas:
    // Login derivado do nome (ex: janete.henz — sem acentos, minúsculas; se duplicar, sufixo numérico)
    let baseLogin = studentName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s]/g, '')
      .trim()
    const nameParts = baseLogin.split(/\s+/).filter(Boolean)
    let candidateLogin =
      nameParts.length >= 2
        ? `${nameParts[0]}.${nameParts[nameParts.length - 1]}`
        : nameParts[0] || 'aluno'
    let finalLogin = candidateLogin
    let suffixNum = 2
    try {
      while (true) {
        const existing = $app.findRecordsByFilter(
          'student_contracts',
          'student_login = "' + finalLogin + '"',
          '-created',
          1,
          0,
        )
        if (!existing || existing.length === 0) break
        finalLogin = candidateLogin + suffixNum
        suffixNum++
      }
    } catch (_) {}
    const defaultPassword = '12345'

    // Token de assinatura eletrônica (expiração de 7 dias)
    const signToken = $security.randomString(32)
    const signTokenExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

    const contractHtml = `
    <div style="font-family: sans-serif; line-height: 1.6; color: #1e1b4b; padding: 20px;">
      <h2 style="color: #6d28d9; border-bottom: 2px solid #ddd; padding-bottom: 8px;">CONTRATO DE PRESTAÇÃO DE SERVIÇOS EDUCACIONAIS E MATRÍCULA PRESENCIAL</h2>
      <p><strong>NÚMERO DO CONTRATO:</strong> ${contractNumber} | <strong>CÓDIGO DE ASSINATURA:</strong> ${signatureCode}</p>
      <p><strong>CONTRATADA:</strong> COMUNIDADE MUDARCURSO LTDA · Polo Presencial Planner 360</p>
      <p><strong>CONTRATANTE (ALUNO):</strong> ${studentName}</p>
      <p><strong>CPF:</strong> ${cleanCpf} | <strong>RG:</strong> ${studentRg || 'Não informado'}</p>
      <p><strong>E-MAIL:</strong> ${studentEmail} | <strong>WHATSAPP:</strong> ${studentPhone}</p>
      <p><strong>ENDEREÇO:</strong> ${fullAddress || 'Conforme cadastro escolar'}</p>
      <div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:8px;padding:12px;margin:16px 0;">
        <strong style="color:#6d28d9;">Credenciais de Acesso ao Ambiente Virtual (EAD):</strong><br />
        Portal: <a href="${eadUrlVal}">${eadUrlVal}</a><br />
        Login: <strong>${finalLogin}</strong> | Senha Padrão: <strong>${defaultPassword}</strong>
      </div>
      <hr style="border: 0; border-top: 1px solid #eee; margin: 16px 0;" />
      <h3>CLÁUSULA 1ª — DO OBJETO E LOCAL</h3>
      <p>O presente contrato tem como objeto a prestação de serviços educacionais no curso presencial <strong>${courseTitle}</strong>, ministrado na turma <strong>${classNameStr}</strong>, no dia da semana <strong>${attendanceDay}</strong> no horário <strong>${attendanceTime}</strong>, totalizando 2 horas semanais de aulas práticas e teóricas.</p>
      <h3>CLÁUSULA 2ª — DO VALOR E FORMA DE PAGAMENTO</h3>
      <p>Pela prestação dos serviços contratados, o Contratante pagará o valor total de <strong>R$ ${totalAmount.toFixed(2).replace('.', ',')}</strong> através da modalidade <strong>${paymentMethod}</strong>.</p>
      <h3>CLÁUSULA 3ª — DAS GARANTIAS E CERTIFICAÇÃO</h3>
      <p>O aluno terá direito ao certificado de conclusão mediante frequência mínima de 75% e acesso à plataforma de apoio e materiais complementares.</p>
      <p style="margin-top: 24px; font-size: 12px; color: #6b7280;">Documento gerado e autenticado digitalmente em ${new Date().toLocaleString('pt-BR')}. Código de Acesso: ${accessCode}</p>
    </div>
  `

    contract.set('enrollment', enrollment.id)
    contract.set('user', studentUser.id)
    contract.set('contract_number', contractNumber)
    contract.set('signature_code', signatureCode)
    contract.set('student_name', studentName)
    contract.set('student_email', studentEmail)
    contract.set('student_cpf', cleanCpf)
    contract.set('student_phone', studentPhone)
    contract.set('student_rg', studentRg)
    contract.set('student_birthdate', studentBirthdate)
    contract.set('full_address', fullAddress)
    contract.set('course_title', courseTitle)
    contract.set('class_name', classNameStr)
    contract.set('course_type', 'Presencial')
    contract.set('selected_day', attendanceDay)
    contract.set('selected_time', attendanceTime)
    contract.set('payment_method', paymentMethod)
    contract.set('original_amount', originalPrice)
    contract.set('discount_amount', discountAmount + pixDiscount)
    contract.set('total_amount', totalAmount)
    contract.set('ead_url', eadUrlVal)
    contract.set('student_login', finalLogin)
    contract.set('student_password', defaultPassword)
    contract.set('sign_token', signToken)
    contract.set('sign_token_expires_at', signTokenExpires)
    contract.set('terms_accepted', false)
    contract.set('issued_at', new Date().toISOString())
    contract.set('contract_html', contractHtml)
    contract.set('status', 'pendente')

    // 10. Envio do contrato por E-mail e WhatsApp (Donna Simpática / WATI)
    let sentEmail = false
    let sentWhatsApp = false

    // A. E-mail
    try {
      const mailer = $app.newMailClient()
      const emailSubject = `🎓 Confirmação de Matrícula e Contrato: ${courseTitle}`
      const emailBody = `
      Olá, ${studentName}!
      
      Sua matrícula presencial no curso "${courseTitle}" foi processada com sucesso no polo Comunidade MudarCurso.
      
      Turma: ${classNameStr}
      Dia: ${attendanceDay} | Horário: ${attendanceTime}
      Código de Acesso do Aluno: ${accessCode}
      Contrato nº: ${contractNumber}
      Forma de Pagamento: ${paymentMethod} — Total: R$ ${totalAmount.toFixed(2).replace('.', ',')}
      
      Acesse seu painel com seu e-mail: ${studentEmail}
      
      Bons estudos!
      Equipe Comunidade MudarCurso
    `
      mailer.send(
        new Mail({
          from: { address: 'nao-responda@mudarcurso.com.br', name: 'Comunidade MudarCurso' },
          to: [{ address: studentEmail, name: studentName }],
          subject: emailSubject,
          text: emailBody,
          html: contractHtml,
        }),
      )
      sentEmail = true
    } catch (mailErr) {
      console.log('Aviso: envio de e-mail do contrato:', mailErr)
    }

    // B. WhatsApp via WATI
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
          if (!watiUrl.endsWith('/')) watiUrl += '/'
          const cleanPhone = studentPhone.replace(/\D/g, '')
          const normalizedPhone = cleanPhone.startsWith('55') ? cleanPhone : '55' + cleanPhone

          const waText = `Olá, *${studentName}*! 🎉\n\nSua matrícula presencial no curso *${courseTitle}* está confirmada!\n\n📅 *Dia:* ${attendanceDay}\n⏰ *Horário:* ${attendanceTime}\n🔑 *Código do Aluno:* ${accessCode}\n📄 *Contrato:* ${contractNumber}\n\nO contrato completo e as orientações da aula inaugural foram enviados também para seu e-mail (${studentEmail}).\n\nQualquer dúvida, conte com a Donna Simpática na Comunidade MudarCurso!`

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
            sentWhatsApp = true
          }
        }
      } catch (waErr) {
        console.log('Aviso: envio de WhatsApp do contrato:', waErr)
      }
    }

    contract.set('sent_email', sentEmail)
    contract.set('sent_whatsapp', sentWhatsApp)
    $app.save(contract)

    // Lançamento automático no fluxo de caixa se for pago
    try {
      const cashFlowCol = $app.findCollectionByNameOrId('cash_flow')
      if (cashFlowCol) {
        const cfRec = new Record(cashFlowCol)
        cfRec.set('type', 'entrada')
        cfRec.set('category', 'matricula')
        cfRec.set(
          'description',
          'Matrícula Presencial - ' + studentName + ' (' + classNameStr + ')',
        )
        cfRec.set('amount', totalAmount)
        cfRec.set('entry_date', new Date().toISOString())
        cfRec.set('payment_method', paymentMethod === 'GRATIS' ? 'OUTRO' : paymentMethod)
        cfRec.set('status', paymentStatus === 'paga' ? 'realizado' : 'previsto')
        cfRec.set('enrollment', enrollment.id)
        if (asaasPaymentId) cfRec.set('asaas_payment_id', asaasPaymentId)
        cfRec.set(
          'notes',
          'Lançamento gerado via Nova Matrícula Presencial (Contrato: ' + contractNumber + ')',
        )
        $app.save(cfRec)
      }
    } catch (cfErr) {
      console.log('Aviso ao alimentar cash_flow:', cfErr)
    }

    return e.json(200, {
      success: true,
      enrollment_id: enrollment.id,
      contract_id: contract.id,
      contract_number: contractNumber,
      access_code: accessCode,
      payment_status: paymentStatus,
      payment_method: paymentMethod,
      total_amount: totalAmount,
      asaas_payment_id: asaasPaymentId,
      asaas_invoice_url: asaasInvoiceUrl,
      bank_slip_code: bankSlipCode,
      pix_qr_code: pixQrCode,
      pix_copy_paste: pixCopyPaste,
      sent_email: sentEmail,
      sent_whatsapp: sentWhatsApp,
      student: {
        id: studentUser.id,
        name: studentName,
        email: studentEmail,
        cpf: cleanCpf,
        phone: studentPhone,
      },
      class: {
        id: courseClass ? courseClass.id : null,
        name: classNameStr,
        day: attendanceDay,
        time: attendanceTime,
      },
    })
  },
  $apis.requireAuth(),
)
