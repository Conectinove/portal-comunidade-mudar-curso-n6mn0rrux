// Frente 3 — Notificações via Telegram (preparado, sem token disponível).
// Config (token + chat_id) fica na coleção app_settings (key='telegram_config',
// value_text=JSON) — padrão do projeto. Nenhuma coleção nova é criada.
// Rotas (admin-only, sempre JSON, nunca 500 cru):
//   GET  /backend/v1/telegram-config  → { configured, token_masked, chat_id }
//   POST /backend/v1/telegram-config  → body { token, chat_id } (token vazio preserva o salvo)
//   POST /backend/v1/telegram-test    → envia mensagem de teste via $http.send
//   POST /backend/v1/telegram-notify  → envio utilitário autenticado
// Regras JSVM v0.23+: e.requestInfo() (nunca $apis.requestInfo); helpers do topo
// do arquivo NÃO são visíveis dentro dos callbacks de rota — cada callback
// contém a própria cópia da lógica de leitura/salvamento da config.

routerAdd('GET', '/backend/v1/telegram-config', (e) => {
  try {
    const info = e.requestInfo()
    const auth = info.auth
    if (!auth || !auth.id) {
      return e.json(401, { error: 'Autenticação necessária.' })
    }
    if ((auth.getString('role') || '') !== 'admin_master' && auth.getString('isAdmin') !== 'true') {
      return e.json(403, { error: 'Acesso restrito ao admin master.' })
    }

    let cfg = { token: '', chat_id: '' }
    try {
      const rec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
      let raw = rec.getString('value_text') || '{}'
      try {
        cfg = JSON.parse(raw)
      } catch (_) {
        cfg = {}
      }
      cfg = { token: cfg.token || '', chat_id: cfg.chat_id || cfg.chatId || '' }
    } catch (_) {
      cfg = { token: '', chat_id: '' }
    }

    let masked = ''
    if (cfg.token) {
      masked = cfg.token.length <= 8 ? '****' : cfg.token.slice(0, 6) + '****' + cfg.token.slice(-4)
    }
    return e.json(200, {
      configured: Boolean(cfg.token),
      token_masked: masked,
      chat_id: cfg.chat_id,
    })
  } catch (err) {
    console.log('telegram-config read error: ' + err)
    return e.json(500, { error: 'Erro ao ler a configuração do Telegram.' })
  }
})

routerAdd('POST', '/backend/v1/telegram-config', (e) => {
  try {
    const info = e.requestInfo()
    const auth = info.auth
    if (!auth || !auth.id) {
      return e.json(401, { error: 'Autenticação necessária.' })
    }
    if ((auth.getString('role') || '') !== 'admin_master' && auth.getString('isAdmin') !== 'true') {
      return e.json(403, { error: 'Acesso restrito ao admin master.' })
    }

    const body = info.body || {}
    let current = { token: '', chat_id: '' }
    try {
      const rec0 = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
      let raw = rec0.getString('value_text') || '{}'
      let parsed = {}
      try {
        parsed = JSON.parse(raw)
      } catch (_) {
        parsed = {}
      }
      current = { token: parsed.token || '', chat_id: parsed.chat_id || parsed.chatId || '' }
    } catch (_) {
      current = { token: '', chat_id: '' }
    }

    const token = (body.token !== undefined ? String(body.token) : current.token).trim()
    const chatId = (body.chat_id !== undefined ? String(body.chat_id) : current.chat_id).trim()
    if (!token) {
      return e.json(400, { error: 'Informe um token válido do BotFather.' })
    }

    let rec = null
    try {
      rec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
    } catch (_) {
      let col = null
      try {
        col = $app.findCollectionByNameOrId('app_settings')
      } catch (errCol) {
        return e.json(500, { error: 'Coleção app_settings indisponível: ' + errCol })
      }
      rec = new Record(col)
    }
    rec.set('key', 'telegram_config')
    rec.set('value_text', JSON.stringify({ token: token, chat_id: chatId }))
    $app.save(rec)

    let masked = token.length <= 8 ? '****' : token.slice(0, 6) + '****' + token.slice(-4)
    return e.json(200, {
      ok: true,
      configured: true,
      token_masked: masked,
      chat_id: chatId,
    })
  } catch (err) {
    console.log('telegram-config save error: ' + err)
    return e.json(500, { error: 'Erro ao salvar a configuração do Telegram.' })
  }
})

routerAdd('POST', '/backend/v1/telegram-test', (e) => {
  try {
    const info = e.requestInfo()
    const auth = info.auth
    if (!auth || !auth.id) {
      return e.json(401, { error: 'Autenticação necessária.' })
    }
    if ((auth.getString('role') || '') !== 'admin_master' && auth.getString('isAdmin') !== 'true') {
      return e.json(403, { error: 'Acesso restrito ao admin master.' })
    }

    let cfg = { token: '', chat_id: '' }
    try {
      const rec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
      let raw = rec.getString('value_text') || '{}'
      let parsed = {}
      try {
        parsed = JSON.parse(raw)
      } catch (_) {
        parsed = {}
      }
      cfg = { token: parsed.token || '', chat_id: parsed.chat_id || parsed.chatId || '' }
    } catch (_) {
      cfg = { token: '', chat_id: '' }
    }

    if (!cfg.token || !cfg.chat_id) {
      return e.json(400, {
        ok: false,
        error: 'Configure um token válido e o chat_id antes de enviar o teste.',
      })
    }

    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: cfg.chat_id,
        text: '✅ Teste de notificação do Portal Comunidade Mudar Curso — tudo funcionando!',
      }),
    })
    if (res.status >= 200 && res.status < 300) {
      return e.json(200, { ok: true, message: 'Mensagem de teste enviada com sucesso!' })
    }
    let detail = ''
    try {
      const parsed = JSON.parse(res.raw || '{}')
      detail = (parsed.description || '').toString()
    } catch (_) {
      detail = ''
    }
    return e.json(400, {
      ok: false,
      error: 'O Telegram recusou a mensagem (' + res.status + '). ' + detail,
    })
  } catch (err) {
    console.log('telegram-test error: ' + err)
    return e.json(400, { ok: false, error: 'Falha ao contatar o Telegram: ' + err })
  }
})

// Notificação utilitária autenticada (ex.: disparos futuros do app).
routerAdd('POST', '/backend/v1/telegram-notify', (e) => {
  try {
    const info = e.requestInfo()
    const auth = info.auth
    if (!auth || !auth.id) {
      return e.json(401, { error: 'Autenticação necessária.' })
    }
    const body = info.body || {}
    const text = String(body.text || '').trim()
    if (!text) return e.json(400, { ok: false, error: 'Mensagem vazia.' })

    let cfg = { token: '', chat_id: '' }
    try {
      const rec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
      let raw = rec.getString('value_text') || '{}'
      let parsed = {}
      try {
        parsed = JSON.parse(raw)
      } catch (_) {
        parsed = {}
      }
      cfg = { token: parsed.token || '', chat_id: parsed.chat_id || parsed.chatId || '' }
    } catch (_) {
      cfg = { token: '', chat_id: '' }
    }
    if (!cfg.token || !cfg.chat_id) {
      return e.json(200, { ok: false, error: 'Telegram não configurado.' })
    }

    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
    })
    return e.json(200, { ok: res.status >= 200 && res.status < 300 })
  } catch (err) {
    console.log('telegram-notify error: ' + err)
    return e.json(400, { ok: false, error: 'Falha ao enviar notificação: ' + err })
  }
})
