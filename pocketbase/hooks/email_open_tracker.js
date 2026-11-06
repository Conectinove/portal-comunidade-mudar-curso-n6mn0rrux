/**
 * Hook para Rastreamento de Abertura de E-mails Transacionais
 * Rota pública: GET /backend/v1/email-open/{logId}
 * Registra 'opened_at' no registro correspondente de notification_logs (idempotente)
 * Retorna sempre um GIF transparente 1x1 para o cliente de e-mail.
 */

routerAdd('GET', '/backend/v1/email-open/{logId}', (e) => {
  const logId = (e.request.pathValue('logId') || '').trim()

  if (logId) {
    try {
      const cleanId = logId.replace(/[^a-zA-Z0-9_-]/g, '')
      if (cleanId) {
        let logRecord = null
        try {
          logRecord = $app.findRecordById('notification_logs', cleanId)
        } catch (_) {
          // Registro não localizado ou erro silencioso
        }

        if (logRecord) {
          const currentOpened = logRecord.getString('opened_at')
          if (!currentOpened) {
            logRecord.set('opened_at', new Date().toISOString())
            $app.save(logRecord)
          }
        }
      }
    } catch (err) {
      console.warn('[email-open] Falha ao registrar abertura de e-mail:', err)
    }
  }

  // GIF transparente 1x1 (43 bytes padrão GIF89a)
  const gifBinary =
    '\x47\x49\x46\x38\x39\x61\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00\x21\xf9\x04\x01\x00\x00\x00\x00\x2c\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02\x44\x01\x00\x3b'

  try {
    e.response.header().set('Content-Type', 'image/gif')
    e.response.header().set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
    e.response.header().set('Pragma', 'no-cache')
  } catch (_) {}

  return e.blob(200, 'image/gif', gifBinary)
})
