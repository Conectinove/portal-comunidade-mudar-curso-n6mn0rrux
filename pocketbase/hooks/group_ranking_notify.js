// Frente 2 — Envio manual do ranking (Top 5) de um grupo de estudo para o Telegram.
// Rota: POST /backend/v1/group-ranking-notify
// Mesmo padrão dos hooks group_message_notify / material_notify / comment_notify:
//   - lê a config de app_settings (key='telegram_config', value_text=JSON)
//   - NUNCA usa $apis.requestInfo (não existe no PocketBase JSVM v0.23+) — usar e.requestInfo()
//   - sem token configurado: responde 400 com mensagem clara em PT-BR
// O dono/admin do grupo é validado AQUI no servidor (o cliente não é confiável).
routerAdd(
  'POST',
  '/backend/v1/group-ranking-notify',
  (e) => {
    const auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')

    const body = e.requestInfo().body || {}
    const groupId = String(body.group_id || '')
    const period = String(body.period || 'total') // 'total' | 'week'
    const top = Array.isArray(body.top) ? body.top.slice(0, 5) : []
    if (!groupId) return e.badRequestError('Grupo não informado')

    // 1) Config Telegram
    let cfg = { token: '', chat_id: '' }
    try {
      const rec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
      const parsed = JSON.parse(rec.getString('value_text') || '{}')
      cfg = { token: parsed.token || '', chat_id: parsed.chat_id || parsed.chatId || '' }
    } catch (_) {}
    if (!cfg.token || !cfg.chat_id) {
      return e.badRequestError('Configure o token do Telegram em /gestao antes de notificar.')
    }

    // 2) Permissão: só dono/admin do grupo (aceita groups e study_groups, como no chat)
    let groupName = ''
    let allowed = false
    let found = false
    const collections = ['groups', 'study_groups']
    for (var i = 0; i < collections.length; i++) {
      try {
        const grp = $app.findRecordById(collections[i], groupId)
        found = true
        groupName = (grp.getString('name') || '').trim()
        const ownerId = (grp.getString('created_by') || '').trim()
        const isAdmin = (grp.getString('role') || '').trim() === 'admin'
        const admins = grp.getStringSlice('admin_ids') || []
        const memberIds = grp.getStringSlice('member_ids') || []
        allowed =
          ownerId === auth.id ||
          isAdmin ||
          admins.indexOf(auth.id) !== -1 ||
          memberIds.indexOf(auth.id) !== -1
        // Regra extra: admin_master/admin do portal também pode notificar.
        const portalRole = (auth.getString('role') || '').trim()
        if (portalRole === 'admin_master' || portalRole === 'admin') allowed = true
        break
      } catch (_) {
        // tenta a próxima coleção
      }
    }
    if (!found) return e.badRequestError('Grupo não encontrado')
    if (!allowed) {
      return e.forbiddenError('Apenas o dono ou admin do grupo pode notificar o ranking')
    }

    // 3) Monta a mensagem com o Top 5 enviado pelo cliente (já calculado na UI,
    //    mesmo dado exibido no troféu), com medalhas e o período selecionado.
    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣']
    const periodLabel = period === 'week' ? 'Semana' : 'Total'
    let text = '🏆 Ranking ' + periodLabel + ' — ' + (groupName || 'Grupo de estudo') + '\n\n'
    if (top.length === 0) {
      text += 'Nenhum aluno pontuou ainda neste período.'
    } else {
      for (var j = 0; j < top.length && j < 5; j++) {
        const item = top[j] || {}
        const name = String(item.name || 'Aluno').trim() || 'Aluno'
        const xp = Number(item.xp || 0)
        text += medals[j] + ' ' + name + ' — ' + xp + ' XP\n'
      }
      if (period === 'week') text += '\n⏳ Período: últimos 7 dias'
      else text += '\n📊 Período: desde o início'
    }
    text += '\n\nAcesse /comunidade/grupos para ver o ranking completo!'

    try {
      const res = $http.send({
        url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
      })
      if (res.status < 200 || res.status >= 300) {
        return e.badRequestError(
          'Telegram recusou o envio (' + res.status + '). Verifique o token/chat_id em /gestao.',
        )
      }
    } catch (err) {
      return e.badRequestError('Falha ao contatar o Telegram: ' + err)
    }

    return e.json(200, { ok: true, sent: top.length, period: periodLabel })
  },
  $apis.requireAuth(),
)
