// Frente 1 — Notificações via Telegram quando alguém envia mensagem no chat de um GRUPO.
// Mesmo padrão dos hooks material_notify / comment_notify / badge_notify:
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

    // Campos reais da coleção group_messages: group (relation groups), author
    // (relation users), content (text). O chat da UI também espelha grupos da
    // coleção study_groups, então o ID pode pertencer a essa coleção — tentamos
    // as duas antes de desistir do nome do grupo.
    let content = ''
    try {
      content = (e.record.getString('content') || '').trim()
    } catch (_) {
      content = ''
    }
    if (!content) return

    let groupName = ''
    try {
      const groupId = e.record.getString('group') || ''
      if (groupId) {
        try {
          const grp = $app.findRecordById('groups', groupId)
          groupName = (grp.getString('name') || '').trim()
        } catch (_) {
          // Pode ser um grupo da coleção study_groups (chat espelhado na UI).
          try {
            const sgrp = $app.findRecordById('study_groups', groupId)
            groupName = (sgrp.getString('name') || '').trim()
          } catch (_e2) {
            groupName = ''
          }
        }
      }
    } catch (_) {
      groupName = ''
    }

    let authorName = ''
    try {
      const authorId = e.record.getString('author') || ''
      if (authorId) {
        const author = $app.findRecordById('users', authorId)
        authorName = (author.getString('name') || '').trim()
      }
    } catch (_) {
      authorName = ''
    }

    // Trecho da mensagem (máx. 120 caracteres)
    const snippet = content.length > 120 ? content.slice(0, 117) + '…' : content

    let text = '💬 Nova mensagem em grupo de estudo\n\n'
    if (groupName) text += '👥 Grupo: ' + groupName + '\n'
    if (authorName) text += '✍️ Autor: ' + authorName + '\n'
    text += '\n' + snippet + '\n\nAcesse /comunidade/grupos para responder!'

    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
    })
    if (res.status < 200 || res.status >= 300) {
      console.log('group_message_notify: Telegram recusou (' + res.status + '): ' + (res.raw || ''))
    }
  } catch (err) {
    // Nunca derruba a criação da mensagem por falha de notificação.
    console.log('group_message_notify error: ' + err)
  }
}, 'group_messages')
