// Frente 1 — Notificações push (Web Push do navegador)
// Evento: instrutor responde uma avaliação (course_reviews.instructor_reply).
// Ao responder, cria um registro em `notifications` (sino do Layout) — o cliente
// logado recebe via realtime e dispara a notificação local (showPushNotification,
// via Service Worker quando disponível).
//
// O envio Web Push criptografado servidor→navegador (VAPID + AES128GCM) exige
// biblioteca de criptografia que o JSVM do PocketBase não oferece nativamente;
// sem isso, o caminho real é: notificação criada no servidor → realtime →
// showPushNotification local (aba aberta) ou via SW push handler (futuro envio
// com VAPID). Isso está documentado no relatório — não improvisado.
//
// PocketBase v0.23+: e.requestInfo() nas rotas; Record direto (Collection não tem .set()).

onRecordAfterUpdateSuccess((e) => {
  try {
    const record = e.record
    if (!record) return
    const reply = (record.getString('instructor_reply') || '').trim()
    if (!reply) return

    // Só notifica quando a resposta é NOVA (evita re-notificar edições iguais)
    let prev = ''
    try {
      const original = e.original
      if (original && original.getString)
        prev = (original.getString('instructor_reply') || '').trim()
    } catch (_) {
      prev = ''
    }
    if (prev === reply) return

    const userId = record.getString('user') || ''
    if (!userId) return

    // Respeita a preferência channel_push do usuário (se existir)
    try {
      const prefs = $app.findRecordsByFilter(
        'user_notification_prefs',
        'user = "' + userId + '"',
        '',
        1,
        0,
      )
      if (prefs.length > 0 && prefs[0].getBool('channel_push') === false) {
        return
      }
    } catch (_) {
      // sem prefs registradas: segue (não bloqueia a notificação)
    }

    const notif = new Record($app.findCollectionByNameOrId('notifications'))
    notif.set('user', userId)
    notif.set('title', 'Nova resposta na sua avaliação')
    notif.set('body', 'Seu instrutor respondeu à sua avaliação de curso. Confira no portal!')
    notif.set('type', 'review_reply')
    notif.set('link', '/comunidade/avaliacoes')
    notif.set('read', false)
    $app.save(notif)
  } catch (err) {
    console.warn('[push_notify] falha ao notificar resposta de avaliação:', err)
  } finally {
    e.next()
  }
}, 'course_reviews')
