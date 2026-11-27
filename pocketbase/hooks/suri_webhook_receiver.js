/**
 * Webhook RECEPTOR de eventos da Suri AI (entrada).
 * Rota: POST /backend/v1/suri/webhook
 *
 * A Suri (portal do usuário) deve apontar um "Webhook Customizado" para esta rota.
 * Validação de origem: token via querystring (?token=...) ou header "X-Suri-Token",
 * comparado com extra_config.suri_webhook_secret da coleção integrations_settings
 * (provider 'suri'). Se o segredo não estiver configurado, aceita o payload e loga
 * aviso (nunca derruba o processamento com 500).
 *
 * Processamento: eventos de mensagem/status (delivered/failed/read/etc.) são
 * registrados nos logs e atualizam metadados de contatos quando possível.
 * Criamos uma notificação interna em 'notifications' quando o evento é relevante
 * (ex.: mensagem falhou) e a coleção existir.
 *
 * Falhas: silenciosas + console.warn. Envio outbound permanece em suri_integration.js
 * (extra_config.custom_webhook_url) — este arquivo NÃO altera esse comportamento.
 */

routerAdd('POST', '/backend/v1/suri/webhook', (c) => {
  // 1. Ler configuração (segredo) — falha silenciosa
  let secret = ''
  try {
    const cfgRec = $app.findFirstRecordByData('integrations_settings', 'provider', 'suri')
    if (cfgRec) {
      let cfg = {}
      try {
        cfg = JSON.parse(cfgRec.getString('extra_config') || '{}') || {}
      } catch (_) {
        cfg = {}
      }
      secret = String(cfg.suri_webhook_secret || cfg.webhook_secret || '').trim()
    }
  } catch (cfgErr) {
    console.warn('[Suri Webhook] extra_config de "suri" indisponível: ' + String(cfgErr))
  }

  // 2. Validar origem (token) — silencioso + log em caso de rejeição
  const reqInfo = c.requestInfo()
  const query = (reqInfo && reqInfo.query) || {}
  const headers = (reqInfo && reqInfo.headers) || {}
  const tokenFromQuery = String(query.token || '').trim()
  const tokenFromHeader = String(
    headers['X-Suri-Token'] || headers['x-suri-token'] || headers['X-SURI-TOKEN'] || '',
  ).trim()
  const tokenIn = tokenFromQuery || tokenFromHeader

  if (secret && tokenIn !== secret) {
    console.warn('[Suri Webhook] Requisição rejeitada: token inválido ou ausente.')
    return c.unauthorizedError('Token de webhook inválido.')
  }
  if (!secret) {
    console.warn(
      '[Suri Webhook] extra_config.suri_webhook_secret vazio — validação de origem desativada. Configure o segredo na Central de Integrações.',
    )
  }

  // 3. Ler payload de forma tolerante (Suri envia formatos variados)
  const body = (reqInfo && reqInfo.body) || {}
  const events = Array.isArray(body.events)
    ? body.events
    : Array.isArray(body.Events)
      ? body.Events
      : [body]

  let processed = 0
  let failed = 0

  for (let i = 0; i < events.length; i++) {
    try {
      const ev = events[i] || {}
      const evType = String(
        ev.event || ev.Event || ev.type || ev.status || ev.Status || 'desconhecido',
      )
        .trim()
        .toLowerCase()
      const phone = String(
        (ev.contact && (ev.contact.phone || ev.contact.number)) ||
          ev.phone ||
          ev.number ||
          ev.from ||
          ev.remoteJid ||
          '',
      )
      const status = String(ev.status || ev.Status || ev.event || '').toLowerCase()

      processed++

      // 3a. Mensagem falhou → notificação interna para a equipe
      const isFailure =
        status.indexOf('fail') !== -1 ||
        status.indexOf('erro') !== -1 ||
        status.indexOf('rejected') !== -1 ||
        evType.indexOf('fail') !== -1

      if (isFailure) {
        try {
          const notifCol = $app.findCollectionByNameOrId('notifications')
          if (notifCol) {
            const notif = new Record(notifCol)
            notif.set('title', 'Falha de envio Suri')
            notif.set(
              'message',
              'A Suri reportou falha em mensagem' +
                (phone ? ' para o contato ' + phone : '') +
                ' (evento: ' + evType + ').',
            )
            notif.set('type', 'suri_webhook')
            $app.save(notif)
          }
        } catch (notifErr) {
          // Coleção 'notifications' pode ter schema diferente — falha silenciosa
          console.warn('[Suri Webhook] Notificação interna não criada: ' + String(notifErr))
        }
      }

      // 3b. Atualizar metadados do contato quando existir registro correspondente
      if (phone && status) {
        try {
          const contact = $app.findFirstRecordByData('suri_contacts', 'phone', phone)
          if (contact) {
            contact.set('last_webhook_status', status)
            contact.set('last_webhook_at', new Date().toISOString())
            $app.save(contact)
          }
        } catch (_) {
          // Coleção/contato ausente — silencioso
        }
      }

      console.log('[Suri Webhook] Evento processado: ' + evType + (phone ? ' (' + phone + ')' : ''))
    } catch (evErr) {
      failed++
      console.warn('[Suri Webhook] Erro ao processar evento ' + i + ': ' + String(evErr))
    }
  }

  // 4. Resposta sempre 200 (a Suri reenvia em caso de erro)
  return c.json(200, {
    received: true,
    processed: processed,
    failed: failed,
  })
})
