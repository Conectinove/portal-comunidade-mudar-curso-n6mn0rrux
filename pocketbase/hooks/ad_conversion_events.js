// pocketbase/hooks/ad_conversion_events.js
// Eventos de conversão para as plataformas de anúncios configuradas na
// Central de Integrações (app_settings.key = 'ad_platforms_config').
//
// Gatilhos (sem tocar em asaas_central_product_checkout.js, suri_integration.js
// nem crm_webhook_leads.js — apenas escutamos os registros que produzem):
//   1. Compra na Central: central_post_events com event_type='checkout_purchase'
//      (gravado pelo frontend após o checkout R$497 via asaas_central_product_checkout.js)
//   2. Compra de curso por matrícula: course_payments com status pago (create/update)
//   3. Cadastro de usuário: novo registro em users
//
// No-op silencioso quando ad_platforms_config está vazio/sem IDs. Meta CAPI
// exige access_token em integrations_settings (provider='meta_pixel'); sem
// token, pula silenciosamente (o frontend dispara via pixel do navegador).
// IMPORTANTE (JSVM): TODOS os helpers são INLINE em cada callback — constantes
// e funções no topo do arquivo não são visíveis dentro dos callbacks.

// 1. COMPRA NA CENTRAL (checkout R$497 via asaas_central_product_checkout.js)
onRecordAfterCreateSuccess((e) => {
  try {
    const rec = e.record
    if (!rec || rec.getString('event_type') !== 'checkout_purchase') {
      e.next()
      return
    }
    // Inline: carregar ad_platforms_config (no-op silencioso quando vazio)
    let metaPixelId = ''
    try {
      const sRec = $app.findFirstRecordByFilter('app_settings', "key = 'ad_platforms_config'")
      const raw = sRec ? sRec.getString('value_text') || '' : ''
      if (raw.trim()) {
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object') {
          metaPixelId = String(parsed.meta_pixel_id || '').trim()
        }
      }
    } catch (_) {}
    if (!metaPixelId) {
      e.next()
      return
    }
    let metadata = {}
    try {
      metadata = JSON.parse(rec.getString('metadata') || '{}') || {}
    } catch (_) {}
    const value = Number(metadata.total_price || metadata.product_price || 0)
    const eventId = 'cpe_' + rec.id
    // Inline: token Meta CAPI
    let token = ''
    try {
      const mRec = $app.findFirstRecordByData('integrations_settings', 'provider', 'meta_pixel')
      if (mRec) {
        const mCfg = JSON.parse(mRec.getString('extra_config') || '{}') || {}
        if (mCfg.enabled !== false) token = String(mCfg.access_token || '').trim()
      }
    } catch (_) {}
    if (token) {
      try {
        $http.send({
          url: 'https://graph.facebook.com/v18.0/' + metaPixelId + '/events?access_token=' + token,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            data: [
              {
                event_name: 'Purchase',
                event_time: Math.floor(Date.now() / 1000),
                event_id: eventId,
                action_source: 'website',
                user_data: { em: [] },
                custom_data: {
                  currency: 'BRL',
                  value: value,
                  source_app: 'Portal Comunidade MudarCurso',
                  produto: String(metadata.product_title || ''),
                },
              },
            ],
          }),
          timeout: 10,
        })
        console.log(
          '[AdConversions] Meta CAPI Purchase disparado (' + eventId + ', R$ ' + value + ')',
        )
      } catch (err) {
        console.warn('[AdConversions] falha silenciosa Purchase central: ' + String(err))
      }
    } else {
      console.log(
        '[AdConversions] Purchase (' +
          eventId +
          ', R$ ' +
          value +
          ') registrado — Meta CAPI sem access_token (frontend dispara via pixel)',
      )
    }
  } catch (err) {
    console.warn('[AdConversions] erro no hook central_post_events: ' + String(err))
  } finally {
    e.next()
  }
}, 'central_post_events')

// 2. COMPRA DE CURSO POR MATRÍCULA (course_payments pago — create e update)
function adConvHookCoursePayments(e) {
  try {
    const rec = e.record
    // Inline: status pago
    const s = String(rec.getString('status') || '').toLowerCase()
    const paid = ['paid', 'confirmed', 'received', 'confirmado', 'pago', 'recebido', 'aprovado']
    let isPaid = false
    for (let i = 0; i < paid.length; i++) {
      if (s === paid[i]) {
        isPaid = true
        break
      }
    }
    if (!isPaid) {
      e.next()
      return
    }
    // Inline: e-mail do comprador
    let email = ''
    try {
      const userId = rec.getString('user') || ''
      if (userId) {
        const u = $app.findRecordById('users', userId)
        if (u) email = u.getString('email') || ''
      }
    } catch (_) {}
    // Inline: carregar ad_platforms_config (no-op silencioso quando vazio)
    let metaPixelId = ''
    try {
      const sRec = $app.findFirstRecordByFilter('app_settings', "key = 'ad_platforms_config'")
      const raw = sRec ? sRec.getString('value_text') || '' : ''
      if (raw.trim()) {
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object') {
          metaPixelId = String(parsed.meta_pixel_id || '').trim()
        }
      }
    } catch (_) {}
    if (!metaPixelId) {
      e.next()
      return
    }
    const value = Number(rec.getFloat('amount') || 497)
    const eventId = 'cp_' + rec.id
    // Inline: título do curso (relation → courses)
    let courseTitle = ''
    try {
      const courseId = rec.getString('course') || ''
      if (courseId) {
        const c = $app.findRecordById('courses', courseId)
        if (c) courseTitle = c.getString('title') || ''
      }
    } catch (_) {}
    // Inline: token Meta CAPI
    let token = ''
    try {
      const mRec = $app.findFirstRecordByData('integrations_settings', 'provider', 'meta_pixel')
      if (mRec) {
        const mCfg = JSON.parse(mRec.getString('extra_config') || '{}') || {}
        if (mCfg.enabled !== false) token = String(mCfg.access_token || '').trim()
      }
    } catch (_) {}
    if (token) {
      try {
        const em = String(email || '')
          .toLowerCase()
          .trim()
        $http.send({
          url: 'https://graph.facebook.com/v18.0/' + metaPixelId + '/events?access_token=' + token,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            data: [
              {
                event_name: 'Purchase',
                event_time: Math.floor(Date.now() / 1000),
                event_id: eventId,
                action_source: 'website',
                user_data: { em: em ? [em] : [] },
                custom_data: {
                  currency: 'BRL',
                  value: value,
                  source_app: 'Portal Comunidade MudarCurso',
                  curso: courseTitle,
                },
              },
            ],
          }),
          timeout: 10,
        })
        console.log(
          '[AdConversions] Meta CAPI Purchase disparado (' + eventId + ', R$ ' + value + ')',
        )
      } catch (err) {
        console.warn('[AdConversions] falha silenciosa Meta CAPI: ' + String(err))
      }
    } else {
      console.log(
        '[AdConversions] Purchase (' +
          eventId +
          ', R$ ' +
          value +
          ') registrado — Meta CAPI sem access_token (frontend dispara via pixel)',
      )
    }
  } catch (err) {
    console.warn('[AdConversions] erro no hook course_payments: ' + String(err))
  } finally {
    e.next()
  }
}

onRecordAfterCreateSuccess(adConvHookCoursePayments, 'course_payments')
onRecordAfterUpdateSuccess(adConvHookCoursePayments, 'course_payments')

// 3. CADASTRO DE USUÁRIO → CompleteRegistration
onRecordAfterCreateSuccess((e) => {
  try {
    const rec = e.record
    if (!rec) {
      e.next()
      return
    }
    // Inline: carregar ad_platforms_config (no-op silencioso quando vazio)
    let metaPixelId = ''
    try {
      const sRec = $app.findFirstRecordByFilter('app_settings', "key = 'ad_platforms_config'")
      const raw = sRec ? sRec.getString('value_text') || '' : ''
      if (raw.trim()) {
        const parsed = JSON.parse(raw)
        if (parsed && typeof parsed === 'object') {
          metaPixelId = String(parsed.meta_pixel_id || '').trim()
        }
      }
    } catch (_) {}
    if (!metaPixelId) {
      e.next()
      return
    }
    // Inline: token Meta CAPI
    let token = ''
    try {
      const mRec = $app.findFirstRecordByData('integrations_settings', 'provider', 'meta_pixel')
      if (mRec) {
        const mCfg = JSON.parse(mRec.getString('extra_config') || '{}') || {}
        if (mCfg.enabled !== false) token = String(mCfg.access_token || '').trim()
      }
    } catch (_) {}
    const em = String(rec.getString('email') || '')
      .toLowerCase()
      .trim()
    if (token) {
      try {
        $http.send({
          url: 'https://graph.facebook.com/v18.0/' + metaPixelId + '/events?access_token=' + token,
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            data: [
              {
                event_name: 'CompleteRegistration',
                event_time: Math.floor(Date.now() / 1000),
                event_id: 'user_' + rec.id,
                action_source: 'website',
                user_data: { em: em ? [em] : [] },
                custom_data: { source_app: 'Portal Comunidade MudarCurso' },
              },
            ],
          }),
          timeout: 10,
        })
        console.log(
          '[AdConversions] Meta CAPI CompleteRegistration disparado (user_' + rec.id + ')',
        )
      } catch (err) {
        console.warn('[AdConversions] falha silenciosa CompleteRegistration: ' + String(err))
      }
    } else {
      console.log(
        '[AdConversions] CompleteRegistration (user_' +
          rec.id +
          ') registrado — Meta CAPI sem access_token (frontend dispara via pixel)',
      )
    }
  } catch (err) {
    console.warn('[AdConversions] erro no hook users create: ' + String(err))
  } finally {
    e.next()
  }
}, 'users')
