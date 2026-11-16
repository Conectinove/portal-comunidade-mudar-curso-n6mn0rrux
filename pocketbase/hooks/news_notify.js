/// <reference path="../pb_data/types.d.ts" />
/**
 * Hook: notificar usuários sobre novas notícias (coleção `news_items`).
 *
 * Ao criar/atualizar uma notícia publicada cujo campo `notified` ainda não
 * esteja marcado:
 *   1. Cria registros na coleção `notifications` (sino do topo do portal —
 *      formato { user, title, body, read }) para os usuários ativos.
 *   2. Se o gate global `comms_whatsapp_enabled` (app_settings) estiver ativo,
 *      envia WhatsApp via Suri (Webhook Customizado em extra_config/suri_config)
 *      em fire-and-forget — nunca trava a publicação.
 *   3. Marca `notified = true`, `notified_at` e `notified_count` na própria
 *      notícia (anti-duplicação: edições posteriores não renotificam).
 *
 * IMPORTANTE (JSVM PocketBase): constantes/helpers no topo do arquivo NÃO são
 * visíveis dentro dos callbacks — toda a lógica está duplicada inline em cada
 * callback (padrão validado em mcp_conectinove.js / notification_dispatcher.js).
 */
onRecordAfterCreateSuccess((e) => {
  const rec = e.record
  let shouldNotify = false
  try {
    shouldNotify = !!rec && rec.getBool('published') && !rec.getBool('notified')
  } catch (_) {
    shouldNotify = false
  }
  try {
    if (shouldNotify) {
      const USERS_LIMIT = 200
      const newsTitle = String(rec.getString('title') || 'Nova notícia').slice(0, 180)
      const notifTitle = '📰 Nova notícia no portal'
      const notifBody = newsTitle + ' — confira as novidades no Feed da comunidade!'

      // 1) Notificações in-app (sino do topo)
      let users = []
      try {
        users = $app.findRecordsByFilter('users', '', '-created', USERS_LIMIT, 0)
      } catch (uErr) {
        console.warn('[news_notify] erro ao listar usuários: ' + uErr)
      }

      let notifiedCount = 0
      for (let i = 0; i < users.length; i++) {
        try {
          const col = $app.findCollectionByNameOrId('notifications')
          const n = new Record(col)
          n.set('user', users[i].id)
          n.set('title', notifTitle)
          n.set('body', notifBody)
          n.set('read', false)
          $app.save(n)
          notifiedCount++
        } catch (nErr) {
          console.warn('[news_notify] falha ao criar notificação: ' + nErr)
        }
      }

      // 2) WhatsApp via Suri — gate global + fire-and-forget
      let commsEnabled = false
      try {
        const commsRec = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
        commsEnabled = !!commsRec && commsRec.getBool('value_bool')
      } catch (_) {
        commsEnabled = false
      }

      let waCount = 0
      if (commsEnabled) {
        let webhookUrl = ''
        try {
          const extraRec = $app.findFirstRecordByData('app_settings', 'key', 'extra_config')
          if (extraRec && extraRec.getString('value_text')) {
            const cfg = JSON.parse(extraRec.getString('value_text'))
            webhookUrl = String(cfg.custom_webhook_url || '')
          }
        } catch (_) {}
        if (!webhookUrl) {
          try {
            const suriRec = $app.findFirstRecordByData('app_settings', 'key', 'suri_config')
            if (suriRec && suriRec.getString('value_text')) {
              const cfg = JSON.parse(suriRec.getString('value_text'))
              webhookUrl = String(cfg.custom_webhook_url || '')
            }
          } catch (_) {}
        }

        if (webhookUrl) {
          for (let i = 0; i < users.length; i++) {
            let phone = ''
            try {
              phone = String(users[i].getString('phone') || '').trim()
            } catch (_) {
              phone = ''
            }
            if (!phone) continue
            let waAllowed = true
            try {
              const prefs = $app.findRecordsByFilter(
                'user_notification_prefs',
                'user = "' + users[i].id + '"',
                '-created',
                1,
                0,
              )
              if (prefs && prefs.length > 0 && prefs[0].getBool('channel_whatsapp') === false) {
                waAllowed = false
              }
            } catch (_) {}
            if (!waAllowed) continue
            setTimeout(
              function (u, ph) {
                try {
                  $http.send({
                    url: webhookUrl,
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      phone: ph,
                      message: '📰 Nova notícia no Portal MudarCurso: ' + u,
                      text: '📰 Nova notícia no Portal MudarCurso: ' + u,
                    }),
                    timeout: 10,
                  })
                } catch (httpErr) {
                  console.warn('[news_notify] falha Suri: ' + httpErr)
                }
              },
              newsTitle,
              phone,
            )
            waCount++
          }
        }
      }

      // 3) Marca anti-duplicação na própria notícia
      try {
        rec.set('notified', true)
        rec.set('notified_at', new Date().toISOString())
        rec.set('notified_count', notifiedCount)
        $app.save(rec)
      } catch (sErr) {
        console.warn('[news_notify] falha ao marcar notified: ' + sErr)
      }

      console.log(
        '[news_notify] notícia "' +
          newsTitle +
          '": ' +
          notifiedCount +
          ' notificações in-app, ' +
          waCount +
          ' WhatsApp disparados (fire-and-forget)',
      )
    }
  } catch (err) {
    console.warn('[news_notify] erro no afterCreate: ' + err)
  } finally {
    e.next()
  }
}, 'news_items')

onRecordAfterUpdateSuccess((e) => {
  const rec = e.record
  let shouldNotify = false
  try {
    shouldNotify = !!rec && rec.getBool('published') && !rec.getBool('notified')
  } catch (_) {
    shouldNotify = false
  }
  try {
    if (shouldNotify) {
      const USERS_LIMIT = 200
      const newsTitle = String(rec.getString('title') || 'Nova notícia').slice(0, 180)
      const notifTitle = '📰 Nova notícia no portal'
      const notifBody = newsTitle + ' — confira as novidades no Feed da comunidade!'

      let users = []
      try {
        users = $app.findRecordsByFilter('users', '', '-created', USERS_LIMIT, 0)
      } catch (uErr) {
        console.warn('[news_notify] erro ao listar usuários: ' + uErr)
      }

      let notifiedCount = 0
      for (let i = 0; i < users.length; i++) {
        try {
          const col = $app.findCollectionByNameOrId('notifications')
          const n = new Record(col)
          n.set('user', users[i].id)
          n.set('title', notifTitle)
          n.set('body', notifBody)
          n.set('read', false)
          $app.save(n)
          notifiedCount++
        } catch (nErr) {
          console.warn('[news_notify] falha ao criar notificação: ' + nErr)
        }
      }

      let commsEnabled = false
      try {
        const commsRec = $app.findFirstRecordByData('app_settings', 'key', 'comms_whatsapp_enabled')
        commsEnabled = !!commsRec && commsRec.getBool('value_bool')
      } catch (_) {
        commsEnabled = false
      }

      let waCount = 0
      if (commsEnabled) {
        let webhookUrl = ''
        try {
          const extraRec = $app.findFirstRecordByData('app_settings', 'key', 'extra_config')
          if (extraRec && extraRec.getString('value_text')) {
            const cfg = JSON.parse(extraRec.getString('value_text'))
            webhookUrl = String(cfg.custom_webhook_url || '')
          }
        } catch (_) {}
        if (!webhookUrl) {
          try {
            const suriRec = $app.findFirstRecordByData('app_settings', 'key', 'suri_config')
            if (suriRec && suriRec.getString('value_text')) {
              const cfg = JSON.parse(suriRec.getString('value_text'))
              webhookUrl = String(cfg.custom_webhook_url || '')
            }
          } catch (_) {}
        }

        if (webhookUrl) {
          for (let i = 0; i < users.length; i++) {
            let phone = ''
            try {
              phone = String(users[i].getString('phone') || '').trim()
            } catch (_) {
              phone = ''
            }
            if (!phone) continue
            let waAllowed = true
            try {
              const prefs = $app.findRecordsByFilter(
                'user_notification_prefs',
                'user = "' + users[i].id + '"',
                '-created',
                1,
                0,
              )
              if (prefs && prefs.length > 0 && prefs[0].getBool('channel_whatsapp') === false) {
                waAllowed = false
              }
            } catch (_) {}
            if (!waAllowed) continue
            setTimeout(
              function (u, ph) {
                try {
                  $http.send({
                    url: webhookUrl,
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      phone: ph,
                      message: '📰 Nova notícia no Portal MudarCurso: ' + u,
                      text: '📰 Nova notícia no Portal MudarCurso: ' + u,
                    }),
                    timeout: 10,
                  })
                } catch (httpErr) {
                  console.warn('[news_notify] falha Suri: ' + httpErr)
                }
              },
              newsTitle,
              phone,
            )
            waCount++
          }
        }
      }

      try {
        rec.set('notified', true)
        rec.set('notified_at', new Date().toISOString())
        rec.set('notified_count', notifiedCount)
        $app.save(rec)
      } catch (sErr) {
        console.warn('[news_notify] falha ao marcar notified: ' + sErr)
      }

      console.log(
        '[news_notify] notícia "' +
          newsTitle +
          '": ' +
          notifiedCount +
          ' notificações in-app, ' +
          waCount +
          ' WhatsApp disparados (fire-and-forget)',
      )
    }
  } catch (err) {
    console.warn('[news_notify] erro no afterUpdate: ' + err)
  } finally {
    e.next()
  }
}, 'news_items')
