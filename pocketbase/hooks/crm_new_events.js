/**
 * Disparo automático dos 6 NOVOS eventos do CRM (catálogo da aba "Integração CRM"):
 *   - compra_aprovada    (course_payments confirmado / webhook Asaas)
 *   - post_publicado     (novo post publicado no Feed)
 *   - curso_concluido    (progresso do aluno atinge 100% do curso)
 *   - quiz_concluido     (submissão de simulado/quiz)
 *   - perfil_atualizado  (update de perfil do aluno)
 *   - aluno_inativo_30d  (checagem diária via cron)
 *
 * Cada disparo:
 *   1. Respeita o toggle individual do evento (events_enabled em crm_integrations,
 *      validado também dentro da rota /backend/v1/crm/dispatch);
 *   2. Respeita a URL/endpoint configurado por integração;
 *   3. NUNCA bloqueia a ação do usuário (falha silenciosa com console.warn);
 *   4. Mascara PII apenas nos logs do servidor — o corpo do webhook recebe os dados reais.
 *
 * Extra (Google Ads / Meta Pixel): quando o evento é compra_aprovada, curso_concluido
 * ou quiz_concluido e a integração Meta Pixel (Conversions API) está ativa em
 * integrations_settings, dispara também o evento server-side correspondente.
 *
 * REGRA CRÍTICA PocketBase JSVM:
 * NENHUMA função, variável ou constante de escopo de topo pode ser referenciada
 * dentro dos callbacks (onRecordAfterCreateSuccess, onRecordAfterUpdateSuccess, cronAdd).
 * Todo o corpo de cada callback é 100% autossuficiente e inline.
 */

// ---------------------------------------------------------------------------
// 1. POST PUBLICADO (posts)
// ---------------------------------------------------------------------------
try {
  onRecordAfterCreateSuccess((e) => {
    try {
      const rec = e.record
      if (!rec) {
        e.next()
        return
      }
      const postType = rec.getString('post_type') || 'regular'
      const status = rec.getString('status') || 'publicado'
      // Só dispara para posts reais do feed (ignora duelos/certificados/rascunhos)
      if (postType !== 'regular' || (status && status !== 'publicado' && status !== 'pendente')) {
        e.next()
        return
      }

      // Inline helper: mascarar nome
      const maskName = (name) => {
        const str = String(name || '').trim()
        if (!str) return 'sem_nome'
        const parts = str.split(' ')
        return parts[0].slice(0, 2) + '*** ' + (parts[parts.length - 1] || '').slice(0, 1) + '.'
      }

      // Inline helper: mascarar email
      const maskEmail = (email) => {
        const str = String(email || '').trim()
        if (!str || str.indexOf('@') === -1) return 'sem_email'
        const parts = str.split('@')
        const local = parts[0]
        const maskedLocal = local.length <= 2 ? local[0] + '*' : local.slice(0, 2) + '***'
        return maskedLocal + '@' + parts[1]
      }

      // Inline helper: despachar evento ao CRM
      const dispatchCrm = (eventType, payloadData, maskedContext) => {
        try {
          const payload = Object.assign({}, payloadData || {})
          $http.send({
            url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ event_type: eventType, payload: payload }),
            timeout: 8,
          })
          console.log(
            '[CRM New Events] evento "' +
              eventType +
              '" despachado (' +
              String(maskedContext || '') +
              ')',
          )
        } catch (err) {
          console.warn(
            '[CRM New Events] falha silenciosa ao despachar "' +
              eventType +
              '" (' +
              String(maskedContext || '') +
              '): ' +
              String(err),
          )
        }
      }

      const authorId = rec.getString('author')
      let authorName = 'Aluno MudarCurso'
      let authorEmail = ''
      let authorPhone = ''
      try {
        const author = $app.findRecordById('users', authorId)
        if (author) {
          authorName = author.getString('name') || authorName
          authorEmail = author.getString('email') || ''
          authorPhone = author.getString('phone') || ''
        }
      } catch (_) {}

      dispatchCrm(
        'post_publicado',
        {
          id: authorId || 'anonimo_' + Date.now(),
          nome: authorName,
          email: authorEmail,
          whatsapp: authorPhone,
          post_titulo:
            rec.getString('title') || String(rec.getString('content') || '').slice(0, 60),
          post_id: rec.id,
          origem: 'feed_comunidade',
        },
        'autor=' + maskName(authorName) + ' email=' + maskEmail(authorEmail),
      )
    } catch (err) {
      console.warn('[CRM New Events] erro no hook posts:', err)
    } finally {
      e.next()
    }
  }, 'posts')
} catch (hookErr) {
  console.warn('[CRM New Events] erro ao registrar hook posts:', hookErr)
}

// ---------------------------------------------------------------------------
// 2. PERFIL ATUALIZADO (users update) — ignora updates de gamificação/online
// ---------------------------------------------------------------------------
try {
  onRecordAfterUpdateSuccess((e) => {
    try {
      const rec = e.record
      if (!rec) {
        e.next()
        return
      }

      // Inline helper: mascarar nome
      const maskName = (name) => {
        const str = String(name || '').trim()
        if (!str) return 'sem_nome'
        const parts = str.split(' ')
        return parts[0].slice(0, 2) + '*** ' + (parts[parts.length - 1] || '').slice(0, 1) + '.'
      }

      // Inline helper: mascarar email
      const maskEmail = (email) => {
        const str = String(email || '').trim()
        if (!str || str.indexOf('@') === -1) return 'sem_email'
        const parts = str.split('@')
        const local = parts[0]
        const maskedLocal = local.length <= 2 ? local[0] + '*' : local.slice(0, 2) + '***'
        return maskedLocal + '@' + parts[1]
      }

      // Inline helper: despachar evento ao CRM
      const dispatchCrm = (eventType, payloadData, maskedContext) => {
        try {
          const payload = Object.assign({}, payloadData || {})
          $http.send({
            url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ event_type: eventType, payload: payload }),
            timeout: 8,
          })
          console.log(
            '[CRM New Events] evento "' +
              eventType +
              '" despachado (' +
              String(maskedContext || '') +
              ')',
          )
        } catch (err) {
          console.warn(
            '[CRM New Events] falha silenciosa ao despachar "' +
              eventType +
              '" (' +
              String(maskedContext || '') +
              '): ' +
              String(err),
          )
        }
      }

      let changed = false
      try {
        const original = rec.original()
        const watched = ['name', 'bio', 'phone', 'avatar', 'topics', 'avatar_config', 'email']
        for (let i = 0; i < watched.length; i++) {
          const f = watched[i]
          if (String(original.getString(f) || '') !== String(rec.getString(f) || '')) {
            changed = true
            break
          }
        }
      } catch (_) {
        changed = true
      }
      if (!changed) {
        e.next()
        return
      }

      dispatchCrm(
        'perfil_atualizado',
        {
          id: rec.id,
          nome: rec.getString('name') || '',
          email: rec.getString('email') || '',
          whatsapp: rec.getString('phone') || '',
          origem: 'perfil_aluno',
        },
        'aluno=' + maskName(rec.getString('name')) + ' email=' + maskEmail(rec.getString('email')),
      )
    } catch (err) {
      console.warn('[CRM New Events] erro no hook users update:', err)
    } finally {
      e.next()
    }
  }, 'users')
} catch (hookErr) {
  console.warn('[CRM New Events] erro ao registrar hook users update:', hookErr)
}

// ---------------------------------------------------------------------------
// 3. CURSO CONCLUÍDO (classroom_lesson_progress — 100% do curso)
// ---------------------------------------------------------------------------
try {
  onRecordAfterCreateSuccess((e) => {
    try {
      const rec = e.record
      if (!rec) {
        e.next()
        return
      }
      const userId = rec.getString('user')
      if (!userId) {
        e.next()
        return
      }

      // Inline helper: mascarar nome
      const maskName = (name) => {
        const str = String(name || '').trim()
        if (!str) return 'sem_nome'
        const parts = str.split(' ')
        return parts[0].slice(0, 2) + '*** ' + (parts[parts.length - 1] || '').slice(0, 1) + '.'
      }

      // Inline helper: mascarar email
      const maskEmail = (email) => {
        const str = String(email || '').trim()
        if (!str || str.indexOf('@') === -1) return 'sem_email'
        const parts = str.split('@')
        const local = parts[0]
        const maskedLocal = local.length <= 2 ? local[0] + '*' : local.slice(0, 2) + '***'
        return maskedLocal + '@' + parts[1]
      }

      // Inline helper: despachar evento ao CRM
      const dispatchCrm = (eventType, payloadData, maskedContext) => {
        try {
          const payload = Object.assign({}, payloadData || {})
          $http.send({
            url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ event_type: eventType, payload: payload }),
            timeout: 8,
          })
          console.log(
            '[CRM New Events] evento "' +
              eventType +
              '" despachado (' +
              String(maskedContext || '') +
              ')',
          )
        } catch (err) {
          console.warn(
            '[CRM New Events] falha silenciosa ao despachar "' +
              eventType +
              '" (' +
              String(maskedContext || '') +
              '): ' +
              String(err),
          )
        }
      }

      // Inline helper: disparar Meta CAPI server-side
      const fireMetaConversions = (eventType, payloadData) => {
        try {
          let cfg = null
          try {
            const mRec = $app.findFirstRecordByData(
              'integrations_settings',
              'provider',
              'meta_pixel',
            )
            if (mRec) {
              cfg = JSON.parse(mRec.getString('extra_config') || '{}') || {}
            }
          } catch (_) {}

          if (!cfg || cfg.enabled === false) return

          const pixelId = String(cfg.pixel_id || '').trim()
          const accessToken = String(cfg.access_token || '').trim()
          if (!pixelId || !accessToken) return

          const toggles = cfg.event_toggles || {}
          if (toggles[eventType] === false) return

          const standardName = 'CompleteRegistration'
          const eventName = standardName || 'CustomEvent:' + eventType
          const email = String((payloadData && payloadData.email) || '')
          const phone = String((payloadData && payloadData.whatsapp) || '')

          const payload = {
            data: [
              {
                event_name: eventName,
                event_time: Math.floor(Date.now() / 1000),
                action_source: 'website',
                user_data: {
                  em: email ? [email.toLowerCase()] : [],
                  ph: phone ? [phone.replace(/\D/g, '')] : [],
                },
                custom_data: {
                  source_app: 'Portal Comunidade MudarCurso',
                  crm_event: eventType,
                  curso: (payloadData && (payloadData.curso || payloadData.course)) || undefined,
                  valor: (payloadData && (payloadData.valor || payloadData.amount)) || undefined,
                },
              },
            ],
          }

          $http.send({
            url:
              'https://graph.facebook.com/v18.0/' + pixelId + '/events?access_token=' + accessToken,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
            timeout: 10,
          })
          console.log('[CRM New Events] Meta CAPI disparado para "' + eventType + '"')
        } catch (err) {
          console.warn(
            '[CRM New Events] Falha silenciosa no Meta CAPI (' + eventType + '): ' + String(err),
          )
        }
      }

      // Resolve o curso a partir da aula (lesson) quando o progresso não traz o curso
      let courseId = rec.getString('course') || rec.getString('course_id') || ''
      if (!courseId) {
        const lessonId = rec.getString('lesson') || rec.getString('classroom_lesson') || ''
        if (lessonId) {
          try {
            const lesson = $app.findRecordById('classroom_lessons', lessonId)
            if (lesson) {
              courseId = lesson.getString('course') || lesson.getString('course_id') || ''
            }
          } catch (_) {}
        }
      }
      if (!courseId) {
        e.next()
        return
      }

      // Total de aulas do curso vs. aulas concluídas pelo aluno
      let totalLessons = 0
      let completedLessons = 0
      try {
        const lessons = $app.findRecordsByFilter(
          'classroom_lessons',
          'course = "' + courseId + '" || course_id = "' + courseId + '"',
          '',
          500,
          0,
        )
        totalLessons = lessons.length
      } catch (_) {}
      try {
        const done = $app.findRecordsByFilter(
          'classroom_lesson_progress',
          'user = "' +
            userId +
            '" && (course = "' +
            courseId +
            '" || course_id = "' +
            courseId +
            '")',
          '',
          500,
          0,
        )
        completedLessons = done.length
      } catch (_) {
        completedLessons = 1
      }

      if (totalLessons <= 0 || completedLessons < totalLessons) {
        e.next()
        return
      }

      let userName = ''
      let userEmail = ''
      let userPhone = ''
      try {
        const user = $app.findRecordById('users', userId)
        if (user) {
          userName = user.getString('name') || ''
          userEmail = user.getString('email') || ''
          userPhone = user.getString('phone') || ''
        }
      } catch (_) {}

      let courseTitle = ''
      try {
        const course = $app.findRecordById('courses', courseId)
        if (course) courseTitle = course.getString('title') || ''
      } catch (_) {}

      const payloadData = {
        id: userId,
        nome: userName,
        email: userEmail,
        whatsapp: userPhone,
        curso: courseTitle || courseId,
        course_id: courseId,
        progresso: 100,
        origem: 'sala_de_aula',
      }
      const maskedContext = 'aluno=' + maskName(userName) + ' email=' + maskEmail(userEmail)

      dispatchCrm('curso_concluido', payloadData, maskedContext)
      fireMetaConversions('curso_concluido', payloadData)
    } catch (err) {
      console.warn('[CRM New Events] erro no hook curso_concluido:', err)
    } finally {
      e.next()
    }
  }, 'classroom_lesson_progress')
} catch (hookErr) {
  console.warn('[CRM New Events] erro ao registrar hook curso_concluido:', hookErr)
}

// ---------------------------------------------------------------------------
// 4. QUIZ / SIMULADO CONCLUÍDO — hook nas coleções candidatas de submissão
// ---------------------------------------------------------------------------
const quizCollections = ['quiz_attempts', 'quiz_submissions', 'quiz_results', 'career_quiz_results']

for (let qi = 0; qi < quizCollections.length; qi++) {
  try {
    const colName = quizCollections[qi]
    $app.findCollectionByNameOrId(colName)

    onRecordAfterCreateSuccess((e) => {
      try {
        const rec = e.record
        if (!rec) {
          e.next()
          return
        }

        // Inline helper: mascarar nome
        const maskName = (name) => {
          const str = String(name || '').trim()
          if (!str) return 'sem_nome'
          const parts = str.split(' ')
          return parts[0].slice(0, 2) + '*** ' + (parts[parts.length - 1] || '').slice(0, 1) + '.'
        }

        // Inline helper: mascarar email
        const maskEmail = (email) => {
          const str = String(email || '').trim()
          if (!str || str.indexOf('@') === -1) return 'sem_email'
          const parts = str.split('@')
          const local = parts[0]
          const maskedLocal = local.length <= 2 ? local[0] + '*' : local.slice(0, 2) + '***'
          return maskedLocal + '@' + parts[1]
        }

        // Inline helper: despachar evento ao CRM
        const dispatchCrm = (eventType, payloadData, maskedContext) => {
          try {
            const payload = Object.assign({}, payloadData || {})
            $http.send({
              url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify({ event_type: eventType, payload: payload }),
              timeout: 8,
            })
            console.log(
              '[CRM New Events] evento "' +
                eventType +
                '" despachado (' +
                String(maskedContext || '') +
                ')',
            )
          } catch (err) {
            console.warn(
              '[CRM New Events] falha silenciosa ao despachar "' +
                eventType +
                '" (' +
                String(maskedContext || '') +
                '): ' +
                String(err),
            )
          }
        }

        // Inline helper: disparar Meta CAPI server-side
        const fireMetaConversions = (eventType, payloadData) => {
          try {
            let cfg = null
            try {
              const mRec = $app.findFirstRecordByData(
                'integrations_settings',
                'provider',
                'meta_pixel',
              )
              if (mRec) {
                cfg = JSON.parse(mRec.getString('extra_config') || '{}') || {}
              }
            } catch (_) {}

            if (!cfg || cfg.enabled === false) return

            const pixelId = String(cfg.pixel_id || '').trim()
            const accessToken = String(cfg.access_token || '').trim()
            if (!pixelId || !accessToken) return

            const toggles = cfg.event_toggles || {}
            if (toggles[eventType] === false) return

            const standardName = 'SubmitApplication'
            const eventName = standardName || 'CustomEvent:' + eventType
            const email = String((payloadData && payloadData.email) || '')
            const phone = String((payloadData && payloadData.whatsapp) || '')

            const payload = {
              data: [
                {
                  event_name: eventName,
                  event_time: Math.floor(Date.now() / 1000),
                  action_source: 'website',
                  user_data: {
                    em: email ? [email.toLowerCase()] : [],
                    ph: phone ? [phone.replace(/\D/g, '')] : [],
                  },
                  custom_data: {
                    source_app: 'Portal Comunidade MudarCurso',
                    crm_event: eventType,
                    curso: (payloadData && (payloadData.curso || payloadData.course)) || undefined,
                    valor: (payloadData && (payloadData.valor || payloadData.amount)) || undefined,
                  },
                },
              ],
            }

            $http.send({
              url:
                'https://graph.facebook.com/v18.0/' +
                pixelId +
                '/events?access_token=' +
                accessToken,
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify(payload),
              timeout: 10,
            })
            console.log('[CRM New Events] Meta CAPI disparado para "' + eventType + '"')
          } catch (err) {
            console.warn(
              '[CRM New Events] Falha silenciosa no Meta CAPI (' + eventType + '): ' + String(err),
            )
          }
        }

        const userId = rec.getString('user') || rec.getString('student') || ''
        let userName = ''
        let userEmail = ''
        let userPhone = ''
        if (userId) {
          try {
            const user = $app.findRecordById('users', userId)
            if (user) {
              userName = user.getString('name') || ''
              userEmail = user.getString('email') || ''
              userPhone = user.getString('phone') || ''
            }
          } catch (_) {}
        }

        const score = rec.getInt('score') || rec.getInt('nota') || rec.getInt('percentual') || 0
        const quizTitle =
          rec.getString('quiz_title') ||
          rec.getString('title') ||
          rec.getString('simulado') ||
          'Simulado'

        const payloadData = {
          id: userId || 'anonimo_' + Date.now(),
          nome: userName,
          email: userEmail,
          whatsapp: userPhone,
          quiz_titulo: quizTitle,
          quiz_resultado: score,
          avaliacao_nota: score,
          origem: 'simulado_quiz',
        }
        const maskedContext = 'aluno=' + maskName(userName) + ' email=' + maskEmail(userEmail)

        dispatchCrm('quiz_concluido', payloadData, maskedContext)
        fireMetaConversions('quiz_concluido', payloadData)
      } catch (err) {
        console.warn('[CRM New Events] erro no hook de quiz (' + colName + '):', err)
      } finally {
        e.next()
      }
    }, colName)
  } catch (_) {
    // Coleção não existe
  }
}

// ---------------------------------------------------------------------------
// 5. COMPRA APROVADA (course_payments — webhook Asaas e checkout)
// ---------------------------------------------------------------------------
try {
  $app.findCollectionByNameOrId('course_payments')

  onRecordAfterCreateSuccess((e) => {
    try {
      const rec = e.record
      if (!rec) {
        e.next()
        return
      }

      // Inline helper: checar status pago
      const paidStatuses = [
        'paid',
        'confirmed',
        'received',
        'confirmado',
        'pago',
        'recebido',
        'aprovado',
      ]
      const s = String(rec.getString('status') || '').toLowerCase()
      let isPaid = false
      for (let i = 0; i < paidStatuses.length; i++) {
        if (s === paidStatuses[i]) {
          isPaid = true
          break
        }
      }
      if (!isPaid) {
        e.next()
        return
      }

      // Inline helper: mascarar nome
      const maskName = (name) => {
        const str = String(name || '').trim()
        if (!str) return 'sem_nome'
        const parts = str.split(' ')
        return parts[0].slice(0, 2) + '*** ' + (parts[parts.length - 1] || '').slice(0, 1) + '.'
      }

      // Inline helper: mascarar email
      const maskEmail = (email) => {
        const str = String(email || '').trim()
        if (!str || str.indexOf('@') === -1) return 'sem_email'
        const parts = str.split('@')
        const local = parts[0]
        const maskedLocal = local.length <= 2 ? local[0] + '*' : local.slice(0, 2) + '***'
        return maskedLocal + '@' + parts[1]
      }

      // Inline helper: despachar evento ao CRM
      const dispatchCrm = (eventType, payloadData, maskedContext) => {
        try {
          const payload = Object.assign({}, payloadData || {})
          $http.send({
            url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ event_type: eventType, payload: payload }),
            timeout: 8,
          })
          console.log(
            '[CRM New Events] evento "' +
              eventType +
              '" despachado (' +
              String(maskedContext || '') +
              ')',
          )
        } catch (err) {
          console.warn(
            '[CRM New Events] falha silenciosa ao despachar "' +
              eventType +
              '" (' +
              String(maskedContext || '') +
              '): ' +
              String(err),
          )
        }
      }

      // Inline helper: disparar Meta CAPI server-side
      const fireMetaConversions = (eventType, payloadData) => {
        try {
          let cfg = null
          try {
            const mRec = $app.findFirstRecordByData(
              'integrations_settings',
              'provider',
              'meta_pixel',
            )
            if (mRec) {
              cfg = JSON.parse(mRec.getString('extra_config') || '{}') || {}
            }
          } catch (_) {}

          if (!cfg || cfg.enabled === false) return

          const pixelId = String(cfg.pixel_id || '').trim()
          const accessToken = String(cfg.access_token || '').trim()
          if (!pixelId || !accessToken) return

          const toggles = cfg.event_toggles || {}
          if (toggles[eventType] === false) return

          const standardName = 'Purchase'
          const eventName = standardName || 'CustomEvent:' + eventType
          const email = String((payloadData && payloadData.email) || '')
          const phone = String((payloadData && payloadData.whatsapp) || '')

          const payload = {
            data: [
              {
                event_name: eventName,
                event_time: Math.floor(Date.now() / 1000),
                action_source: 'website',
                user_data: {
                  em: email ? [email.toLowerCase()] : [],
                  ph: phone ? [phone.replace(/\D/g, '')] : [],
                },
                custom_data: {
                  source_app: 'Portal Comunidade MudarCurso',
                  crm_event: eventType,
                  curso: (payloadData && (payloadData.curso || payloadData.course)) || undefined,
                  valor: (payloadData && (payloadData.valor || payloadData.amount)) || undefined,
                },
              },
            ],
          }

          $http.send({
            url:
              'https://graph.facebook.com/v18.0/' + pixelId + '/events?access_token=' + accessToken,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
            timeout: 10,
          })
          console.log('[CRM New Events] Meta CAPI disparado para "' + eventType + '"')
        } catch (err) {
          console.warn(
            '[CRM New Events] Falha silenciosa no Meta CAPI (' + eventType + '): ' + String(err),
          )
        }
      }

      const userId = rec.getString('user') || rec.getString('student') || ''
      let userName = ''
      let userEmail = ''
      let userPhone = ''
      if (userId) {
        try {
          const user = $app.findRecordById('users', userId)
          if (user) {
            userName = user.getString('name') || ''
            userEmail = user.getString('email') || ''
            userPhone = user.getString('phone') || ''
          }
        } catch (_) {}
      }
      if (!userEmail) userEmail = rec.getString('customer_email') || rec.getString('email') || ''
      if (!userPhone) userPhone = rec.getString('customer_phone') || rec.getString('phone') || ''
      if (!userName) userName = rec.getString('customer_name') || 'Cliente MudarCurso'

      const payloadData = {
        id: userId || rec.id,
        nome: userName,
        email: userEmail,
        whatsapp: userPhone,
        valor: rec.getFloat('value') || rec.getFloat('amount') || rec.getFloat('price') || 0,
        curso: rec.getString('course_name') || rec.getString('course') || '',
        matricula_id: rec.getString('enrollment') || rec.getString('enrollment_id') || '',
        payment_id: rec.id,
        gateway: 'asaas',
        origem: 'checkout_pagamento',
      }
      const maskedContext = 'cliente=' + maskName(userName) + ' email=' + maskEmail(userEmail)

      dispatchCrm('compra_aprovada', payloadData, maskedContext)
      fireMetaConversions('compra_aprovada', payloadData)
    } catch (err) {
      console.warn('[CRM New Events] erro no hook course_payments create:', err)
    } finally {
      e.next()
    }
  }, 'course_payments')

  onRecordAfterUpdateSuccess((e) => {
    try {
      const rec = e.record
      if (!rec) {
        e.next()
        return
      }

      // Inline helper: checar status pago
      const paidStatuses = [
        'paid',
        'confirmed',
        'received',
        'confirmado',
        'pago',
        'recebido',
        'aprovado',
      ]
      const s = String(rec.getString('status') || '').toLowerCase()
      let isPaid = false
      for (let i = 0; i < paidStatuses.length; i++) {
        if (s === paidStatuses[i]) {
          isPaid = true
          break
        }
      }
      if (!isPaid) {
        e.next()
        return
      }

      // Inline helper: mascarar nome
      const maskName = (name) => {
        const str = String(name || '').trim()
        if (!str) return 'sem_nome'
        const parts = str.split(' ')
        return parts[0].slice(0, 2) + '*** ' + (parts[parts.length - 1] || '').slice(0, 1) + '.'
      }

      // Inline helper: mascarar email
      const maskEmail = (email) => {
        const str = String(email || '').trim()
        if (!str || str.indexOf('@') === -1) return 'sem_email'
        const parts = str.split('@')
        const local = parts[0]
        const maskedLocal = local.length <= 2 ? local[0] + '*' : local.slice(0, 2) + '***'
        return maskedLocal + '@' + parts[1]
      }

      // Inline helper: despachar evento ao CRM
      const dispatchCrm = (eventType, payloadData, maskedContext) => {
        try {
          const payload = Object.assign({}, payloadData || {})
          $http.send({
            url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ event_type: eventType, payload: payload }),
            timeout: 8,
          })
          console.log(
            '[CRM New Events] evento "' +
              eventType +
              '" despachado (' +
              String(maskedContext || '') +
              ')',
          )
        } catch (err) {
          console.warn(
            '[CRM New Events] falha silenciosa ao despachar "' +
              eventType +
              '" (' +
              String(maskedContext || '') +
              '): ' +
              String(err),
          )
        }
      }

      // Inline helper: disparar Meta CAPI server-side
      const fireMetaConversions = (eventType, payloadData) => {
        try {
          let cfg = null
          try {
            const mRec = $app.findFirstRecordByData(
              'integrations_settings',
              'provider',
              'meta_pixel',
            )
            if (mRec) {
              cfg = JSON.parse(mRec.getString('extra_config') || '{}') || {}
            }
          } catch (_) {}

          if (!cfg || cfg.enabled === false) return

          const pixelId = String(cfg.pixel_id || '').trim()
          const accessToken = String(cfg.access_token || '').trim()
          if (!pixelId || !accessToken) return

          const toggles = cfg.event_toggles || {}
          if (toggles[eventType] === false) return

          const standardName = 'Purchase'
          const eventName = standardName || 'CustomEvent:' + eventType
          const email = String((payloadData && payloadData.email) || '')
          const phone = String((payloadData && payloadData.whatsapp) || '')

          const payload = {
            data: [
              {
                event_name: eventName,
                event_time: Math.floor(Date.now() / 1000),
                action_source: 'website',
                user_data: {
                  em: email ? [email.toLowerCase()] : [],
                  ph: phone ? [phone.replace(/\D/g, '')] : [],
                },
                custom_data: {
                  source_app: 'Portal Comunidade MudarCurso',
                  crm_event: eventType,
                  curso: (payloadData && (payloadData.curso || payloadData.course)) || undefined,
                  valor: (payloadData && (payloadData.valor || payloadData.amount)) || undefined,
                },
              },
            ],
          }

          $http.send({
            url:
              'https://graph.facebook.com/v18.0/' + pixelId + '/events?access_token=' + accessToken,
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
            timeout: 10,
          })
          console.log('[CRM New Events] Meta CAPI disparado para "' + eventType + '"')
        } catch (err) {
          console.warn(
            '[CRM New Events] Falha silenciosa no Meta CAPI (' + eventType + '): ' + String(err),
          )
        }
      }

      const userId = rec.getString('user') || rec.getString('student') || ''
      let userName = ''
      let userEmail = ''
      let userPhone = ''
      if (userId) {
        try {
          const user = $app.findRecordById('users', userId)
          if (user) {
            userName = user.getString('name') || ''
            userEmail = user.getString('email') || ''
            userPhone = user.getString('phone') || ''
          }
        } catch (_) {}
      }
      if (!userEmail) userEmail = rec.getString('customer_email') || rec.getString('email') || ''
      if (!userPhone) userPhone = rec.getString('customer_phone') || rec.getString('phone') || ''
      if (!userName) userName = rec.getString('customer_name') || 'Cliente MudarCurso'

      const payloadData = {
        id: userId || rec.id,
        nome: userName,
        email: userEmail,
        whatsapp: userPhone,
        valor: rec.getFloat('value') || rec.getFloat('amount') || rec.getFloat('price') || 0,
        curso: rec.getString('course_name') || rec.getString('course') || '',
        matricula_id: rec.getString('enrollment') || rec.getString('enrollment_id') || '',
        payment_id: rec.id,
        gateway: 'asaas',
        origem: 'checkout_pagamento',
      }
      const maskedContext = 'cliente=' + maskName(userName) + ' email=' + maskEmail(userEmail)

      dispatchCrm('compra_aprovada', payloadData, maskedContext)
      fireMetaConversions('compra_aprovada', payloadData)
    } catch (err) {
      console.warn('[CRM New Events] erro no hook course_payments update:', err)
    } finally {
      e.next()
    }
  }, 'course_payments')
} catch (_) {
  // Coleção course_payments não encontrada
}

// ---------------------------------------------------------------------------
// 6. ALUNO INATIVO POR 30 DIAS (cron diário)
// ---------------------------------------------------------------------------
try {
  cronAdd('crm_inativo_30d', '0 6 * * *', () => {
    try {
      // Inline helper: mascarar nome
      const maskName = (name) => {
        const str = String(name || '').trim()
        if (!str) return 'sem_nome'
        const parts = str.split(' ')
        return parts[0].slice(0, 2) + '*** ' + (parts[parts.length - 1] || '').slice(0, 1) + '.'
      }

      // Inline helper: mascarar email
      const maskEmail = (email) => {
        const str = String(email || '').trim()
        if (!str || str.indexOf('@') === -1) return 'sem_email'
        const parts = str.split('@')
        const local = parts[0]
        const maskedLocal = local.length <= 2 ? local[0] + '*' : local.slice(0, 2) + '***'
        return maskedLocal + '@' + parts[1]
      }

      // Inline helper: despachar evento ao CRM
      const dispatchCrm = (eventType, payloadData, maskedContext) => {
        try {
          const payload = Object.assign({}, payloadData || {})
          $http.send({
            url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ event_type: eventType, payload: payload }),
            timeout: 8,
          })
          console.log(
            '[CRM New Events] evento "' +
              eventType +
              '" despachado (' +
              String(maskedContext || '') +
              ')',
          )
        } catch (err) {
          console.warn(
            '[CRM New Events] falha silenciosa ao despachar "' +
              eventType +
              '" (' +
              String(maskedContext || '') +
              '): ' +
              String(err),
          )
        }
      }

      // Deduplicação: estado em app_settings (userId -> data do disparo)
      let state = {}
      try {
        const st = $app.findFirstRecordByData('app_settings', 'key', 'crm_inativo30d_state')
        if (st) {
          state = JSON.parse(st.getString('value_text') || '{}') || {}
        }
      } catch (_) {}

      const nowMs = Date.now()
      const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000
      const FIELD_CANDIDATES = ['last_access_at', 'last_activity_at', 'last_seen_at']

      let users = []
      try {
        users = $app.findRecordsByFilter('users', 'disabled = false', '-created', 500, 0)
      } catch (_) {}

      let dispatched = 0
      for (let i = 0; i < users.length && dispatched < 50; i++) {
        const u = users[i]
        let lastActivityMs = 0
        for (let f = 0; f < FIELD_CANDIDATES.length; f++) {
          try {
            const raw = u.getString(FIELD_CANDIDATES[f])
            if (raw) {
              const t = Date.parse(raw)
              if (!isNaN(t) && t > lastActivityMs) lastActivityMs = t
            }
          } catch (_) {}
        }
        if (!lastActivityMs) continue
        if (nowMs - lastActivityMs < THIRTY_DAYS) continue

        const prev = state[u.id]
        if (prev && nowMs - Date.parse(prev) < THIRTY_DAYS) continue

        const masked =
          'aluno=' + maskName(u.getString('name')) + ' email=' + maskEmail(u.getString('email'))
        dispatchCrm(
          'aluno_inativo_30d',
          {
            id: u.id,
            nome: u.getString('name') || '',
            email: u.getString('email') || '',
            whatsapp: u.getString('phone') || '',
            dias_inativo: Math.floor((nowMs - lastActivityMs) / (24 * 60 * 60 * 1000)),
            origem: 'cron_inatividade',
          },
          masked,
        )
        state[u.id] = new Date().toISOString()
        dispatched++
      }

      // Poda entradas com mais de 60 dias
      try {
        for (const k in state) {
          const t = Date.parse(state[k])
          if (!isNaN(t) && nowMs - t > 60 * 24 * 60 * 60 * 1000) delete state[k]
        }
      } catch (_) {}

      if (dispatched > 0) {
        try {
          let st = null
          try {
            st = $app.findFirstRecordByData('app_settings', 'key', 'crm_inativo30d_state')
          } catch (_) {}
          if (st) {
            st.set('value_text', JSON.stringify(state))
            $app.save(st)
          } else {
            const col = $app.findCollectionByNameOrId('app_settings')
            const newSt = new Record(col)
            newSt.set('key', 'crm_inativo30d_state')
            newSt.set('value_text', JSON.stringify(state))
            $app.save(newSt)
          }
        } catch (saveErr) {
          console.warn('[CRM New Events] falha ao salvar estado de inatividade:', saveErr)
        }
      }

      console.log(
        '[CRM New Events] cron inatividade executado: ' + dispatched + ' aluno(s) disparado(s)',
      )
    } catch (err) {
      console.warn('[CRM New Events] erro no cron aluno_inativo_30d:', err)
    }
  })
} catch (hookErr) {
  console.warn('[CRM New Events] erro ao registrar cron aluno_inativo_30d:', hookErr)
}

// ---------------------------------------------------------------------------
// 10. MATRÍCULA AUTOMÁTICA (coleção "enrollments")
// ---------------------------------------------------------------------------
try {
  onRecordAfterCreateSuccess((e) => {
    try {
      const rec = e.record
      if (!rec) {
        e.next()
        return
      }

      const maskName = (name) => {
        const str = String(name || '').trim()
        if (!str) return 'sem_nome'
        const parts = str.split(' ')
        return parts[0].slice(0, 2) + '*** ' + (parts[parts.length - 1] || '').slice(0, 1) + '.'
      }

      const maskEmail = (email) => {
        const str = String(email || '').trim()
        if (!str || str.indexOf('@') === -1) return 'sem_email'
        const parts = str.split('@')
        const local = parts[0]
        const maskedLocal = local.length <= 2 ? local[0] + '*' : local.slice(0, 2) + '***'
        return maskedLocal + '@' + parts[1]
      }

      const dispatchCrm = (eventType, payloadData, maskedContext) => {
        try {
          const payload = Object.assign({}, payloadData || {})
          $http.send({
            url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ event_type: eventType, payload: payload }),
            timeout: 8,
          })
          console.log(
            '[CRM New Events] evento "' +
              eventType +
              '" despachado (' +
              String(maskedContext || '') +
              ')',
          )
        } catch (err) {
          console.warn(
            '[CRM New Events] falha silenciosa ao despachar "' +
              eventType +
              '" (' +
              String(maskedContext || '') +
              '): ' +
              String(err),
          )
        }
      }

      const userId = rec.getString('user')
      let userName = ''
      let userEmail = ''
      let userPhone = ''
      if (userId) {
        try {
          const u = $app.findRecordById('users', userId)
          if (u) {
            userName = u.getString('name') || ''
            userEmail = u.getString('email') || ''
            userPhone = u.getString('phone') || ''
          }
        } catch (_) {}
      }

      const courseId = rec.getString('course')
      let courseTitle = ''
      let coursePrice = 0
      if (courseId) {
        try {
          const c = $app.findRecordById('courses', courseId)
          if (c) {
            courseTitle = c.getString('title') || ''
            coursePrice = Number(c.get('price')) || 0
          }
        } catch (_) {}
      }

      const valorFinal = Number(rec.get('price')) || coursePrice || 0
      const eventDate = rec.getString('created') || new Date().toISOString()

      // Payload unificado: { nome, email, evento, valor, data }
      const payloadData = {
        id: userId || rec.id,
        nome: userName || 'Aluno MudarCurso',
        email: userEmail || '',
        whatsapp: userPhone || '',
        evento: 'matricula',
        valor: valorFinal,
        data: eventDate,
        curso_interesse: courseTitle || courseId,
        matricula_id: rec.id,
        origem: 'enrollments_created',
      }

      const masked = 'aluno=' + maskName(userName) + ' email=' + maskEmail(userEmail)
      dispatchCrm('matricula', payloadData, masked)
    } catch (err) {
      console.warn('[CRM New Events] erro no hook enrollments create:', err)
    } finally {
      e.next()
    }
  }, 'enrollments')
} catch (hookErr) {
  console.warn('[CRM New Events] erro ao registrar hook enrollments create:', hookErr)
}

// ---------------------------------------------------------------------------
// 11. EMISSÃO DE CERTIFICADO (coleção "course_certificates")
// ---------------------------------------------------------------------------
try {
  onRecordAfterCreateSuccess((e) => {
    try {
      const rec = e.record
      if (!rec) {
        e.next()
        return
      }

      const maskName = (name) => {
        const str = String(name || '').trim()
        if (!str) return 'sem_nome'
        const parts = str.split(' ')
        return parts[0].slice(0, 2) + '*** ' + (parts[parts.length - 1] || '').slice(0, 1) + '.'
      }

      const maskEmail = (email) => {
        const str = String(email || '').trim()
        if (!str || str.indexOf('@') === -1) return 'sem_email'
        const parts = str.split('@')
        const local = parts[0]
        const maskedLocal = local.length <= 2 ? local[0] + '*' : local.slice(0, 2) + '***'
        return maskedLocal + '@' + parts[1]
      }

      const dispatchCrm = (eventType, payloadData, maskedContext) => {
        try {
          const payload = Object.assign({}, payloadData || {})
          $http.send({
            url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ event_type: eventType, payload: payload }),
            timeout: 8,
          })
          console.log(
            '[CRM New Events] evento "' +
              eventType +
              '" despachado (' +
              String(maskedContext || '') +
              ')',
          )
        } catch (err) {
          console.warn(
            '[CRM New Events] falha silenciosa ao despachar "' +
              eventType +
              '" (' +
              String(maskedContext || '') +
              '): ' +
              String(err),
          )
        }
      }

      const userId = rec.getString('user')
      let userName = rec.getString('student_name') || ''
      let userEmail = ''
      let userPhone = ''

      if (userId) {
        try {
          const u = $app.findRecordById('users', userId)
          if (u) {
            if (!userName) userName = u.getString('name') || ''
            userEmail = u.getString('email') || ''
            userPhone = u.getString('phone') || ''
          }
        } catch (_) {}
      }

      const certCode = rec.getString('code') || ''
      const certTitle =
        rec.getString('course_title') || rec.getString('title') || 'Certificado de Conclusão'
      const eventDate =
        rec.getString('issued_at') || rec.getString('created') || new Date().toISOString()

      // Payload unificado: { nome, email, evento, valor, data }
      const payloadData = {
        id: userId || rec.id,
        nome: userName || 'Aluno Concluinte',
        email: userEmail || '',
        whatsapp: userPhone || '',
        evento: 'certificado_emitido',
        valor: 0,
        data: eventDate,
        curso_interesse: certTitle,
        certificate_code: certCode,
        origem: 'course_certificates_created',
      }

      const masked = 'aluno=' + maskName(userName) + ' email=' + maskEmail(userEmail)
      dispatchCrm('certificado_emitido', payloadData, masked)
    } catch (err) {
      console.warn('[CRM New Events] erro no hook course_certificates create:', err)
    } finally {
      e.next()
    }
  }, 'course_certificates')
} catch (hookErr) {
  console.warn('[CRM New Events] erro ao registrar hook course_certificates create:', hookErr)
}

// ---------------------------------------------------------------------------
// 12. CURSO CONCLUÍDO (coleção real "lesson_progress" e "classroom_lesson_progress")
// ---------------------------------------------------------------------------
try {
  onRecordAfterCreateSuccess((e) => {
    try {
      const rec = e.record
      if (!rec) {
        e.next()
        return
      }
      const status = rec.getString('status')
      if (status !== 'concluida') {
        e.next()
        return
      }

      const userId = rec.getString('user')
      if (!userId) {
        e.next()
        return
      }

      const lessonId = rec.getString('lesson')
      if (!lessonId) {
        e.next()
        return
      }

      let courseId = ''
      try {
        const l = $app.findRecordById('classroom_lessons', lessonId)
        if (l) {
          courseId = l.getString('course_id') || l.getString('course') || ''
        }
      } catch (_) {}

      if (!courseId) {
        e.next()
        return
      }

      // Checa se todas as aulas do curso foram concluídas pelo aluno
      let totalLessons = 0
      let completedLessons = 0
      try {
        const allCourseLessons = $app.findRecordsByFilter(
          'classroom_lessons',
          'course_id = "' + courseId + '" || course = "' + courseId + '"',
          '',
          500,
          0,
        )
        totalLessons = allCourseLessons.length

        if (totalLessons > 0) {
          const lessonIds = allCourseLessons.map((it) => it.id)
          // Conta quantas o aluno já concluiu
          let filterOr = []
          for (let li = 0; li < Math.min(lessonIds.length, 50); li++) {
            filterOr.push('lesson = "' + lessonIds[li] + '"')
          }
          const filterStr =
            'user = "' + userId + '" && status = "concluida" && (' + filterOr.join(' || ') + ')'
          const done = $app.findRecordsByFilter('lesson_progress', filterStr, '', 500, 0)
          completedLessons = done.length
        }
      } catch (_) {}

      if (totalLessons <= 0 || completedLessons < totalLessons) {
        e.next()
        return
      }

      const maskName = (name) => {
        const str = String(name || '').trim()
        if (!str) return 'sem_nome'
        const parts = str.split(' ')
        return parts[0].slice(0, 2) + '*** ' + (parts[parts.length - 1] || '').slice(0, 1) + '.'
      }

      const maskEmail = (email) => {
        const str = String(email || '').trim()
        if (!str || str.indexOf('@') === -1) return 'sem_email'
        const parts = str.split('@')
        const local = parts[0]
        const maskedLocal = local.length <= 2 ? local[0] + '*' : local.slice(0, 2) + '***'
        return maskedLocal + '@' + parts[1]
      }

      const dispatchCrm = (eventType, payloadData, maskedContext) => {
        try {
          const payload = Object.assign({}, payloadData || {})
          $http.send({
            url: 'http://127.0.0.1:8090/backend/v1/crm/dispatch',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({ event_type: eventType, payload: payload }),
            timeout: 8,
          })
          console.log(
            '[CRM New Events] evento "' +
              eventType +
              '" despachado (' +
              String(maskedContext || '') +
              ')',
          )
        } catch (err) {
          console.warn(
            '[CRM New Events] falha silenciosa ao despachar "' +
              eventType +
              '" (' +
              String(maskedContext || '') +
              '): ' +
              String(err),
          )
        }
      }

      let userName = ''
      let userEmail = ''
      let userPhone = ''
      try {
        const u = $app.findRecordById('users', userId)
        if (u) {
          userName = u.getString('name') || ''
          userEmail = u.getString('email') || ''
          userPhone = u.getString('phone') || ''
        }
      } catch (_) {}

      let courseTitle = ''
      try {
        const c = $app.findRecordById('courses', courseId)
        if (c) courseTitle = c.getString('title') || ''
      } catch (_) {}

      const eventDate =
        rec.getString('completed_at') || rec.getString('created') || new Date().toISOString()
      const payloadData = {
        id: userId,
        nome: userName || 'Aluno Graduado',
        email: userEmail || '',
        whatsapp: userPhone || '',
        evento: 'curso_concluido',
        valor: 0,
        data: eventDate,
        curso_interesse: courseTitle || courseId,
        progresso: 100,
        origem: 'lesson_progress_completed_100',
      }

      const masked = 'aluno=' + maskName(userName) + ' email=' + maskEmail(userEmail)
      dispatchCrm('curso_concluido', payloadData, masked)
    } catch (err) {
      console.warn('[CRM New Events] erro no hook lesson_progress curso_concluido:', err)
    } finally {
      e.next()
    }
  }, 'lesson_progress')
} catch (hookErr) {
  console.warn('[CRM New Events] erro ao registrar hook lesson_progress curso_concluido:', hookErr)
}
