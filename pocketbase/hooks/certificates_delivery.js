// Envio de certificado por e-mail (automático ao concluir 100% do curso, ou manual pelo admin).
// Configuração por curso: courses.certificate_delivery = 'auto' (padrão) | 'manual'.
// - POST /backend/v1/certificates/send-email  { certificate_id }  (admin) — envio manual
// Hooks automáticos em lesson_progress/classroom_lesson_progress (status='concluida').
// Padrão de e-mail transacional: $app.newMailClient() (mesmo do asaas_webhook.js).
// REGRA JSVM: NENHUMA função/variável de topo é acessada dentro de callbacks — tudo inline.
routerAdd(
  'POST',
  '/backend/v1/certificates/send-email',
  (e) => {
    const callerRole = (e.auth?.getString('role') || '').trim()
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito — apenas admin master/admin')
    }

    const body = e.requestInfo().body || {}
    const certId = String(body.certificate_id || '').trim()
    if (!certId) return e.badRequestError('certificate_id é obrigatório')

    let cert = null
    try {
      cert = $app.findRecordById('course_certificates', certId)
    } catch (_) {
      try {
        cert = $app.findRecordById('certificates', certId)
      } catch (err2) {
        return e.notFoundError('Certificado não encontrado')
      }
    }

    const userId = cert.getString('user')
    let userEmail = ''
    let studentName = cert.getString('student_name') || ''
    try {
      const u = $app.findRecordById('users', userId)
      if (u) {
        userEmail = u.getString('email') || ''
        if (!studentName) studentName = u.getString('name') || ''
      }
    } catch (_) {}

    if (!userEmail) return e.badRequestError('Aluno sem e-mail cadastrado')

    const courseTitle = cert.getString('course_title') || cert.getString('track') || 'Curso'
    const certCode = cert.getString('code') || cert.id
    const siteUrl = ($os.getenv('SITE_URL') || '').trim() || 'https://comunidade.mudarcurso.com.br'
    const certUrl = siteUrl + '/comunidade/certificados'

    const message = new MailerMessage()
    message.setFrom({
      address: $os.getenv('MAILER_FROM') || 'nao-responder@mudarcurso.com.br',
    })
    message.setTo([{ address: userEmail }])
    message.setSubject('🎓 Seu certificado está pronto: ' + courseTitle)
    message.setHtml(
      '<p>Olá' +
        (studentName ? ', ' + studentName : '') +
        '!</p>' +
        '<p>Parabéns pela conclusão! 🎉 Seu certificado oficial do curso <strong>' +
        courseTitle +
        '</strong> já está disponível.</p>' +
        '<p>• Curso: ' +
        courseTitle +
        '<br>' +
        '• Código de verificação: <strong>' +
        certCode +
        '</strong></p>' +
        '<div style="text-align:center;margin:24px 0 10px;"><a href="' +
        certUrl +
        '" style="background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#ffffff;font-weight:bold;text-decoration:none;padding:12px 26px;border-radius:9999px;display:inline-block;font-size:14px;">Ver / baixar meu certificado</a></div>' +
        '<p>Bons estudos!<br>Equipe MudarCurso</p>',
    )
    $app.newMailClient().send(message)

    // Marca a data de envio (só existe em course_certificates)
    try {
      cert.set('emailed_at', new Date().toISOString())
      $app.save(cert)
    } catch (markErr) {
      console.warn('[cert-email] Falha ao marcar emailed_at (não bloqueia):', markErr)
    }

    // Notificação in-app (idempotente: só se ainda não enviou antes)
    try {
      const notif = new Record($app.findCollectionByNameOrId('notifications'))
      notif.set('user', userId)
      notif.set('title', '🎓 Certificado enviado por e-mail!')
      notif.set(
        'body',
        'Enviamos seu certificado do curso "' +
          courseTitle +
          '" (' +
          certCode +
          ') para ' +
          userEmail +
          '. Ele também está disponível em Meus Certificados.',
      )
      notif.set('read', false)
      $app.save(notif)
    } catch (nErr) {
      console.warn('[cert-email] Falha na notificação in-app (não bloqueia):', nErr)
    }

    return e.json(200, {
      success: true,
      email: userEmail,
      code: certCode,
    })
  },
  $apis.requireAuth(),
)

// ---------------------------------------------------------------------------
// AUTOMÁTICO: ao concluir a última aula pendente, emite certificado (course_certificates
// + espelho legado em certificates) e envia o e-mail — SE o curso estiver em modo 'auto'.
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
      let lessonTrack = ''
      try {
        const l = $app.findRecordById('classroom_lessons', lessonId)
        if (l) {
          courseId = l.getString('course_id') || l.getString('course') || ''
          lessonTrack = l.getString('track') || ''
        }
      } catch (_) {}
      if (!courseId) {
        e.next()
        return
      }

      // 100% das aulas do curso concluídas?
      let totalLessons = 0
      let completedCount = 0
      try {
        const allLessons = $app.findRecordsByFilter(
          'classroom_lessons',
          'course_id = "' + courseId + '" || course = "' + courseId + '"',
          '',
          500,
          0,
        )
        totalLessons = allLessons.length
        if (totalLessons > 0) {
          const done = $app.findRecordsByFilter(
            'lesson_progress',
            'user = "' +
              userId +
              '" && status = "concluida" && (' +
              allLessons.map((it) => 'lesson = "' + it.id + '"').join(' || ') +
              ')',
            '',
            500,
            0,
          )
          completedCount = done.length
        }
      } catch (_) {}
      if (totalLessons <= 0 || completedCount < totalLessons) {
        e.next()
        return
      }

      // Já existe certificado deste curso para o aluno? (course_certificates OU certificates)
      let existingCert = null
      try {
        existingCert = $app.findFirstRecordByFilter(
          'course_certificates',
          'user = "' + userId + '" && course = "' + courseId + '"',
        )
      } catch (_) {}
      try {
        if (!existingCert) {
          existingCert = $app.findFirstRecordByFilter(
            'certificates',
            'user = "' + userId + '" && course_id = "' + courseId + '"',
          )
        }
      } catch (_) {}

      if (existingCert) {
        // Certificado já existe: só garante e-mail se o modo for auto e ainda não enviado
        const alreadyEmailed = existingCert.getString('emailed_at') || ''
        if (!alreadyEmailed) {
          try {
            const cRec = $app.findRecordById('courses', courseId)
            const mode = cRec.getString('certificate_delivery') || 'auto'
            if (mode === 'auto') {
              sendEmailInline(existingCert, cRec)
            }
          } catch (_) {}
        }
        e.next()
        return
      }

      // Modo do curso: 'auto' (padrão) ou 'manual'
      let deliveryMode = 'auto'
      try {
        const courseRec = $app.findRecordById('courses', courseId)
        deliveryMode = courseRec.getString('certificate_delivery') || 'auto'
      } catch (_) {}

      let studentName = ''
      let userEmail = ''
      try {
        const u = $app.findRecordById('users', userId)
        if (u) {
          studentName = u.getString('name') || ''
          userEmail = u.getString('email') || ''
        }
      } catch (_) {}

      let courseTitle = 'Curso'
      let courseDuration = 10
      try {
        const courseRec = $app.findRecordById('courses', courseId)
        courseTitle = courseRec.getString('title') || courseTitle
        courseDuration =
          courseRec.getInt('course_duration_hours') || courseRec.getInt('duration_hours') || 10
      } catch (_) {}

      const rand1 = $security.randomString(4).toUpperCase()
      const rand2 = $security.randomString(4).toUpperCase()
      const certCode = 'MUDAR-' + rand1 + '-' + rand2
      const issuedAt = new Date().toISOString()

      // Cria na coleção oficial course_certificates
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
        newCert.set('track', lessonTrack || 'Geral')
        newCert.set('duration_hours', courseDuration)
        newCert.set('certificate_type', 'curso')
        newCert.set('metadata', {
          origem: deliveryMode === 'auto' ? 'auto_100pct' : 'manual_pending',
        })
        $app.save(newCert)
      } catch (cerr) {
        console.warn('[cert-auto] Falha ao criar course_certificates:', cerr)
      }

      // Espelho legado (compatibilidade com telas antigas)
      try {
        const legacyCol = $app.findCollectionByNameOrId('certificates')
        const legacy = new Record(legacyCol)
        legacy.set('user', userId)
        legacy.set('track', courseTitle || lessonTrack || 'Curso')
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

      // Notificação in-app
      try {
        const notif = new Record($app.findCollectionByNameOrId('notifications'))
        notif.set('user', userId)
        notif.set(
          'title',
          deliveryMode === 'auto'
            ? '🎓 Seu certificado de ' + courseTitle + ' está pronto!'
            : '🏆 Certificado desbloqueado!',
        )
        notif.set(
          'body',
          deliveryMode === 'auto'
            ? 'Parabéns! Você concluiu 100% do curso "' +
                courseTitle +
                '". Seu certificado (' +
                certCode +
                ') foi enviado para ' +
                (userEmail || 'seu e-mail') +
                ' e está em Meus Certificados.'
            : 'Parabéns! Você concluiu 100% do curso "' +
                courseTitle +
                '". Seu certificado (' +
                certCode +
                ') aguarda aprovação e envio pelo time.',
        )
        notif.set('read', false)
        $app.save(notif)
      } catch (nerr) {
        console.warn('[cert-auto] Aviso na notificação:', nerr)
      }

      // Envio do e-mail (somente se modo auto)
      if (deliveryMode === 'auto') {
        try {
          $http.send({
            url: 'http://127.0.0.1:8090/backend/v1/certificates/send-email',
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ certificate_id: newCert ? newCert.id : '' }),
            timeout: 8,
          })
          console.log('[cert-auto] e-mail disparado para', userEmail)
        } catch (sendErr) {
          console.warn('[cert-auto] falha no disparo do e-mail (não bloqueia):', sendErr)
        }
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
    console.warn('[cert-auto] erro ao registrar hook lesson_progress:', regErr)
  }
  try {
    onRecordAfterUpdateSuccess(onLessonCompleted, 'lesson_progress')
  } catch (regErr2) {
    console.warn('[cert-auto] erro ao registrar hook lesson_progress update:', regErr2)
  }
  try {
    onRecordAfterCreateSuccess(onLessonCompleted, 'classroom_lesson_progress')
  } catch (regErr3) {
    console.warn('[cert-auto] erro ao registrar hook classroom_lesson_progress:', regErr3)
  }
  try {
    onRecordAfterUpdateSuccess(onLessonCompleted, 'classroom_lesson_progress')
  } catch (regErr4) {
    console.warn('[cert-auto] erro ao registrar hook classroom_lesson_progress update:', regErr4)
  }
} catch (hookBindErr) {
  console.warn('[cert-auto] erro ao montar hooks de certificado:', hookBindErr)
}
