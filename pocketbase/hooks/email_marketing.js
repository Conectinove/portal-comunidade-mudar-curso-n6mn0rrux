/// <reference path="../pb_data/types.d.ts" />

/**
 * Endpoints server-side para E-mail Marketing:
 * - POST /backend/v1/email-marketing/test: testa credenciais do provedor (Brevo, Mailchimp, ActiveCampaign, Webhook)
 * - POST /backend/v1/email-marketing/sync: sincroniza contato e grava log em email_marketing_logs
 */

routerAdd('POST', '/backend/v1/email-marketing/test', (e) => {
  const admin = e.auth
  // Permite chamada apenas por admins autenticados
  if (!admin || (admin.get('role') !== 'admin_master' && admin.get('role') !== 'admin')) {
    return e.json(403, { error: 'Acesso não autorizado' })
  }

  const reqInfo = e.requestInfo()
  const body = reqInfo.body || {}

  const provider = (body.provider || 'webhook').toLowerCase().trim()
  const apiKey = (body.apiKey || '').trim()
  const listId = (body.listId || '').trim()
  const webhookUrl = (body.webhookUrl || '').trim()
  const apiEndpoint = (body.apiEndpoint || '').trim()

  const startTime = Date.now()

  try {
    if (provider === 'webhook') {
      if (!webhookUrl || !webhookUrl.startsWith('http')) {
        return e.json(400, { error: 'URL do Webhook inválida' })
      }

      const res = $http.send({
        url: webhookUrl,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'test_connection',
          timestamp: new Date().toISOString(),
          portal: 'MudarCurso',
        }),
        timeout: 10,
      })

      const elapsed = Date.now() - startTime
      if (res.statusCode >= 200 && res.statusCode < 400) {
        return e.json(200, {
          success: true,
          provider: 'webhook',
          statusCode: res.statusCode,
          responseTimeMs: elapsed,
          message: 'Webhook respondeu com sucesso (HTTP ' + res.statusCode + ')',
        })
      } else {
        return e.json(200, {
          success: false,
          provider: 'webhook',
          statusCode: res.statusCode,
          responseTimeMs: elapsed,
          error: 'Webhook retornou status HTTP ' + res.statusCode,
        })
      }
    }

    if (provider === 'brevo') {
      if (!apiKey) {
        return e.json(400, { error: 'Chave de API do Brevo não informada' })
      }

      // Se informou listId, valida a lista
      let testUrl = 'https://api.brevo.com/v3/account'
      if (listId) {
        testUrl = 'https://api.brevo.com/v3/contacts/lists/' + encodeURIComponent(listId)
      }

      const res = $http.send({
        url: testUrl,
        method: 'GET',
        headers: {
          'api-key': apiKey,
          Accept: 'application/json',
        },
        timeout: 10,
      })

      const elapsed = Date.now() - startTime
      if (res.statusCode === 200) {
        let details = {}
        try {
          details = JSON.parse(res.raw)
        } catch (_) {}

        return e.json(200, {
          success: true,
          provider: 'brevo',
          statusCode: res.statusCode,
          responseTimeMs: elapsed,
          listName: details.name || details.companyName || 'Conta Ativa',
          message: 'Conectado com sucesso à API do Brevo!',
        })
      } else {
        return e.json(200, {
          success: false,
          provider: 'brevo',
          statusCode: res.statusCode,
          responseTimeMs: elapsed,
          error:
            'Brevo retornou status HTTP ' +
            res.statusCode +
            ' (verifique a API key ou ID da lista)',
        })
      }
    }

    if (provider === 'mailchimp') {
      if (!apiKey) {
        return e.json(400, { error: 'Chave de API do Mailchimp não informada' })
      }

      // Extrai datacenter da chave (ex: xxxx-us21)
      const parts = apiKey.split('-')
      const dc = parts.length > 1 ? parts[1] : 'us1'
      let testUrl = 'https://' + dc + '.api.mailchimp.com/3.0/ping'
      if (listId) {
        testUrl = 'https://' + dc + '.api.mailchimp.com/3.0/lists/' + encodeURIComponent(listId)
      }

      const res = $http.send({
        url: testUrl,
        method: 'GET',
        headers: {
          Authorization: 'apikey ' + apiKey,
          Accept: 'application/json',
        },
        timeout: 10,
      })

      const elapsed = Date.now() - startTime
      if (res.statusCode === 200) {
        let details = {}
        try {
          details = JSON.parse(res.raw)
        } catch (_) {}

        return e.json(200, {
          success: true,
          provider: 'mailchimp',
          statusCode: res.statusCode,
          responseTimeMs: elapsed,
          listName: details.name || 'Conexão Ping OK',
          message: 'Conectado com sucesso ao Mailchimp (' + dc + ')!',
        })
      } else {
        return e.json(200, {
          success: false,
          provider: 'mailchimp',
          statusCode: res.statusCode,
          responseTimeMs: elapsed,
          error:
            'Mailchimp retornou status HTTP ' +
            res.statusCode +
            ' (verifique chave de API e prefixo do datacenter)',
        })
      }
    }

    if (provider === 'activecampaign') {
      if (!apiKey || !apiEndpoint) {
        return e.json(400, { error: 'Chave de API e URL da Conta ActiveCampaign são obrigatórias' })
      }

      const cleanEndpoint = apiEndpoint.replace(/\/+$/, '')
      let testUrl = cleanEndpoint + '/api/3/users/me'
      if (listId) {
        testUrl = cleanEndpoint + '/api/3/lists/' + encodeURIComponent(listId)
      }

      const res = $http.send({
        url: testUrl,
        method: 'GET',
        headers: {
          'Api-Token': apiKey,
          Accept: 'application/json',
        },
        timeout: 10,
      })

      const elapsed = Date.now() - startTime
      if (res.statusCode === 200) {
        let details = {}
        try {
          details = JSON.parse(res.raw)
        } catch (_) {}

        return e.json(200, {
          success: true,
          provider: 'activecampaign',
          statusCode: res.statusCode,
          responseTimeMs: elapsed,
          listName: details.list?.name || 'Conta Conectada',
          message: 'Conectado com sucesso ao ActiveCampaign!',
        })
      } else {
        return e.json(200, {
          success: false,
          provider: 'activecampaign',
          statusCode: res.statusCode,
          responseTimeMs: elapsed,
          error: 'ActiveCampaign retornou status HTTP ' + res.statusCode,
        })
      }
    }

    return e.json(400, { error: 'Provedor desconhecido' })
  } catch (err) {
    const elapsed = Date.now() - startTime
    return e.json(200, {
      success: false,
      provider,
      responseTimeMs: elapsed,
      error: 'Erro de rede ao conectar com provedor: ' + (err.message || String(err)),
    })
  }
})

routerAdd('POST', '/backend/v1/email-marketing/sync', (e) => {
  const reqInfo = e.requestInfo()
  const body = reqInfo.body || {}

  const {
    provider = 'webhook',
    apiKey,
    listId,
    webhookUrl,
    apiEndpoint,
    eventType = 'lead_captado',
    email,
    name = '',
    phone = '',
    tags = [],
    customFields = {},
    isResend = false,
  } = body

  if (!email) {
    return e.json(400, { error: 'E-mail do contato é obrigatório' })
  }

  const startTime = Date.now()
  let statusCode = 0
  let status = 'error'
  let responseBody = ''
  let errorMessage = ''

  try {
    if (provider === 'webhook' && webhookUrl) {
      const res = $http.send({
        url: webhookUrl,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: eventType,
          contact: {
            email,
            name,
            phone,
            tags,
            ...customFields,
          },
          portal: 'MudarCurso',
          timestamp: new Date().toISOString(),
        }),
        timeout: 10,
      })
      statusCode = res.statusCode
      responseBody = (res.raw || '').slice(0, 500)
      if (res.statusCode >= 200 && res.statusCode < 400) {
        status = 'success'
      } else {
        errorMessage = 'Webhook retornou HTTP ' + res.statusCode
      }
    } else if (provider === 'brevo' && apiKey) {
      const payload = {
        email,
        attributes: {
          NOME: name,
          WHATSAPP: phone,
          TAGS: (tags || []).join(','),
        },
        updateEnabled: true,
      }
      if (listId && !isNaN(Number(listId))) {
        payload.listIds = [Number(listId)]
      }

      const res = $http.send({
        url: 'https://api.brevo.com/v3/contacts',
        method: 'POST',
        headers: {
          'api-key': apiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        timeout: 10,
      })
      statusCode = res.statusCode
      responseBody = (res.raw || '').slice(0, 500)
      // 201 Created ou 204 No Content
      if (res.statusCode === 201 || res.statusCode === 204) {
        status = 'success'
      } else if (res.statusCode === 400 && responseBody.indexOf('duplicate_parameter') !== -1) {
        // Já existe, atualizou
        status = 'success'
      } else {
        errorMessage = 'Brevo retornou status ' + res.statusCode
      }
    } else if (provider === 'mailchimp' && apiKey && listId) {
      const parts = apiKey.split('-')
      const dc = parts.length > 1 ? parts[1] : 'us1'
      const url =
        'https://' + dc + '.api.mailchimp.com/3.0/lists/' + encodeURIComponent(listId) + '/members'

      const res = $http.send({
        url,
        method: 'POST',
        headers: {
          Authorization: 'apikey ' + apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email_address: email,
          status: 'subscribed',
          merge_fields: {
            FNAME: name,
            PHONE: phone,
          },
          tags: tags,
        }),
        timeout: 10,
      })
      statusCode = res.statusCode
      responseBody = (res.raw || '').slice(0, 500)
      if (res.statusCode === 200 || res.statusCode === 201) {
        status = 'success'
      } else {
        errorMessage = 'Mailchimp retornou status ' + res.statusCode
      }
    } else if (provider === 'activecampaign' && apiKey && apiEndpoint) {
      const cleanEndpoint = apiEndpoint.replace(/\/+$/, '')
      const res = $http.send({
        url: cleanEndpoint + '/api/3/contacts',
        method: 'POST',
        headers: {
          'Api-Token': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contact: {
            email,
            firstName: name,
            phone,
          },
        }),
        timeout: 10,
      })
      statusCode = res.statusCode
      responseBody = (res.raw || '').slice(0, 500)
      if (res.statusCode === 200 || res.statusCode === 201) {
        status = 'success'
      } else {
        errorMessage = 'ActiveCampaign retornou status ' + res.statusCode
      }
    } else {
      errorMessage = 'Configuração incompleta para sincronização'
    }
  } catch (err) {
    errorMessage = 'Exceção de envio: ' + (err.message || String(err))
  }

  const elapsed = Date.now() - startTime

  // Grava log na coleção email_marketing_logs
  try {
    const logsCol = $app.findCollectionByNameOrId('email_marketing_logs')
    if (logsCol) {
      const record = new Record(logsCol)
      record.set('provider', provider)
      record.set('event_type', eventType)
      record.set('contact_email', email)
      record.set('contact_name', name)
      record.set('tags', tags || [])
      record.set('status', status)
      record.set('status_code', statusCode)
      record.set('response_time_ms', elapsed)
      record.set('response_body', responseBody)
      record.set('error_message', errorMessage)
      record.set('is_test', false)
      record.set('is_resend', Boolean(isResend))
      $app.save(record)
    }
  } catch (logErr) {
    console.warn('[email_marketing_sync] Falha ao gravar log:', logErr)
  }

  return e.json(200, {
    success: status === 'success',
    status,
    statusCode,
    responseTimeMs: elapsed,
    error: errorMessage || undefined,
  })
})

/**
 * GATILHOS AUTOMÁTICOS EM TEMPO REAL PARA OS 5 EVENTOS:
 * 1. lead_captado: newsletter_leads & landing_leads
 * 2. cadastro_conta: users
 * 3. quiz_concluido: career_quiz_results
 * 4. checkout_iniciado: central_post_events (checkout_open)
 * 5. matricula_paga: enrollments & course_payments
 *
 * REGRA POCKETBASE JSVM: NENHUMA função ou variável de topo é acessada
 * dentro de callbacks. TODA a lógica, helpers de envio e variáveis são
 * declaradas INLINE dentro de cada callback de onRecordAfterCreateSuccess / onRecordAfterUpdateSuccess.
 */

// 1. LEAD CAPTADO: newsletter_leads
onRecordAfterCreateSuccess((e) => {
  try {
    const record = e.record
    const email = record.get('email')
    if (email && typeof email === 'string' && email.includes('@')) {
      let cfg = null
      try {
        const settingRec = $app.findFirstRecordByFilter(
          'app_settings',
          'key = "email_marketing_config"',
        )
        if (settingRec) {
          const val = settingRec.get('value_text')
          if (val) cfg = JSON.parse(val)
        }
      } catch (setErr) {
        /* ignore */
      }

      if (cfg && cfg.enabled && cfg.events?.lead_captado !== false) {
        const provider = cfg.provider || 'webhook'
        const apiKey = cfg.apiKey || ''
        const webhookUrl = cfg.webhookUrl || ''
        const listId = cfg.listId || ''
        const name = record.get('name') || record.get('nome') || ''
        const phone = record.get('whatsapp') || record.get('phone') || ''

        const canSend = (provider === 'webhook' && webhookUrl) || (provider !== 'webhook' && apiKey)
        if (canSend) {
          let status = 'error'
          let statusCode = 0
          let errorMessage = ''
          let respBody = ''
          const t0 = Date.now()

          if (provider === 'webhook') {
            try {
              const res = $http.send({
                url: webhookUrl,
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  event: 'lead_captado',
                  email,
                  name,
                  phone,
                  tags: ['newsletter-lead'],
                  timestamp: new Date().toISOString(),
                }),
                timeout: 10,
              })
              statusCode = res.statusCode
              respBody = res.raw || ''
              if (statusCode >= 200 && statusCode < 300) status = 'success'
              else errorMessage = 'HTTP ' + statusCode
            } catch (err) {
              errorMessage = err.message || 'Falha webhook'
            }
          } else if (provider === 'brevo') {
            try {
              const payload = {
                email,
                attributes: { NOME: name, WHATSAPP: phone },
                updateEnabled: true,
              }
              if (listId) {
                const numId = parseInt(listId, 10)
                if (!isNaN(numId)) payload.listIds = [numId]
              }
              const res = $http.send({
                url: 'https://api.brevo.com/v3/contacts',
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'api-key': apiKey,
                },
                body: JSON.stringify(payload),
                timeout: 10,
              })
              statusCode = res.statusCode
              respBody = res.raw || ''
              if (statusCode >= 200 && statusCode < 300) status = 'success'
              else errorMessage = 'Brevo HTTP ' + statusCode
            } catch (err) {
              errorMessage = err.message || 'Falha Brevo'
            }
          }

          const elapsed = Date.now() - t0
          try {
            const logsCol = $app.findCollectionByNameOrId('email_marketing_logs')
            if (logsCol) {
              const log = new Record(logsCol)
              log.set('provider', provider)
              log.set('event_type', 'lead_captado')
              log.set('contact_email', email)
              log.set('contact_name', name)
              log.set('tags', ['newsletter-lead'])
              log.set('status', status)
              log.set('status_code', statusCode)
              log.set('response_time_ms', elapsed)
              log.set('response_body', respBody)
              log.set('error_message', errorMessage)
              log.set('is_test', false)
              log.set('is_resend', false)
              $app.save(log)
            }
          } catch (lErr) {
            /* ignore */
          }
        }
      }
    }
  } catch (globalErr) {
    console.warn('[hook:lead_captado] Erro:', globalErr)
  } finally {
    e.next()
  }
}, 'newsletter_leads')

// 2. CADASTRO DE CONTA: users
onRecordAfterCreateSuccess((e) => {
  try {
    const record = e.record
    const email = record.get('email')
    if (email && typeof email === 'string' && email.includes('@')) {
      let cfg = null
      try {
        const settingRec = $app.findFirstRecordByFilter(
          'app_settings',
          'key = "email_marketing_config"',
        )
        if (settingRec) {
          const val = settingRec.get('value_text')
          if (val) cfg = JSON.parse(val)
        }
      } catch (setErr) {
        /* ignore */
      }

      if (cfg && cfg.enabled && cfg.events?.cadastro_conta !== false) {
        const provider = cfg.provider || 'webhook'
        const apiKey = cfg.apiKey || ''
        const webhookUrl = cfg.webhookUrl || ''
        const listId = cfg.listId || ''
        const name = record.get('name') || ''

        const canSend = (provider === 'webhook' && webhookUrl) || (provider !== 'webhook' && apiKey)
        if (canSend) {
          let status = 'error'
          let statusCode = 0
          let errorMessage = ''
          let respBody = ''
          const t0 = Date.now()

          if (provider === 'webhook') {
            try {
              const res = $http.send({
                url: webhookUrl,
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  event: 'cadastro_conta',
                  email,
                  name,
                  tags: ['membro-comunidade', 'novo-usuario'],
                  timestamp: new Date().toISOString(),
                }),
                timeout: 10,
              })
              statusCode = res.statusCode
              respBody = res.raw || ''
              if (statusCode >= 200 && statusCode < 300) status = 'success'
              else errorMessage = 'HTTP ' + statusCode
            } catch (err) {
              errorMessage = err.message || 'Falha webhook'
            }
          } else if (provider === 'brevo') {
            try {
              const payload = {
                email,
                attributes: { NOME: name },
                updateEnabled: true,
              }
              if (listId) {
                const numId = parseInt(listId, 10)
                if (!isNaN(numId)) payload.listIds = [numId]
              }
              const res = $http.send({
                url: 'https://api.brevo.com/v3/contacts',
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'api-key': apiKey,
                },
                body: JSON.stringify(payload),
                timeout: 10,
              })
              statusCode = res.statusCode
              respBody = res.raw || ''
              if (statusCode >= 200 && statusCode < 300) status = 'success'
              else errorMessage = 'Brevo HTTP ' + statusCode
            } catch (err) {
              errorMessage = err.message || 'Falha Brevo'
            }
          }

          const elapsed = Date.now() - t0
          try {
            const logsCol = $app.findCollectionByNameOrId('email_marketing_logs')
            if (logsCol) {
              const log = new Record(logsCol)
              log.set('provider', provider)
              log.set('event_type', 'cadastro_conta')
              log.set('contact_email', email)
              log.set('contact_name', name)
              log.set('tags', ['membro-comunidade', 'novo-usuario'])
              log.set('status', status)
              log.set('status_code', statusCode)
              log.set('response_time_ms', elapsed)
              log.set('response_body', respBody)
              log.set('error_message', errorMessage)
              log.set('is_test', false)
              log.set('is_resend', false)
              $app.save(log)
            }
          } catch (lErr) {
            /* ignore */
          }
        }
      }
    }
  } catch (globalErr) {
    console.warn('[hook:cadastro_conta] Erro:', globalErr)
  } finally {
    e.next()
  }
}, 'users')

// 3. QUIZ CONCLUÍDO: career_quiz_results
onRecordAfterCreateSuccess((e) => {
  try {
    const record = e.record
    const email = record.get('email')
    if (email && typeof email === 'string' && email.includes('@')) {
      let cfg = null
      try {
        const settingRec = $app.findFirstRecordByFilter(
          'app_settings',
          'key = "email_marketing_config"',
        )
        if (settingRec) {
          const val = settingRec.get('value_text')
          if (val) cfg = JSON.parse(val)
        }
      } catch (setErr) {
        /* ignore */
      }

      if (cfg && cfg.enabled && cfg.events?.quiz_concluido !== false) {
        const provider = cfg.provider || 'webhook'
        const apiKey = cfg.apiKey || ''
        const webhookUrl = cfg.webhookUrl || ''
        const name = record.get('name') || ''
        const careerInterest = record.get('career_title') || record.get('dominant_track') || ''

        const canSend = (provider === 'webhook' && webhookUrl) || (provider !== 'webhook' && apiKey)
        if (canSend) {
          let status = 'error'
          let statusCode = 0
          let errorMessage = ''
          let respBody = ''
          const t0 = Date.now()

          if (provider === 'webhook') {
            try {
              const res = $http.send({
                url: webhookUrl,
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  event: 'quiz_concluido',
                  email,
                  name,
                  careerInterest,
                  tags: ['quiz-concluido', 'carreiras'],
                  timestamp: new Date().toISOString(),
                }),
                timeout: 10,
              })
              statusCode = res.statusCode
              respBody = res.raw || ''
              if (statusCode >= 200 && statusCode < 300) status = 'success'
              else errorMessage = 'HTTP ' + statusCode
            } catch (err) {
              errorMessage = err.message || 'Falha webhook'
            }
          }

          const elapsed = Date.now() - t0
          try {
            const logsCol = $app.findCollectionByNameOrId('email_marketing_logs')
            if (logsCol) {
              const log = new Record(logsCol)
              log.set('provider', provider)
              log.set('event_type', 'quiz_concluido')
              log.set('contact_email', email)
              log.set('contact_name', name)
              log.set('tags', ['quiz-concluido', 'carreiras'])
              log.set('status', status)
              log.set('status_code', statusCode)
              log.set('response_time_ms', elapsed)
              log.set('response_body', respBody)
              log.set('error_message', errorMessage)
              log.set('is_test', false)
              log.set('is_resend', false)
              $app.save(log)
            }
          } catch (lErr) {
            /* ignore */
          }
        }
      }
    }
  } catch (globalErr) {
    console.warn('[hook:quiz_concluido] Erro:', globalErr)
  } finally {
    e.next()
  }
}, 'career_quiz_results')

// 4. CHECKOUT INICIADO: central_post_events
onRecordAfterCreateSuccess((e) => {
  try {
    const record = e.record
    const evType = record.get('event_type')
    if (evType === 'checkout_open') {
      const email =
        record.get('email') || record.get('contact_email') || record.get('metadata')?.email
      if (email && typeof email === 'string' && email.includes('@')) {
        let cfg = null
        try {
          const settingRec = $app.findFirstRecordByFilter(
            'app_settings',
            'key = "email_marketing_config"',
          )
          if (settingRec) {
            const val = settingRec.get('value_text')
            if (val) cfg = JSON.parse(val)
          }
        } catch (setErr) {
          /* ignore */
        }

        if (cfg && cfg.enabled && cfg.events?.checkout_iniciado !== false) {
          const provider = cfg.provider || 'webhook'
          const apiKey = cfg.apiKey || ''
          const webhookUrl = cfg.webhookUrl || ''

          const canSend =
            (provider === 'webhook' && webhookUrl) || (provider !== 'webhook' && apiKey)
          if (canSend && provider === 'webhook') {
            let status = 'error'
            let statusCode = 0
            let errorMessage = ''
            let respBody = ''
            const t0 = Date.now()

            try {
              const res = $http.send({
                url: webhookUrl,
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  event: 'checkout_iniciado',
                  email,
                  post: record.get('post'),
                  tags: ['checkout-aberto', 'carrinho-ativo'],
                  timestamp: new Date().toISOString(),
                }),
                timeout: 10,
              })
              statusCode = res.statusCode
              respBody = res.raw || ''
              if (statusCode >= 200 && statusCode < 300) status = 'success'
              else errorMessage = 'HTTP ' + statusCode
            } catch (err) {
              errorMessage = err.message || 'Falha webhook'
            }

            const elapsed = Date.now() - t0
            try {
              const logsCol = $app.findCollectionByNameOrId('email_marketing_logs')
              if (logsCol) {
                const log = new Record(logsCol)
                log.set('provider', provider)
                log.set('event_type', 'checkout_iniciado')
                log.set('contact_email', email)
                log.set('tags', ['checkout-aberto', 'carrinho-ativo'])
                log.set('status', status)
                log.set('status_code', statusCode)
                log.set('response_time_ms', elapsed)
                log.set('response_body', respBody)
                log.set('error_message', errorMessage)
                log.set('is_test', false)
                log.set('is_resend', false)
                $app.save(log)
              }
            } catch (lErr) {
              /* ignore */
            }
          }
        }
      }
    }
  } catch (globalErr) {
    console.warn('[hook:checkout_iniciado] Erro:', globalErr)
  } finally {
    e.next()
  }
}, 'central_post_events')

// 5. MATRÍCULA PAGA: course_payments
onRecordAfterUpdateSuccess((e) => {
  try {
    const record = e.record
    const st = (record.get('status') || '').toLowerCase()
    if (st === 'paid' || st === 'confirmed' || st === 'paga') {
      let email = record.get('customer_email') || record.get('email')
      let name = record.get('customer_name') || ''
      const userId = record.get('user')

      if (!email && userId) {
        try {
          const uRec = $app.findRecordById('users', userId)
          if (uRec) {
            email = uRec.get('email')
            if (!name) name = uRec.get('name')
          }
        } catch (uErr) {
          /* ignore */
        }
      }

      if (email && typeof email === 'string' && email.includes('@')) {
        let cfg = null
        try {
          const settingRec = $app.findFirstRecordByFilter(
            'app_settings',
            'key = "email_marketing_config"',
          )
          if (settingRec) {
            const val = settingRec.get('value_text')
            if (val) cfg = JSON.parse(val)
          }
        } catch (setErr) {
          /* ignore */
        }

        if (cfg && cfg.enabled && cfg.events?.matricula_paga !== false) {
          const provider = cfg.provider || 'webhook'
          const apiKey = cfg.apiKey || ''
          const webhookUrl = cfg.webhookUrl || ''
          const listId = cfg.listId || ''

          const canSend =
            (provider === 'webhook' && webhookUrl) || (provider !== 'webhook' && apiKey)
          if (canSend) {
            let status = 'error'
            let statusCode = 0
            let errorMessage = ''
            let respBody = ''
            const t0 = Date.now()

            if (provider === 'webhook') {
              try {
                const res = $http.send({
                  url: webhookUrl,
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    event: 'matricula_paga',
                    email,
                    name,
                    course: record.get('course'),
                    amount: record.get('amount'),
                    tags: ['aluno-matriculado', 'cliente-ativo'],
                    timestamp: new Date().toISOString(),
                  }),
                  timeout: 10,
                })
                statusCode = res.statusCode
                respBody = res.raw || ''
                if (statusCode >= 200 && statusCode < 300) status = 'success'
                else errorMessage = 'HTTP ' + statusCode
              } catch (err) {
                errorMessage = err.message || 'Falha webhook'
              }
            } else if (provider === 'brevo') {
              try {
                const payload = {
                  email,
                  attributes: { NOME: name },
                  updateEnabled: true,
                }
                if (listId) {
                  const numId = parseInt(listId, 10)
                  if (!isNaN(numId)) payload.listIds = [numId]
                }
                const res = $http.send({
                  url: 'https://api.brevo.com/v3/contacts',
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'api-key': apiKey,
                  },
                  body: JSON.stringify(payload),
                  timeout: 10,
                })
                statusCode = res.statusCode
                respBody = res.raw || ''
                if (statusCode >= 200 && statusCode < 300) status = 'success'
                else errorMessage = 'Brevo HTTP ' + statusCode
              } catch (err) {
                errorMessage = err.message || 'Falha Brevo'
              }
            }

            const elapsed = Date.now() - t0
            try {
              const logsCol = $app.findCollectionByNameOrId('email_marketing_logs')
              if (logsCol) {
                const log = new Record(logsCol)
                log.set('provider', provider)
                log.set('event_type', 'matricula_paga')
                log.set('contact_email', email)
                log.set('contact_name', name)
                log.set('tags', ['aluno-matriculado', 'cliente-ativo'])
                log.set('status', status)
                log.set('status_code', statusCode)
                log.set('response_time_ms', elapsed)
                log.set('response_body', respBody)
                log.set('error_message', errorMessage)
                log.set('is_test', false)
                log.set('is_resend', false)
                $app.save(log)
              }
            } catch (lErr) {
              /* ignore */
            }
          }
        }
      }
    }
  } catch (globalErr) {
    console.warn('[hook:matricula_paga] Erro:', globalErr)
  } finally {
    e.next()
  }
}, 'course_payments')
