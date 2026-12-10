// Frente 3 — Notificação via Telegram quando uma nova avaliação de curso é
// criada (onRecordCreate em course_reviews). Segue o MESMO padrão de
// course_notify.js: lê app_settings (key='telegram_config', value_text=JSON
// com token + chat_id), sai silenciosamente sem token, try/catch total,
// e.next() antes de qualquer lógica. A lógica de envio é duplicada dentro do
// callback porque helpers no topo do arquivo não são visíveis nos callbacks
// em algumas versões do JSVM.
//
// A notificação vai para o grupo/admin do portal (chat_id da config) e, se o
// curso tiver telegram_config própria... não há — a config é única do portal.
// Instrutores individuais não têm chat próprio no padrão atual; o aviso
// nomeia o curso e o instrutor para o grupo acompanhar.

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

    // Dados da avaliação
    let rating = 0
    try {
      rating = Math.round(Number(e.record.get('rating')) || 0)
    } catch (_) {}
    if (rating < 1 || rating > 5) return

    let comment = ''
    try {
      comment = (e.record.getString('comment') || '').trim()
    } catch (_) {}
    if (comment) comment = comment.slice(0, 300)

    // Autor da avaliação
    let authorName = ''
    try {
      authorName = (e.record.getString('user_name') || '').trim()
      if (!authorName) {
        const au = $app.findRecordById('users', e.record.getString('user'))
        authorName = au.getString('name') || au.getString('username') || 'Aluno'
      }
    } catch (_) {
      authorName = 'Aluno'
    }

    // Curso e instrutor
    let courseTitle = ''
    let instructorName = ''
    try {
      const c = $app.findRecordById('courses', e.record.getString('course'))
      courseTitle = c.getString('title') || 'Curso'
      instructorName = (c.getString('instructor_name') || '').trim()
    } catch (_) {}

    let stars = ''
    for (let i = 0; i < 5; i++) stars += i < rating ? '★' : '☆'

    let text = '⭐ Nova avaliação de curso no Portal Comunidade Mudar Curso!\n\n'
    text += '📖 ' + courseTitle + '\n'
    text += stars + ' (' + rating + '/5)\n'
    text += '👤 ' + authorName
    if (instructorName) text += '\n👨‍🏫 Instrutor: ' + instructorName
    if (comment) text += '\n💬 "' + comment + '"'

    const res = $http.send({
      url: 'https://api.telegram.org/bot' + cfg.token + '/sendMessage',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: cfg.chat_id, text: text }),
    })
    if (res.statusCode < 200 || res.statusCode >= 300) {
      console.log('reviews_notify: Telegram recusou (' + res.statusCode + '): ' + (res.raw || ''))
    }
  } catch (err) {
    // Nunca derruba a criação da avaliação por falha de notificação.
    console.log('reviews_notify error: ' + err)
  }
}, 'course_reviews')
