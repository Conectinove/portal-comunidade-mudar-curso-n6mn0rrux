// Envio de certificado por e-mail (automático ao concluir 100% do curso, ou manual pelo admin).
// Configuração por curso: courses.certificate_delivery = 'auto' (padrão) | 'manual'.
// - POST /backend/v1/certificates/send { user_id, course_id } (admin) — emite (se faltar) e envia o e-mail.
// - POST /backend/v1/certificates/whatsapp { certificate_id } (admin) — envia o link público por WhatsApp
//   via conector WhatsApp da CONTA DO DONO ($connectors.executeAsOwner). Requer app_settings
//   key 'whatsapp_config' = { owner_number, phone_number_id } (Integrações em /configuracoes).
// - GET  /backend/v1/certificates/layout?course_id=... (admin) — layout customizado do curso
// - PUT  /backend/v1/certificates/layout { course_id, custom_layout } (admin) — salva o layout
// - POST /backend/v1/certificates/simulate-completion { user_id, course_id } (admin) — teste seguro:
//   NÃO cria/marca nada; apenas responde SE a emissão automática dispararia para este aluno+curso.
// - GET  /backend/v1/certificates/verify?codigo=... (público) — agora devolve também custom_layout do curso.
// Layout customizado por curso: JSON em courses.custom_layout
//   { primary_color, secondary_color, logo_url, signature_text, title_text, border_style }
// Layout ausente/inválido = visual padrão. E-mail no padrão do notification_dispatcher.js:
// app_settings key 'email_marketing_config' (provider webhook/brevo + apiKey), fallback BREVO_API_KEY.
// REGRA JSVM: NENHUMA função/constante de topo é visível dentro dos callbacks — tudo duplicado inline.
// REGRA JSVM: Collection não tem .set(); Record tem. e.requestInfo() (nunca $apis.requestInfo).

// ---------------------------------------------------------------------------
// ROTA ADMIN: emissão/envio manual por e-mail
// ---------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/certificates/send',
  (e) => {
    const callerRole = (e.auth?.getString('role') || '').trim()
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito — apenas admin master/admin')
    }

    const body = e.requestInfo().body || {}
    const userId = String(body.user_id || '').trim()
    const courseId = String(body.course_id || '').trim()
    if (!userId || !courseId) {
      return e.badRequestError('user_id e course_id são obrigatórios')
    }

    let courseRec = null
    let courseTitle = 'Curso'
    try {
      courseRec = $app.findRecordById('courses', courseId)
      courseTitle = courseRec.getString('title') || courseTitle
    } catch (_) {
      return e.badRequestError('Curso não encontrado')
    }

    let studentName = ''
    let userEmail = ''
    try {
      const u = $app.findRecordById('users', userId)
      studentName = u.getString('name') || ''
      userEmail = u.getString('email') || ''
    } catch (_) {
      return e.badRequestError('Aluno não encontrado')
    }
    if (!userEmail) return e.badRequestError('Aluno sem e-mail cadastrado')

    // 1. Certificado em course_certificates (novo) — cria se faltar
    let cert = null
    let isNew = false
    try {
      cert = $app.findFirstRecordByFilter(
        'course_certificates',
        'user = "' + userId + '" && course = "' + courseId + '" && certificate_type = "curso"',
      )
    } catch (_) {}

    if (!cert) {
      let legacyCode = ''
      try {
        const legacy = $app.findFirstRecordByFilter(
          'certificates',
          'user = "' + userId + '" && course_id = "' + courseId + '"',
        )
        if (legacy) legacyCode = legacy.getString('code') || ''
      } catch (_) {}

      const rand1 = $security.randomString(4).toUpperCase()
      const rand2 = $security.randomString(4).toUpperCase()
      const certCode = legacyCode || 'MUDAR-' + rand1 + '-' + rand2

      try {
        const certCol = $app.findCollectionByNameOrId('course_certificates')
        cert = new Record(certCol)
        cert.set('user', userId)
        cert.set('course', courseId)
        cert.set('code', certCode)
        cert.set('issued_at', new Date().toISOString())
        cert.set('score', 100)
        cert.set('student_name', studentName)
        cert.set('course_title', courseTitle)
        cert.set('instructor_name', courseRec.getString('instructor_name') || '')
        cert.set('track', courseRec.getString('category') || 'Informática')
        cert.set('duration_hours', courseRec.getInt('course_duration_hours') || 10)
        cert.set('certificate_type', 'curso')
        cert.set('metadata', { origem: 'manual_admin' })
        $app.save(cert)
        isNew = true
      } catch (cerr) {
        return e.badRequestError('Falha ao emitir certificado: ' + cerr)
      }

      // Espelho legado (compatibilidade com telas antigas) — não bloqueia
      try {
        const legacyCol = $app.findCollectionByNameOrId('certificates')
        const legacy = new Record(legacyCol)
        legacy.set('user', userId)
        legacy.set('track', courseRec.getString('category') || 'Informática')
        legacy.set('user_name', studentName)
        legacy.set('student_name', studentName)
        legacy.set('course_title', courseTitle)
        legacy.set('course_id', courseId)
        legacy.set('duration_hours', courseRec.getInt('course_duration_hours') || 10)
        legacy.set('issued_at', new Date().toISOString())
        legacy.set('code', certCode)
        legacy.set('grade_percent', 100)
        $app.save(legacy)
      } catch (lerr) {
        console.warn('[cert-send] Aviso ao espelhar em certificates:', lerr)
      }

      try {
        const notif = new Record($app.findCollectionByNameOrId('notifications'))
        notif.set('user', userId)
        notif.set('title', '🏆 Certificado desbloqueado!')
        notif.set(
          'body',
          'Parabéns! Seu certificado oficial do curso "' +
            courseTitle +
            '" (' +
            certCode +
            ') foi emitido e está disponível em Meus Certificados!',
        )
        notif.set('read', false)
        $app.save(notif)
      } catch (nerr) {
        console.warn('[cert-send] Aviso na notificação in-app:', nerr)
      }
    }

    // 2. E-mail — rota admin é ação EXPLÍCITA do admin: sempre (re)envia.
    let emailSent = false
    let emailError = ''
    {
      // Preferências do aluno (não bloqueia)
      let emailAllowed = true
      try {
        const prefs = $app.findFirstRecordByFilter(
          'user_notification_prefs',
          'user = "' + userId + '"',
        )
        if (
          prefs &&
          (prefs.getBool('channel_email') === false ||
            prefs.getBool('notify_certificate_issued') === false)
        ) {
          emailAllowed = false
        }
      } catch (_) {}

      if (!emailAllowed) {
        emailError = 'aluno_optou_por_nao_receber_emails'
      } else {
        const certCode = cert.getString('code') || cert.id
        const siteUrl =
          ($os.getenv('SITE_URL') || '').trim() || 'https://comunidade.mudarcurso.com.br'
        const certUrl = siteUrl + '/verificar-certificado?codigo=' + encodeURIComponent(certCode)
        const subject = '🎓 Seu certificado está pronto: ' + courseTitle
        const html =
          '<div style="font-family:sans-serif;padding:20px;color:#1e1b4b;">' +
          '<h2>Parabéns' +
          (studentName ? ', ' + studentName : '') +
          '! 🎉</h2>' +
          '<p>Você concluiu 100% do curso <strong>' +
          courseTitle +
          '</strong>.</p>' +
          '<p>• Código de verificação: <strong>' +
          certCode +
          '</strong></p>' +
          '<div style="text-align:center;margin:24px 0 10px;"><a href="' +
          certUrl +
          '" style="background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#ffffff;font-weight:bold;text-decoration:none;padding:12px 26px;border-radius:9999px;display:inline-block;font-size:14px;">Ver meu certificado</a></div>' +
          '<p style="font-size:12px;color:#6b7280;">Portal Comunidade MudarCurso</p></div>'

        // Envio Brevo INLINE (padrão notification_dispatcher.js) — topo não é visível no JSVM
        try {
          let provider = 'brevo'
          let apiKey = ($os.getenv('BREVO_API_KEY') || '').trim()
          try {
            const cfgRec = $app.findFirstRecordByData(
              'app_settings',
              'key',
              'email_marketing_config',
            )
            if (cfgRec && cfgRec.getString('value_text')) {
              const cfg = JSON.parse(cfgRec.getString('value_text'))
              if (cfg.provider) provider = String(cfg.provider)
              if (cfg.apiKey) apiKey = String(cfg.apiKey)
            }
          } catch (_) {}
          if (provider === 'brevo' && apiKey) {
            const res = $http.send({
              url: 'https://api.brevo.com/v3/smtp/email',
              method: 'POST',
              headers: {
                'api-key': apiKey,
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify({
                sender: { name: 'Comunidade MudarCurso', email: 'contato@mudarcurso.com.br' },
                to: [{ email: userEmail, name: studentName }],
                subject: subject,
                htmlContent: html,
              }),
              timeout: 12,
            })
            emailSent = res.statusCode >= 200 && res.statusCode < 300
            if (!emailSent) emailError = 'Brevo retornou status ' + res.statusCode
          } else {
            emailError =
              'E-mail não configurado (email_marketing_config sem provider/apiKey brevo).'
          }
        } catch (eErr) {
          emailError = String(eErr)
        }

        if (emailSent) {
          try {
            cert.set('emailed_at', new Date().toISOString())
            $app.save(cert)
          } catch (mErr) {
            console.warn('[cert-send] Aviso ao marcar emailed_at:', mErr)
          }
        }

        // Log em notification_logs (não bloqueia)
        try {
          const logCol = $app.findCollectionByNameOrId('notification_logs')
          const logRec = new Record(logCol)
          logRec.set('user', userId)
          logRec.set('channel', 'email')
          logRec.set('event_type', 'notify_certificate_issued')
          logRec.set('status', emailSent ? 'success' : 'failed')
          logRec.set('title', subject)
          logRec.set('message', emailSent ? 'Enviado' : emailError)
          logRec.set('metadata', {
            origem: isNew ? 'manual_admin_novo' : 'manual_admin',
          })
          $app.save(logRec)
        } catch (logErr) {
          console.warn('[cert-send] Aviso ao gravar notification_logs:', logErr)
        }
      }
    }

    if (emailError && !emailSent) {
      return e.json(200, {
        success: true,
        email_sent: false,
        email_error: emailError,
        certificate_id: cert.id,
        code: cert.getString('code'),
        new_certificate: isNew,
      })
    }
    return e.json(200, {
      success: true,
      email_sent: emailSent,
      email: userEmail,
      certificate_id: cert.id,
      code: cert.getString('code'),
      new_certificate: isNew,
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// ROTA ADMIN: envio do link público por WhatsApp (conector da conta do DONO)
// ---------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/certificates/whatsapp',
  (e) => {
    const callerRole = (e.auth?.getString('role') || '').trim()
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito — apenas admin master/admin')
    }

    const body = e.requestInfo().body || {}
    const certId = String(body.certificate_id || '').trim()
    const manualPhone = String(body.phone || '').trim()
    if (!certId) return e.badRequestError('certificate_id é obrigatório')

    // WhatsApp do DONO configurado? (Integrações → whatsapp_config em app_settings)
    let waConfig = null
    try {
      const settingRec = $app.findFirstRecordByData('app_settings', 'key', 'whatsapp_config')
      if (settingRec && settingRec.getString('value_text')) {
        waConfig = JSON.parse(settingRec.getString('value_text'))
      }
    } catch (_) {}
    const phoneId = waConfig && waConfig.phone_number_id ? String(waConfig.phone_number_id) : ''
    if (!phoneId) {
      return e.json(200, {
        success: false,
        error: 'not_configured',
        message:
          'WhatsApp do owner não configurado. Configure em /configuracoes → Integrações (whatsapp_config com phone_number_id).',
      })
    }

    let cert = null
    try {
      cert = $app.findRecordById('course_certificates', certId)
    } catch (_) {}
    if (!cert) {
      return e.badRequestError('Certificado não encontrado')
    }

    const userId = cert.getString('user') || ''
    const certCode = cert.getString('code') || ''
    const courseTitle = cert.getString('course_title') || 'Curso'

    // Número do ALUNO: users.whatsapp (campo de texto); sem número → aviso claro
    let studentPhone = manualPhone
    if (!studentPhone && userId) {
      try {
        const u = $app.findRecordById('users', userId)
        studentPhone = (u.getString('whatsapp') || '').trim()
      } catch (_) {}
    }
    if (!studentPhone) {
      return e.json(200, {
        success: false,
        error: 'student_phone_missing',
        message:
          'O aluno não tem número de WhatsApp cadastrado. Peça ao aluno para atualizar o telefone em Perfil, ou informe o número no corpo da requisição (campo "phone").',
      })
    }
    studentPhone = studentPhone.replace(/\D/g, '')

    const siteUrl = ($os.getenv('SITE_URL') || '').trim() || 'https://comunidade.mudarcurso.com.br'
    const certUrl = siteUrl + '/verificar-certificado?codigo=' + encodeURIComponent(certCode)
    const studentName = cert.getString('student_name') || 'Aluno(a)'
    const text =
      '🎓 Parabéns, ' +
      studentName +
      '! Você concluiu o curso "' +
      courseTitle +
      '" e seu certificado está pronto.' +
      '\n\nCódigo de verificação: ' +
      certCode +
      '\nVerifique/veja aqui: ' +
      certUrl

    try {
      const res = $connectors.executeAsOwner('WHATSAPP_SEND_MESSAGE', {
        text: text,
        to_number: studentPhone,
        phone_number_id: phoneId,
      })
      let ok = false
      try {
        ok = !!(res && res.successful)
      } catch (_) {}
      if (!ok) {
        let detail = ''
        try {
          detail = JSON.stringify(res && res.error ? res.error : res)
        } catch (_) {}
        return e.json(200, {
          success: false,
          error: 'connector_error',
          message:
            'O conector WhatsApp não confirmou o envio.' + (detail ? ' Detalhe: ' + detail : ''),
        })
      }

      // Marca enviado por WhatsApp (não bloqueia)
      try {
        cert.set('whatsapp_sent_at', new Date().toISOString())
        $app.save(cert)
      } catch (mErr) {
        console.warn('[cert-wa] Aviso ao marcar whatsapp_sent_at:', mErr)
      }
      // Log (não bloqueia)
      try {
        const logCol = $app.findCollectionByNameOrId('notification_logs')
        const logRec = new Record(logCol)
        logRec.set('user', userId)
        logRec.set('channel', 'whatsapp')
        logRec.set('event_type', 'notify_certificate_issued')
        logRec.set('status', 'success')
        logRec.set('title', 'Certificado ' + certCode + ' enviado por WhatsApp')
        logRec.set('message', 'Enviado para ' + studentPhone)
        logRec.set('metadata', { via: 'owner_connector', phone_number_id: phoneId })
        $app.save(logRec)
      } catch (logErr) {
        console.warn('[cert-wa] Aviso ao gravar notification_logs:', logErr)
      }

      return e.json(200, {
        success: true,
        code: certCode,
        to: studentPhone,
        message: 'Link do certificado enviado por WhatsApp para ' + studentPhone + '.',
      })
    } catch (wErr) {
      return e.json(200, {
        success: false,
        error: 'connector_exception',
        message: 'Falha ao enviar pelo WhatsApp: ' + String(wErr),
      })
    }
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// ROTA ADMIN: layout customizado do certificado por curso (GET/PUT)
// ---------------------------------------------------------------------------
routerAdd(
  'GET',
  '/backend/v1/certificates/layout',
  (e) => {
    const callerRole = (e.auth?.getString('role') || '').trim()
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito — apenas admin master/admin')
    }
    const q = e.requestInfo().query || {}
    const courseId = String(q.course_id || '').trim()
    if (!courseId) return e.badRequestError('course_id é obrigatório')

    let courseRec = null
    try {
      courseRec = $app.findRecordById('courses', courseId)
    } catch (_) {
      return e.badRequestError('Curso não encontrado')
    }

    let layout = null
    try {
      const raw = courseRec.getString('custom_layout') || ''
      if (raw) layout = JSON.parse(raw)
    } catch (_) {
      layout = null
    }
    return e.json(200, { success: true, course_id: courseId, custom_layout: layout })
  },
  $apis.requireAuth(),
)

routerAdd(
  'PUT',
  '/backend/v1/certificates/layout',
  (e) => {
    const callerRole = (e.auth?.getString('role') || '').trim()
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito — apenas admin master/admin')
    }
    const body = e.requestInfo().body || {}
    const courseId = String(body.course_id || '').trim()
    const rawLayout = body.custom_layout
    if (!courseId) return e.badRequestError('course_id é obrigatório')
    if (rawLayout !== null && typeof rawLayout !== 'object') {
      return e.badRequestError('custom_layout deve ser um objeto JSON ou null')
    }

    let courseRec = null
    try {
      courseRec = $app.findRecordById('courses', courseId)
    } catch (_) {
      return e.badRequestError('Curso não encontrado')
    }

    try {
      courseRec.set('custom_layout', rawLayout || null)
      $app.save(courseRec)
    } catch (sErr) {
      return e.badRequestError('Falha ao salvar o layout: ' + sErr)
    }
    return e.json(200, {
      success: true,
      course_id: courseId,
      custom_layout: rawLayout || null,
      message: 'Layout do certificado salvo para o curso.',
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// ROTA ADMIN: simulação segura de conclusão (teste da emissão automática).
// NÃO marca aula como concluída nem cria nada — apenas DISSERIA se dispararia.
// ---------------------------------------------------------------------------
routerAdd(
  'POST',
  '/backend/v1/certificates/simulate-completion',
  (e) => {
    const callerRole = (e.auth?.getString('role') || '').trim()
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito — apenas admin master/admin')
    }
    const body = e.requestInfo().body || {}
    const userId = String(body.user_id || '').trim()
    const courseId = String(body.course_id || '').trim()
    if (!userId || !courseId) {
      return e.badRequestError('user_id e course_id são obrigatórios')
    }

    let deliveryMode = 'auto'
    try {
      const courseRec = $app.findRecordById('courses', courseId)
      deliveryMode = courseRec.getString('certificate_delivery') || 'auto'
    } catch (_) {
      return e.badRequestError('Curso não encontrado')
    }

    let existingCert = false
    try {
      const found = $app.findFirstRecordByFilter(
        'course_certificates',
        'user = "' + userId + '" && course = "' + courseId + '" && certificate_type = "curso"',
      )
      existingCert = !!found
    } catch (_) {}

    let totalLessons = 0
    let completedCount = 0
    try {
      const allLessons = $app.findRecordsByFilter(
        'classroom_lessons',
        'published = true && course_id = "' + courseId + '"',
        'order',
        0,
        0,
      )
      totalLessons = allLessons.length
      for (let i = 0; i < allLessons.length; i++) {
        const prog = $app.findRecordsByFilter(
          'lesson_progress',
          'user = "' + userId + '" && lesson = "' + allLessons[i].id + '" && status = "concluida"',
          'created',
          1,
          0,
        )
        if (prog.length > 0) completedCount++
      }
    } catch (_) {}

    const willTrigger =
      deliveryMode === 'auto' && !existingCert && totalLessons > 0 && completedCount >= totalLessons
    return e.json(200, {
      success: true,
      simulation_only: true,
      will_trigger: willTrigger,
      delivery_mode: deliveryMode,
      already_issued: existingCert,
      total_lessons: totalLessons,
      completed_lessons: completedCount,
      message: willTrigger
        ? 'Na próxima conclusão de aula (ou re-conclusão de qualquer aula), o certificado seria emitido automaticamente.'
        : 'A emissão automática NÃO dispararia ainda — veja os campos acima (modo, certificado existente, progresso).',
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// ROTA PÚBLICA: verificação de autenticidade por código (sem autenticação).
// GET /backend/v1/certificates/verify?codigo=MUDAR-XXXX-XXXX
// Retorna APENAS campos públicos + layout customizado do curso (se houver).
// ---------------------------------------------------------------------------
routerAdd('GET', '/backend/v1/certificates/verify', (e) => {
  const q = e.requestInfo().query || {}
  const rawCode = String(q.codigo || q.code || '')
    .trim()
    .toUpperCase()
  // Sanitiza: só letras, números e traço (protege o filtro)
  const code = rawCode.replace(/[^A-Za-z0-9\-]/g, '')
  if (!code) {
    return e.badRequestError('Informe o código do certificado')
  }

  // 1. Coleção oficial course_certificates; 2. fallback na legada certificates
  let cert = null
  let isFromOfficial = true
  try {
    cert = $app.findFirstRecordByFilter('course_certificates', 'code = "' + code + '"')
  } catch (_) {}
  if (!cert) {
    isFromOfficial = false
    try {
      cert = $app.findFirstRecordByFilter('certificates', 'code = "' + code + '"')
    } catch (_) {}
  }

  if (!cert) {
    return e.json(404, {
      found: false,
      code: code,
      message:
        'Certificado não encontrado. Confira o código digitado (formato MUDAR-XXXX-XXXX) ou contate o suporte.',
    })
  }

  const studentName = cert.getString('student_name') || cert.getString('user_name') || 'Aluno'
  const courseTitle = cert.getString('course_title') || 'Curso Profissional'
  const issuedAt = cert.getString('issued_at') || cert.getString('created') || ''
  const instructorName = cert.getString('instructor_name') || ''
  const track = cert.getString('track') || ''
  let durationHours = 10
  try {
    durationHours = cert.getInt('duration_hours') || 10
  } catch (_) {}

  // Layout customizado do curso (apenas quando o certificado veio da coleção oficial
  // e o curso ainda existe). Fallback = visual padrão no frontend.
  let customLayout = null
  if (isFromOfficial) {
    try {
      const courseId = cert.getString('course') || ''
      if (courseId) {
        const courseRec = $app.findRecordById('courses', courseId)
        const raw = courseRec.getString('custom_layout') || ''
        if (raw) customLayout = JSON.parse(raw)
      }
    } catch (_) {
      customLayout = null
    }
  }

  return e.json(200, {
    found: true,
    code: code,
    student_name: studentName,
    course_title: courseTitle,
    issued_at: issuedAt,
    instructor_name: instructorName,
    track: track,
    duration_hours: durationHours,
    custom_layout: customLayout,
    portal: 'Portal Comunidade MudarCurso',
  })
})
