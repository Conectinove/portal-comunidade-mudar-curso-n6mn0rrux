routerAdd(
  'POST',
  '/backend/v1/classroom/progress',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')
    if (!body.lesson_id) return e.badRequestError('ID da aula é obrigatório')
    const targetStatus = body.status
    if (
      targetStatus !== 'nao_iniciada' &&
      targetStatus !== 'em_andamento' &&
      targetStatus !== 'concluida'
    ) {
      return e.badRequestError('Status inválido')
    }

    let result = null
    let certificateIssued = null

    $app.runInTransaction((txApp) => {
      const lesson = txApp.findRecordById('classroom_lessons', body.lesson_id)
      const lessonProgressCol = txApp.findCollectionByNameOrId('lesson_progress')
      const progressRecords = txApp.findRecordsByFilter(
        'lesson_progress',
        'user = "' + userId + '" && lesson = "' + lesson.id + '"',
        'created',
        1,
        0,
      )

      let progressRecord = null
      let wasCompleted = false
      if (progressRecords.length > 0) {
        progressRecord = progressRecords[0]
        wasCompleted = progressRecord.getString('status') === 'concluida'
      } else {
        progressRecord = new Record(lessonProgressCol)
        progressRecord.set('user', userId)
        progressRecord.set('lesson', lesson.id)
      }

      const isNowCompleted = targetStatus === 'concluida'
      progressRecord.set('status', targetStatus)
      if (isNowCompleted && !wasCompleted) {
        progressRecord.set('completed_at', new Date().toISOString())
      }
      txApp.save(progressRecord)

      let xpAdded = 0
      if (isNowCompleted && !wasCompleted) {
        xpAdded = 20
        const user = txApp.findRecordById('users', userId)
        const oldTotal = user.getInt('xp_total')

        // Gravar histórico de XP
        try {
          const xpHistoryCol = txApp.findCollectionByNameOrId('xp_history')
          const xpHistoryRec = new Record(xpHistoryCol)
          xpHistoryRec.set('user', userId)
          xpHistoryRec.set('amount', xpAdded)
          xpHistoryRec.set('type', 'lesson_complete')
          xpHistoryRec.set('description', 'Conclusão de aula: ' + lesson.getString('title'))
          xpHistoryRec.set('reference_id', lesson.id)
          xpHistoryRec.set('balance_before', oldTotal)
          xpHistoryRec.set('balance_after', oldTotal + xpAdded)
          txApp.save(xpHistoryRec)
        } catch (xpHistErr) {
          console.warn('[classroom_progress] Aviso ao gravar xp_history:', xpHistErr)
        }

        user.set('xp_month', user.getInt('xp_month') + xpAdded)
        user.set('xp_total', oldTotal + xpAdded)

        // cálculo de nível simples: a cada 350 XP sobe um nível
        const nextLevel = Math.max(1, Math.floor(user.getInt('xp_total') / 350) + 1)
        if (nextLevel > user.getInt('level')) {
          user.set('level', nextLevel)
        }
        txApp.save(user)

        // Notificação in-app
        const notification = new Record(txApp.findCollectionByNameOrId('notifications'))
        notification.set('user', userId)
        notification.set('title', 'Parabéns! Aula concluída +20 XP 🎉')
        notification.set(
          'body',
          'Você concluiu "' +
            lesson.getString('title') +
            '" na Sala de Aula e acumulou mais 20 XP para seu nível e ranking!',
        )
        notification.set('read', false)
        txApp.save(notification)
      }

      // 8. Checagem de Conclusão de 100% do Curso para Emissão Automática de Certificado
      if (isNowCompleted && !wasCompleted) {
        try {
          const courseId = lesson.getString('course_id')
          if (courseId) {
            // Buscar todas as aulas publicadas deste curso
            const courseLessons = txApp.findRecordsByFilter(
              'classroom_lessons',
              'published = true && course_id = "' + courseId + '"',
              'order',
              0,
              0,
            )

            if (courseLessons.length > 0) {
              const allLessonIds = courseLessons.map((l) => l.id)
              // Contar quantas aulas estão concluídas para o aluno
              let completedLessonsCount = 0
              for (let i = 0; i < allLessonIds.length; i++) {
                const prog = txApp.findRecordsByFilter(
                  'lesson_progress',
                  'user = "' +
                    userId +
                    '" && lesson = "' +
                    allLessonIds[i] +
                    '" && status = "concluida"',
                  'created',
                  1,
                  0,
                )
                if (prog.length > 0) {
                  completedLessonsCount++
                }
              }

              // Se 100% das aulas foram concluídas
              if (completedLessonsCount >= courseLessons.length) {
                // Respeita o modo de envio configurado no curso ('auto' padrão | 'manual').
                // Em 'manual' NADA é emitido aqui — o admin emite via /backend/v1/certificates/send.
                let deliveryMode = 'auto'
                try {
                  const courseForMode = txApp.findRecordById('courses', courseId)
                  deliveryMode = courseForMode.getString('certificate_delivery') || 'auto'
                } catch (_) {}

                // Verificar se já tem certificado emitido
                const existingCert = txApp.findRecordsByFilter(
                  'certificates',
                  'user = "' +
                    userId +
                    '" && (course_id = "' +
                    courseId +
                    '" || code ~ "' +
                    courseId +
                    '")',
                  'created',
                  1,
                  0,
                )

                if (existingCert.length === 0 && deliveryMode === 'manual') {
                  console.log(
                    '[classroom_progress] Curso em certificate_delivery=manual — emissão automática pulada para ' +
                      userId +
                      '/' +
                      courseId +
                      ' (admin emite via /backend/v1/certificates/send).',
                  )
                }

                if (existingCert.length === 0 && deliveryMode !== 'manual') {
                  // Obter dados do curso e usuário
                  let courseTitle = 'Curso Oficial'
                  let courseWorkload = 20
                  try {
                    const courseRec = txApp.findRecordById('courses', courseId)
                    courseTitle = courseRec.getString('title') || courseTitle
                  } catch (_) {
                    courseTitle = lesson.getString('track') || 'Curso Oficial'
                  }

                  const userRec = txApp.findRecordById('users', userId)
                  const studentName = userRec.getString('name') || 'Estudante'
                  const studentEmail = userRec.getString('email') || ''

                  // Gerar código único e amigável: MUDAR-XXXX-XXXX
                  const rand1 = $security.randomString(4).toUpperCase()
                  const rand2 = $security.randomString(4).toUpperCase()
                  const certCode = 'MUDAR-' + rand1 + '-' + rand2

                  // Espelho OFICIAL em course_certificates — fonte da aba Certificados
                  // da Gestão, do /verificar-certificado e do envio automático de e-mail.
                  // Índice único (user, course): se já existir registro do par, só avisa.
                  let officialCertId = ''
                  try {
                    const officialCol = txApp.findCollectionByNameOrId('course_certificates')
                    const official = new Record(officialCol)
                    official.set('user', userId)
                    official.set('course', courseId)
                    official.set('code', certCode)
                    official.set('issued_at', new Date().toISOString())
                    official.set('score', 100)
                    official.set('student_name', studentName)
                    official.set('course_title', courseTitle)
                    official.set('track', lesson.getString('track') || 'Informática')
                    official.set('duration_hours', courseWorkload)
                    official.set('certificate_type', 'curso')
                    official.set('metadata', { origem: 'automatico_conclusao' })
                    txApp.save(official)
                    officialCertId = official.id
                  } catch (offErr) {
                    console.warn(
                      '[classroom_progress] Aviso ao gravar course_certificates (oficial):',
                      offErr,
                    )
                  }

                  // Espelho legado em certificates (telas antigas) — índice único
                  // (user, track): aluno com 2 cursos concluídos na MESMA trilha já
                  // tem registro, e o save quebraria o fluxo inteiro. Isolado.
                  try {
                    const certCol = txApp.findCollectionByNameOrId('certificates')
                    const newCert = new Record(certCol)
                    newCert.set('user', userId)
                    newCert.set('track', lesson.getString('track') || 'Informática')
                    newCert.set('user_name', studentName)
                    newCert.set('student_name', studentName)
                    newCert.set('course_title', courseTitle)
                    newCert.set('course_id', courseId)
                    newCert.set('duration_hours', courseWorkload)
                    newCert.set('lessons_count', courseLessons.length)
                    newCert.set('issued_at', new Date().toISOString())
                    newCert.set('code', certCode)
                    newCert.set('grade_percent', 100)
                    txApp.save(newCert)
                  } catch (legacyErr) {
                    console.warn(
                      '[classroom_progress] Aviso ao espelhar em certificates (legado):',
                      legacyErr,
                    )
                  }

                  // Notificação do sininho
                  try {
                    const certNotif = new Record(txApp.findCollectionByNameOrId('notifications'))
                    certNotif.set('user', userId)
                    certNotif.set('title', '🏆 Certificado desbloqueado!')
                    certNotif.set(
                      'body',
                      'Parabéns! Você concluiu 100% do curso "' +
                        courseTitle +
                        '". Seu certificado oficial (' +
                        certCode +
                        ') foi emitido e está disponível em Meus Certificados!',
                    )
                    certNotif.set('read', false)
                    txApp.save(certNotif)
                  } catch (notifErr) {
                    console.warn(
                      '[classroom_progress] Aviso ao gravar notificação de certificado:',
                      notifErr,
                    )
                  }

                  certificateIssued = {
                    code: certCode,
                    course_title: courseTitle,
                    student_name: studentName,
                    user_email: studentEmail,
                    official_cert_id: officialCertId,
                  }
                }
              }
            }
          }
        } catch (certErr) {
          console.warn('[classroom_progress] Erro ao verificar ou emitir certificado:', certErr)
        }
      }

      result = {
        progress_id: progressRecord.id,
        lesson_id: lesson.id,
        status: targetStatus,
        xp_added: xpAdded,
        completed: isNowCompleted,
        certificate_issued: certificateIssued,
      }
    })

    // 9. E-mail automático com o certificado — FORA da transação: falha aqui NÃO
    // desfaz a emissão nem o progresso do aluno (só loga). Dispara UMA vez, na
    // emissão nova; certificado com emailed_at preenchido nunca reenvia aqui
    // (o reenvio manual segue pela rota admin /backend/v1/certificates/send).
    if (certificateIssued && certificateIssued.user_email) {
      try {
        // Idempotência: registro oficial já marcado como enviado? Não reenvia.
        let alreadyEmailed = false
        let officialCertRec = null
        try {
          officialCertRec = $app.findRecordById(
            'course_certificates',
            certificateIssued.official_cert_id,
          )
        } catch (_) {
          try {
            officialCertRec = $app.findFirstRecordByFilter(
              'course_certificates',
              'code = "' + certificateIssued.code + '"',
            )
          } catch (_) {}
        }
        if (officialCertRec && (officialCertRec.getString('emailed_at') || '').trim()) {
          alreadyEmailed = true
        }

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

        if (alreadyEmailed) {
          console.log(
            '[classroom_progress] Certificado ' +
              certificateIssued.code +
              ' já tem emailed_at — envio automático pulado (idempotente).',
          )
        } else if (!emailAllowed) {
          console.log(
            '[classroom_progress] Aluno optou por não receber e-mails — certificado ' +
              certificateIssued.code +
              ' não enviado por e-mail.',
          )
        } else {
          const siteUrl =
            ($os.getenv('SITE_URL') || '').trim() || 'https://comunidade.mudarcurso.com.br'
          const certUrl =
            siteUrl + '/verificar-certificado?codigo=' + encodeURIComponent(certificateIssued.code)
          const meusCertUrl = siteUrl + '/comunidade/certificados'
          const subject = '🎓 Seu certificado está pronto: ' + certificateIssued.course_title
          const html =
            '<div style="font-family:sans-serif;padding:20px;color:#1e1b4b;">' +
            '<h2>Parabéns' +
            (certificateIssued.student_name ? ', ' + certificateIssued.student_name : '') +
            '! 🎉</h2>' +
            '<p>Você concluiu 100% do curso <strong>' +
            certificateIssued.course_title +
            '</strong> e seu certificado oficial já foi emitido.</p>' +
            '<p>• Código de verificação: <strong>' +
            certificateIssued.code +
            '</strong></p>' +
            '<div style="text-align:center;margin:24px 0 10px;"><a href="' +
            certUrl +
            '" style="background:linear-gradient(135deg,#8b5cf6,#6d28d9);color:#ffffff;font-weight:bold;text-decoration:none;padding:12px 26px;border-radius:9999px;display:inline-block;font-size:14px;">Ver meu certificado</a></div>' +
            '<div style="text-align:center;margin:0 0 24px;"><a href="' +
            meusCertUrl +
            '" style="color:#6d28d9;font-weight:bold;text-decoration:none;font-size:14px;">ou acesse Meus Certificados no portal</a></div>' +
            '<p style="font-size:12px;color:#6b7280;">Portal Comunidade MudarCurso</p></div>'

          // Envio Brevo INLINE (padrão notification_dispatcher.js / certificates_delivery.js)
          let apiKey = ($os.getenv('BREVO_API_KEY') || '').trim()
          let provider = 'brevo'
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

          let emailSent = false
          let emailError = ''
          if (provider !== 'brevo' || !apiKey) {
            emailError =
              'E-mail não configurado (email_marketing_config sem provider/apiKey brevo).'
          } else {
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
                to: [{ email: certificateIssued.user_email, name: certificateIssued.student_name }],
                subject: subject,
                htmlContent: html,
              }),
              timeout: 12,
            })
            emailSent = res.statusCode >= 200 && res.statusCode < 300
            if (!emailSent) emailError = 'Brevo retornou status ' + res.statusCode
          }

          if (emailSent) {
            console.log(
              '[classroom_progress] E-mail do certificado enviado para ' +
                certificateIssued.user_email +
                ' (código ' +
                certificateIssued.code +
                ').',
            )
            // Marca emailed_at no registro oficial (não bloqueia)
            try {
              if (!officialCertRec) {
                officialCertRec = $app.findFirstRecordByFilter(
                  'course_certificates',
                  'code = "' + certificateIssued.code + '"',
                )
              }
              if (officialCertRec) {
                officialCertRec.set('emailed_at', new Date().toISOString())
                $app.save(officialCertRec)
              }
            } catch (mErr) {
              console.warn('[classroom_progress] Aviso ao marcar emailed_at:', mErr)
            }
          } else {
            console.error(
              '[classroom_progress] Falha no envio automático do e-mail do certificado ' +
                certificateIssued.code +
                ' — emissão e progresso preservados. Motivo: ' +
                emailError,
            )
          }

          // Log em notification_logs (não bloqueia)
          try {
            const logCol = $app.findCollectionByNameOrId('notification_logs')
            const logRec = new Record(logCol)
            logRec.set('user', userId)
            logRec.set('channel', 'email')
            logRec.set('event_type', 'notify_certificate_issued')
            logRec.set('status', emailSent ? 'success' : 'error')
            logRec.set('title', subject)
            if (emailSent) {
              logRec.set('message_snippet', 'Enviado')
            } else {
              logRec.set('error_message', emailError)
            }
            logRec.set('recipient_masked', certificateIssued.user_email)
            logRec.set('metadata', { origem: 'automatico_conclusao' })
            $app.save(logRec)
          } catch (logErr) {
            console.warn('[classroom_progress] Aviso ao gravar notification_logs:', logErr)
          }
        }
      } catch (mailErr) {
        console.error(
          '[classroom_progress] Erro no envio automático do e-mail do certificado (emissão preservada):',
          mailErr,
        )
      }
    }

    return e.json(200, result)
  },
  $apis.requireAuth(),
)
