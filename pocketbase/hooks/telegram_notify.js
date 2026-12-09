// Frente 4 — Notificações via Telegram (preparado, sem token disponível).
// Config (token + chat_id) fica na coleção app_settings (key='telegram_config',
// value_text=JSON) — padrão do projeto. Nenhuma coleção nova é criada.
// Rotas (admin-only, sempre JSON, nunca 500 cru):
//   GET  /backend/v1/telegram-config  → { configured, token_masked, chat_id }
//   POST /backend/v1/telegram-config  → body { token, chat_id } (token vazio preserva o salvo)
//   POST /backend/v1/telegram-test    → envia mensagem de teste via $http.send

const TELEGRAM_SETTINGS_KEY = 'telegram_config'

function readTelegramConfig() {
  try {
    const rec = $app.findFirstRecordByFilter(
      'app_settings',
      "key = '" + TELEGRAM_SETTINGS_KEY + "'",
    )
    let raw = rec.getString('value_text') || '{}'
    let cfg = {}
    try {
      cfg = JSON.parse(raw)
    } catch (_) {
      cfg = {}
    }
    return {
      token: cfg.token || '',
      chat_id: cfg.chat_id || cfg.chatId || '',
    }
  } catch (_) {
    return { token: '', chat_id: '' }
  }
}

function saveTelegramConfig(token, chatId) {
  let rec = null
  try {
    rec = $app.findFirstRecordByFilter('app_settings', "key = '" + TELEGRAM_SETTINGS_KEY + "'")
  } catch (_) {
    const col = $app.findCollectionByNameOrId('app_settings')
    rec = new Record(col)
  }
  rec.set('key', TELEGRAM_SETTINGS_KEY)
  rec.set('value_text', JSON.stringify({ token: token, chat_id: chatId }))
  $app.save(rec)
}

function maskToken(token) {
  if (!token) return ''
  if (token.length <= 8) return '****'
  return token.slice(0, 6) + '****' + token.slice(-4)
}

function requireAdmin(e) {
  const info = $apis.requestInfo(e)
  const auth = info.auth
  if (!auth || !auth.id) {
    e.json(401, { error: 'Autenticação necessária.' })
    return null
  }
  const isAdminMaster =
    (auth.getString('role') || '') === 'admin_master' || auth.getString('isAdmin') === 'true'
  if (!isAdminMaster) {
    e.json(403, { error: 'Acesso restrito ao admin master.' })
    return null
  }
  return auth
}

routerAdd('GET', '/backend/v1/telegram-config', (e) => {
  try {
    if (!requireAdmin(e)) return
    const cfg = readTelegramConfig()
    return e.json(200, {
      configured: Boolean(cfg.token),
      token_masked: maskToken(cfg.token),
      chat_id: cfg.chat_id,
    })
  } catch (err) {
    return e.json(500, { error: 'Erro ao ler a configuração do Telegram.' })
  }
})

routerAdd('POST', '/backend/v1/telegram-config', (e) => {
  try {
    if (!requireAdmin(e)) return
    const body = $apis.requestInfo(e).body || {}
    const cfg = readTelegramConfig()
    const token = (body.token !== undefined ? String(body.token) : cfg.token).trim()
    const chatId = (body.chat_id !== undefined ? String(body.chat_id) : cfg.chat_id).trim()
    if (!token) {
      return e.json(400, { error: 'Informe um token válido do BotFather.' })
    }
    saveTelegramConfig(token, chatId)
    return e.json(200, {
      ok: true,
      configured: true,
      token_masked: maskToken(token),
      chat_id: chatId,
    })
  } catch (err) {
    return e.json(500, { error: 'Erro ao salvar a configuração do Telegram.' })
  }
})

routerAdd('POST', '/backend/v1/telegram-test', (e) => {
  try {
    if (!requireAdmin(e)) return
    const cfg = readTelegramConfig()
    if (!cfg.token || !cfg.chat_id) {
      return e.json(400, {
        ok: false,
        error: 'Configure um token válido e o chat_id antes de enviar o teste.',
      })
    }
    const url = 'https://api.telegram.org/bot' + cfg.token + '/sendMessage'
    const res = $http.send({
      url: url,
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
    return e.json(400, { ok: false, error: 'Falha ao contatar o Telegram: ' + err })
  }
})

// Envio utilitário para outras partes do sistema (hooks futuros): retorna true
// quando a mensagem foi entregue. Silencioso — falhas só logam.
function sendTelegramNotification(text) {
  try {
    const cfg = readTelegramConfig()
    if (!cfg.token || !cfg.chat_id) return false
    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
    })
    return res.status >= 200 && res.status < 300
  } catch (err) {
    console.log('telegram notify error: ' + err)
    return false
  }
}

// Notificação global (chat_id configurado) quando um novo comentário chega.
routerAdd('POST', '/backend/v1/telegram-notify', (e) => {
  try {
    const info = $apis.requestInfo(e)
    if (!info.auth || !info.auth.id) {
      return e.json(401, { error: 'Autenticação necessária.' })
    }
    const body = info.body || {}
    const text = String(body.text || '').trim()
    if (!text) return e.json(400, { ok: false, error: 'Mensagem vazia.' })
    const sent = sendTelegramNotification(text)
    return e.json(200, { ok: sent })
  } catch (err) {
    return e.json(400, { ok: false, error: 'Falha ao enviar notificação: ' + err })
  }
})
