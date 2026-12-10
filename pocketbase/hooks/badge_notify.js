// Frente 4 — Notificação de CONQUISTAS (badges) no Telegram.
// Sempre que um registro é criado em user_badges (usuário desbloqueou uma
// badge/conquista), envia para o grupo/canal configurado em app_settings
// (key='telegram_config', value_text=JSON com token + chat_id — mesmas chaves
// usadas por comment_notify.js e telegram_notify.js).
// Regras: sem token configurado sai silenciosamente; qualquer falha de rede/API
// é absorvida (a criação do user_badge NUNCA falha por causa da notificação);
// hook de evento, não de rota — nada de $apis.requestInfo aqui (lição do
// projeto: JSVM v0.23+ não tem $apis.requestInfo em hooks de evento); helpers
// do topo não são visíveis dentro do callback, tudo inline.
//
// Link enviado: perfil público /comunidade/aluno/:id (mesma rota usada pelo
// share de conquistas no feed).

onRecordCreate((e) => {
  // Deixa o PocketBase concluir a criação do registro normalmente.
  e.next()

  try {
    const rec = e.record
    const userId = rec.getString('user')
    const badgeId = rec.getString('badge')
    if (!userId || !badgeId) return

    // Nome do usuário premiado.
    let userName = 'um aluno'
    try {
      const u = $app.findRecordById('users', userId)
      userName = u.getString('name') || 'um aluno'
    } catch (_) {
      userName = 'um aluno'
    }

    // Nome da badge: label (obrigatório), com fallback para nome.
    let badgeName = 'Nova conquista'
    let badgeIcon = ''
    try {
      const b = $app.findRecordById('badges', badgeId)
      badgeName = b.getString('label') || b.getString('nome') || 'Nova conquista'
      badgeIcon = (b.getString('icon') || '').trim()
    } catch (_) {
      badgeName = 'Nova conquista'
    }

    // Config do Telegram (mesma chave de comment_notify.js / telegram_notify.js).
    let cfg = { token: '', chat_id: '' }
    try {
      const s = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
      let parsed = {}
      try {
        parsed = JSON.parse(s.getString('value_text') || '{}')
      } catch (_) {
        parsed = {}
      }
      cfg = { token: parsed.token || '', chat_id: parsed.chat_id || parsed.chatId || '' }
    } catch (_) {
      cfg = { token: '', chat_id: '' }
    }
    if (!cfg.token || !cfg.chat_id) {
      console.log('badge_notify: Telegram não configurado — notificação ignorada.')
      return
    }

    // Link do perfil público do dono da conquista.
    const siteUrl = ($os.getenv('SITE_URL') || '').trim() || 'https://comunidade.mudarcurso.com.br'
    const profileLink = siteUrl + '/comunidade/aluno/' + userId

    const icon = badgeIcon ? badgeIcon + ' ' : ''
    const text =
      icon +
      '🏆 Conquista desbloqueada!\n' +
      userName +
      ' conquistou a badge "' +
      badgeName +
      '".\n🔗 ' +
      profileLink

    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
    })
    if (res.status < 200 || res.status >= 300) {
      console.log('badge_notify: Telegram respondeu ' + res.status)
    }
  } catch (err) {
    console.log('badge_notify error (conquista preservada): ' + err)
  }
}, 'user_badges')
