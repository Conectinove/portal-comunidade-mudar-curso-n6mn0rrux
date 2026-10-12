// pocketbase/hooks/lab_webhook_and_events.js
// Endpoint para disparo e teste auditável de webhooks do Lab Prático (CtOnline)
// PocketBase v0.36+ router handler

routerAdd('POST', '/backend/v1/lab/test-webhook', (e) => {
  const authUser = e.auth
  const reqInfo = e.requestInfo()
  const body = reqInfo.body || {}

  const labSlug = (body.lab_slug || 'digitacao').trim()
  const event = (body.event || 'course.generated').trim()
  const simulated = body.simulated !== false
  const webhookUrl = (body.webhook_url || 'https://api.exemplo.com/hooks/lab').trim()
  const payload = body.payload || {
    event: 'course.generated',
    timestamp: new Date().toISOString(),
    course: {
      id: 'crs_typing_master',
      slug: 'digitacao-profissional',
      title: 'Lab de Digitação CtOnline',
      modules_count: 4,
      total_lessons: 16,
      created_by: authUser ? authUser.getString('name') : 'Admin Master',
    },
    triggered_by: authUser ? authUser.getString('email') : 'admin@mudarcurso.com.br',
  }

  const requestId = 'req_' + $security.randomString(14)
  let statusCode = 200
  let deliveryInfo = {
    mode: simulated ? 'simulado' : 'real',
    target_url: webhookUrl,
    executed_at: new Date().toISOString(),
    message: simulated
      ? 'Disparo simulado com sucesso. Nenhum tráfego externo foi enviado.'
      : 'Requisição externa enviada.',
  }

  if (!simulated && webhookUrl) {
    try {
      const res = $http.send({
        url: webhookUrl,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Lab-Event': event,
          'X-Request-Id': requestId,
        },
        body: JSON.stringify(payload),
        timeout: 10,
      })
      statusCode = res.statusCode || 200
      deliveryInfo.status_code = statusCode
      deliveryInfo.raw_response = res.raw ? res.raw.slice(0, 500) : ''
    } catch (err) {
      statusCode = 502
      deliveryInfo.error = String(err)
      deliveryInfo.status_code = 502
    }
  }

  // Grava auditoria em lab_event_logs
  try {
    const logsCol = $app.findCollectionByNameOrId('lab_event_logs')
    const logRec = new Record(logsCol)
    logRec.set('lab_id', labSlug)
    logRec.set('event', event)
    logRec.set('request_id', requestId)
    logRec.set('simulated', simulated)
    logRec.set('status_code', statusCode)
    logRec.set('payload', payload)
    logRec.set('delivery_info', deliveryInfo)
    $app.save(logRec)
  } catch (err) {
    console.error('Falha ao gravar lab_event_logs:', err)
  }

  return e.json(200, {
    success: true,
    request_id: requestId,
    simulated,
    status_code: statusCode,
    delivery_info: deliveryInfo,
    payload,
  })
})
