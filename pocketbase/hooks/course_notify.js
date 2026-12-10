// Frente 2 — Notificações via Telegram quando um curso é criado já publicado
// OU publicado depois (transição rascunho → publicado via onRecordUpdate,
// fluxo de /instrutor/novo-curso), sem duplicar avisos.
// Padrões do projeto: lê a config de app_settings (key='telegram_config'),
// sai silenciosamente sem token, try/catch total, e.next() antes de qualquer
// lógica. NUNCA usa $apis.requestInfo (não existe no PocketBase JSVM v0.23+).
// A lógica de envio é duplicada dentro de cada callback porque helpers no topo
// do arquivo não são visíveis nos callbacks em algumas versões do JSVM.

onRecordCreate((e) => {
  e.next()
  try {
    // Só notifica cursos criados já publicados/ativos
    let isPublished = true
    try {
      isPublished = e.record.getBool('is_published') || e.record.getBool('active')
    } catch (_) {
      isPublished = true
    }
    if (isPublished === false) return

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

    let title = ''
    try {
      title = (e.record.getString('title') || '').trim()
    } catch (_) {
      title = ''
    }
    if (!title) return

    let price = 0
    try {
      price = e.record.getFloat('price') || 0
    } catch (_) {}
    let priceText = 'Gratuito'
    if (price > 0) priceText = 'R$ ' + price.toFixed(2).replace('.', ',')

    let slug = ''
    try {
      slug = (e.record.getString('slug') || '').trim()
    } catch (_) {}
    let url = ''
    if (slug) url = 'https://mudarcurso.com.br/curso/' + slug

    let text = '🎓 Novo curso publicado no Portal Comunidade Mudar Curso!\n\n'
    text += '📖 ' + title
    if (priceText) text += '\n💰 Investimento: ' + priceText
    if (url) text += '\n🔗 ' + url
    text += '\n\nConfira em /planos-e-cursos!'

    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
    })
    if (res.statusCode < 200 || res.statusCode >= 300) {
      console.log('course_notify: Telegram recusou (' + res.statusCode + '): ' + (res.raw || ''))
    }
  } catch (err) {
    // Nunca derruba a criação do curso por falha de notificação.
    console.log('course_notify error: ' + err)
  }
}, 'courses')

// Publicação de rascunho via update: dispara SOMENTE na transição
// is_published false -> true (não reavisa curso que já estava publicado).
onRecordUpdate((e) => {
  e.next()
  try {
    let wasPublished = true
    let isPublished = false
    try {
      wasPublished = e.record.original().getBool('is_published')
    } catch (_) {
      wasPublished = true
    }
    try {
      isPublished = e.record.getBool('is_published')
    } catch (_) {
      isPublished = false
    }
    if (wasPublished !== false || isPublished !== true) return

    let cfg = { token: '', chat_id: '' }
    try {
      const rec = $app.findFirstRecordByFilter('app_settings', "key = 'telegram_config'")
      const raw = rec.getString('value_text') || '{}'
      const parsed = JSON.parse(raw)
      cfg = { token: parsed.token || '', chat_id: parsed.chat_id || parsed.chatId || '' }
    } catch (_) {
      return
    }
    if (!cfg.token || !cfg.chat_id) return

    let title = ''
    try {
      title = (e.record.getString('title') || '').trim()
    } catch (_) {
      title = ''
    }
    if (!title) return

    let price = 0
    try {
      price = e.record.getFloat('price') || 0
    } catch (_) {}
    let priceText = 'Gratuito'
    if (price > 0) priceText = 'R$ ' + price.toFixed(2).replace('.', ',')

    let slug = ''
    try {
      slug = (e.record.getString('slug') || '').trim()
    } catch (_) {}
    let url = ''
    if (slug) url = 'https://mudarcurso.com.br/curso/' + slug

    let text = '🎓 Novo curso publicado no Portal Comunidade Mudar Curso!\n\n'
    text += '📖 ' + title
    if (priceText) text += '\n💰 Investimento: ' + priceText
    if (url) text += '\n🔗 ' + url
    text += '\n\nConfira em /planos-e-cursos!'

    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
    })
    if (res.statusCode < 200 || res.statusCode >= 300) {
      console.log('course_notify: Telegram recusou (' + res.statusCode + '): ' + (res.raw || ''))
    }
  } catch (err) {
    console.log('course_notify error: ' + err)
  }
}, 'courses')
