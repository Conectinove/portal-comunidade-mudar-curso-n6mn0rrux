// Frente 2 — Notificações via Telegram quando um NOVO material é publicado.
// Segue exatamente o padrão dos hooks telegram_notify / comment_notify:
//   - lê a config de app_settings (key='telegram_config', value_text=JSON)
//   - sai silenciosamente se não houver token/chat_id configurados
//   - try/catch total, e.next() antes de qualquer lógica
//   - NUNCA usa $apis.requestInfo (não existe no PocketBase JSVM v0.23+)
onRecordCreate((e) => {
  e.next()
  try {
    let cfg = { token: '', chat_id: '' }
    try {
      const rec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
      const raw = rec.getString('value_text') || '{}'
      const parsed = JSON.parse(raw)
      cfg = { token: parsed.token || '', chat_id: parsed.chat_id || parsed.chatId || '' }
    } catch (_) {
      // Sem config (ou coleção ausente): sai silenciosamente.
      return
    }
    if (!cfg.token || !cfg.chat_id) return

    // Campos reais da coleção study_materials: title, track (disciplina), type,
    // external_url, uploaded_by (relation users), published.
    if (e.record.getBool('published') === false) return

    let title = ''
    try {
      title = (e.record.getString('title') || '').trim()
    } catch (_) {
      title = ''
    }
    if (!title) return

    let track = ''
    try {
      track = (e.record.getString('track') || '').trim()
    } catch (_) {
      track = ''
    }

    let materialType = ''
    try {
      materialType = (e.record.getString('type') || '').trim()
    } catch (_) {
      materialType = ''
    }

    let url = ''
    try {
      url = (e.record.getString('external_url') || '').trim()
    } catch (_) {
      url = ''
    }

    // Nome de quem publicou (uploaded_by é relation com users)
    let authorName = ''
    try {
      const uploaderId = e.record.getString('uploaded_by') || ''
      if (uploaderId) {
        try {
          const uploader = $app.findRecordById('users', uploaderId)
          authorName = (uploader.getString('name') || '').trim()
        } catch (_) {
          authorName = ''
        }
      }
    } catch (_) {
      authorName = ''
    }

    let text = '📚 Novo material no Portal Comunidade Mudar Curso!\n\n'
    text += '📘 ' + title
    if (track) text += '\n🎓 Disciplina: ' + track
    if (materialType) text += '\n🗂️ Tipo: ' + materialType
    if (authorName) text += '\n✍️ Publicado por: ' + authorName
    if (url) text += '\n🔗 ' + url
    text += '\n\nAcesse a aba Materiais em /comunidade/materiais para conferir!'

    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
    })
    if (res.status < 200 || res.status >= 300) {
      console.log('material_notify: Telegram recusou (' + res.status + '): ' + (res.raw || ''))
    }
  } catch (err) {
    // Nunca derruba a criação do material por falha de notificação.
    console.log('material_notify error: ' + err)
  }
}, 'study_materials')
