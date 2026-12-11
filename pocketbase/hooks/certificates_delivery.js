// Envio de certificado por e-mail (automático ao concluir 100% do curso, ou manual pelo admin).
// Configuração por curso: courses.certificate_delivery = 'auto' (padrão) | 'manual'.
// - POST /backend/v1/certificates/send { user_id, course_id } (admin) — emite (se faltar) e envia o e-mail.
// Hooks automáticos em lesson_progress (create/update, status='concluida').
// E-mail no padrão do notification_dispatcher.js: app_settings key 'email_marketing_config'
// (provider webhook/brevo + apiKey), fallback env BREVO_API_KEY; registra em notification_logs.
// REGRA JSVM: NENHUMA função/constante de topo é visível dentro dos callbacks — tudo duplicado inline.
// REGRA JSVM: Collection não tem .set(); Record tem. e.requestInfo() (nunca $apis.requestInfo).

// ---------------------------------------------------------------------------
// ROTA ADMIN: emissão/envio manual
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
    //    A idempotência do AUTOMÁTICO fica no hook de conclusão de aula (este arquivo),
    //    que só dispara quando não existe certificado. Aqui o admin decide reenviar.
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
        // Config do provedor (padrão notification_dispatcher)
        let emailConfig = null
        try {
          const settingRec = $app.findFirstRecordByData(
            'app_settings',
            'key',
            'email_marketing_config',
          )
          if (settingRec && settingRec.getString('value_text')) {
            emailConfig = JSON.parse(settingRec.getString('value_text'))
          }
        } catch (_) {}
        if (!emailConfig) {
          emailConfig = {
            provider: 'webhook',
            apiKey: $os.getenv('BREVO_API_KEY') || '',
            webhookUrl: $os.getenv('EMAIL_MARKETING_WEBHOOK_URL') || '',
          }
        }
        const provider = (emailConfig.provider || 'webhook').toLowerCase().trim()
        const apiKey = emailConfig.apiKey || ''
        const webhookUrl = emailConfig.webhookUrl || ''
        const certCode = cert.getString('code') || cert.id
        const siteUrl =
          ($os.getenv('SITE_URL') || '').trim() || 'https://comunidade.mudarcurso.com.br'
        const certUrl = siteUrl + '/comunidade/certificados'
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

        try {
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
          } else if (webhookUrl) {
            const res = $http.send({
              url: webhookUrl,
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                event: 'notify_certificate_issued',
                title: subject,
                message: 'Certificado ' + certCode + ' do curso ' + courseTitle,
                contact: { email: userEmail, name: studentName },
                portal: 'MudarCurso',
                timestamp: new Date().toISOString(),
              }),
              timeout: 10,
            })
            emailSent = res.statusCode >= 200 && res.statusCode < 400
            if (!emailSent) emailError = 'Webhook retornou HTTP ' + res.statusCode
          } else {
            emailError = 'Provedor de e-mail sem credenciais configuradas'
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
          logRec.set('message', emailSent ? 'Enviado via ' + provider : emailError)
          logRec.set('metadata', {
            provider: provider,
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
// AUTOMÁTICO: ao concluir aula (lesson_progress status='concluida'), se o aluno
// atinge 100% das aulas publicadas do curso:
//  - modo 'auto' (padrão): cria course_certificates (type 'curso') + espelho
//    legado + e-mail Brevo + notificação.
//  - modo 'manual': NÃO emite nada automaticamente.
// ---------------------------------------------------------------------------
try {
  const onLessonCompleted = (e) => {
    try {
      const rec = e.record
      if (!rec || rec.getString('status') !== 'concluida') {
        e.next()
        return
      }
      const userId = rec.getString('user')
      const lessonId = rec.getString('lesson')
      if (!userId || !lessonId) {
        e.next()
        return
      }

      let courseId = ''
      let lessonTrack = 'Informática'
      try {
        const l = $app.findRecordById('classroom_lessons', lessonId)
        if (l) {
          courseId = l.getString('course_id') || ''
          if (l.getString('track')) lessonTrack = l.getString('track')
        }
      } catch (_) {}
      if (!courseId) {
        e.next()
        return
      }

      // Modo de entrega do curso ('auto' padrão | 'manual')
      let deliveryMode = 'auto'
      try {
        const courseRec = $app.findRecordById('courses', courseId)
        deliveryMode = courseRec.getString('certificate_delivery') || 'auto'
      } catch (_) {}
      if (deliveryMode !== 'auto') {
        // Manual: o admin emite pela rota /backend/v1/certificates/send
        e.next()
        return
      }

      // 100% das aulas publicadas concluídas? (mesmo critério do classroom_progress.js)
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
        if (totalLessons > 0) {
          for (let i = 0; i < allLessons.length; i++) {
            const prog = $app.findRecordsByFilter(
              'lesson_progress',
              'user = "' +
                userId +
                '" && lesson = "' +
                allLessons[i].id +
                '" && status = "concluida"',
              'created',
              1,
              0,
            )
            if (prog.length > 0) completedCount++
          }
        }
      } catch (_) {}
      if (totalLessons <= 0 || completedCount < totalLessons) {
        e.next()
        return
      }

      // Já existe certificado deste curso para o aluno? (novo OU legado)
      let existingCert = null
      try {
        existingCert = $app.findFirstRecordByFilter(
          'course_certificates',
          'user = "' + userId + '" && course = "' + courseId + '" && certificate_type = "curso"',
        )
      } catch (_) {}
      let legacyCert = null
      try {
        legacyCert = $app.findFirstRecordByFilter(
          'certificates',
          'user = "' + userId + '" && course_id = "' + courseId + '"',
        )
      } catch (_) {}
      if (existingCert) {
        // Já emitido (pelos hooks anteriores): nada a fazer — nunca duplica
        e.next()
        return
      }

      // Dados do aluno/curso
      let studentName = ''
      let userEmail = ''
      try {
        const u = $app.findRecordById('users', userId)
        studentName = u.getString('name') || ''
        userEmail = u.getString('email') || ''
      } catch (_) {}
      let courseTitle = 'Curso'
      let courseDuration = 10
      let courseCategory = lessonTrack
      let instructorName = ''
      try {
        const courseRec = $app.findRecordById('courses', courseId)
        courseTitle = courseRec.getString('title') || courseTitle
        courseDuration = courseRec.getInt('course_duration_hours') || 10
        if (courseRec.getString('category')) courseCategory = courseRec.getString('category')
        instructorName = courseRec.getString('instructor_name') || ''
      } catch (_) {}

      const legacyCode = legacyCert ? legacyCert.getString('code') || '' : ''
      const rand1 = $security.randomString(4).toUpperCase()
      const rand2 = $security.randomString(4).toUpperCase()
      const certCode = legacyCode || 'MUDAR-' + rand1 + '-' + rand2
      const issuedAt = new Date().toISOString()

      // 1. Cria na coleção oficial course_certificates
      let newCert = null
      try {
        const certCol = $app.findCollectionByNameOrId('course_certificates')
        newCert = new Record(certCol)
        newCert.set('user', userId)
        newCert.set('course', courseId)
        newCert.set('code', certCode)
        newCert.set('issued_at', issuedAt)
        newCert.set('score', 100)
        newCert.set('student_name', studentName)
        newCert.set('course_title', courseTitle)
        newCert.set('instructor_name', instructorName)
        newCert.set('track', courseCategory)
        newCert.set('duration_hours', courseDuration)
        newCert.set('certificate_type', 'curso')
        newCert.set('metadata', { origem: 'auto_100pct', lessons_count: totalLessons })
        $app.save(newCert)
      } catch (cerr) {
        console.warn('[cert-auto] Falha ao criar course_certificates:', cerr)
      }
      if (!newCert) {
        e.next()
        return
      }

      // 2. Espelho legado (compatibilidade com telas antigas) — não bloqueia
      if (!legacyCert) {
        try {
          const legacyCol = $app.findCollectionByNameOrId('certificates')
          const legacy = new Record(legacyCol)
          legacy.set('user', userId)
          legacy.set('track', courseCategory)
          legacy.set('user_name', studentName)
          legacy.set('student_name', studentName)
          legacy.set('course_title', courseTitle)
          legacy.set('course_id', courseId)
          legacy.set('duration_hours', courseDuration)
          legacy.set('lessons_count', totalLessons)
          legacy.set('issued_at', issuedAt)
          legacy.set('code', certCode)
          legacy.set('grade_percent', 100)
          $app.save(legacy)
        } catch (lerr) {
          console.warn('[cert-auto] Aviso ao espelhar em certificates:', lerr)
        }
      }

      // 3. Notificação in-app (sino)
      try {
        const notif = new Record($app.findCollectionByNameOrId('notifications'))
        notif.set('user', userId)
        notif.set('title', '🏆 Certificado desbloqueado!')
        notif.set(
          'body',
          'Parabéns! Você concluiu 100% do curso "' +
            courseTitle +
            '". Seu certificado oficial (' +
            certCode +
            ') foi emitido e está disponível em Meus Certificados!',
        )
        notif.set('read', false)
        $app.save(notif)
      } catch (nerr) {
        console.warn('[cert-auto] Aviso na notificação in-app:', nerr)
      }

      // 4. E-mail no padrão Brevo do notification_dispatcher (não bloqueia)
      try {
        // Preferências do aluno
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

        if (emailAllowed && userEmail) {
          let emailConfig = null
          try {
            const settingRec = $app.findFirstRecordByData(
              'app_settings',
              'key',
              'email_marketing_config',
            )
            if (settingRec && settingRec.getString('value_text')) {
              emailConfig = JSON.parse(settingRec.getString('value_text'))
            }
          } catch (_) {}
          if (!emailConfig) {
            emailConfig = {
              provider: 'webhook',
              apiKey: $os.getenv('BREVO_API_KEY') || '',
              webhookUrl: $os.getenv('EMAIL_MARKETING_WEBHOOK_URL') || '',
            }
          }
          const provider = (emailConfig.provider || 'webhook').toLowerCase().trim()
          const apiKey = emailConfig.apiKey || ''
          const webhookUrl = emailConfig.webhookUrl || ''
          const siteUrl =
            ($os.getenv('SITE_URL') || '').trim() || 'https://comunidade.mudarcurso.com.br'
          const certUrl = siteUrl + '/comunidade/certificados'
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

          let emailSent = false
          let emailError = ''
          try {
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
            } else if (webhookUrl) {
              const res = $http.send({
                url: webhookUrl,
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  event: 'notify_certificate_issued',
                  title: subject,
                  message: 'Certificado ' + certCode + ' do curso ' + courseTitle,
                  contact: { email: userEmail, name: studentName },
                  portal: 'MudarCurso',
                  timestamp: new Date().toISOString(),
                }),
                timeout: 10,
              })
              emailSent = res.statusCode >= 200 && res.statusCode < 400
              if (!emailSent) emailError = 'Webhook retornou HTTP ' + res.statusCode
            } else {
              emailError = 'Provedor de e-mail sem credenciais configuradas'
            }
          } catch (eErr) {
            emailError = String(eErr)
          }

          if (emailSent) {
            try {
              newCert.set('emailed_at', new Date().toISOString())
              $app.save(newCert)
            } catch (mErr) {
              console.warn('[cert-auto] Aviso ao marcar emailed_at:', mErr)
            }
            console.log('[cert-auto] e-mail enviado (' + provider + ') para', userEmail)
          } else {
            console.warn('[cert-auto] e-mail NÃO enviado:', emailError)
          }

          // Log em notification_logs
          try {
            const logCol = $app.findCollectionByNameOrId('notification_logs')
            const logRec = new Record(logCol)
            logRec.set('user', userId)
            logRec.set('channel', 'email')
            logRec.set('event_type', 'notify_certificate_issued')
            logRec.set('status', emailSent ? 'success' : 'failed')
            logRec.set('title', subject)
            logRec.set('message', emailSent ? 'Enviado via ' + provider : emailError)
            logRec.set('metadata', { provider: provider, origem: 'auto_100pct' })
            $app.save(logRec)
          } catch (logErr) {
            console.warn('[cert-auto] Aviso ao gravar notification_logs:', logErr)
          }
        }
      } catch (mailBlockErr) {
        console.warn('[cert-auto] Aviso no bloco de e-mail:', mailBlockErr)
      }
    } catch (err) {
      console.warn('[cert-auto] Erro no hook de conclusão de aula:', err)
    } finally {
      e.next()
    }
  }

  try {
    onRecordAfterCreateSuccess(onLessonCompleted, 'lesson_progress')
  } catch (regErr) {
    console.warn('[cert-auto] erro ao registrar hook lesson_progress create:', regErr)
  }
  try {
    onRecordAfterUpdateSuccess(onLessonCompleted, 'lesson_progress')
  } catch (regErr2) {
    console.warn('[cert-auto] erro ao registrar hook lesson_progress update:', regErr2)
  }
} catch (hookBindErr) {
  console.warn('[cert-auto] erro ao montar hooks de certificado:', hookBindErr)
}

// ---------------------------------------------------------------------------
// ROTA PÚBLICA: verificação de autenticidade por código (sem autenticação).
// GET /backend/v1/certificates/verify?codigo=MUDAR-XXXX-XXXX
// Retorna APENAS campos públicos — nunca e-mail ou id de usuário.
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
  try {
    cert = $app.findFirstRecordByFilter('course_certificates', 'code = "' + code + '"')
  } catch (_) {}
  if (!cert) {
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

  return e.json(200, {
    found: true,
    code: code,
    student_name: studentName,
    course_title: courseTitle,
    issued_at: issuedAt,
    instructor_name: instructorName,
    track: track,
    duration_hours: durationHours,
    portal: 'Portal Comunidade MudarCurso',
  })
})
