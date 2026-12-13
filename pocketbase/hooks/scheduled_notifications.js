// Frente 4 — Notificações agendadas do sino
// Cron a cada 5 min: entrega as notificações cujo scheduled_at <= agora criando
// registros em `notifications` (o sino do Layout + push_notify.js cuidam do resto).
//
// Rotas admin (login + role admin/admin_master):
//   GET    /backend/v1/notifications/scheduled        — lista (pendentes e enviadas)
//   POST   /backend/v1/notifications/scheduled        — cria { title, message, scheduled_at }
//   DELETE /backend/v1/notifications/scheduled?id=X   — exclui um agendamento pendente
//
// Convenções do projeto (JSVM v0.23+): e.requestInfo() (nunca $apis.requestInfo),
// new Record(collection) com atribuição direta, Map com .get/.set, filtros
// literais com limit, e.next() em finally nos handlers de evento.

cronAdd('entregar_notificacoes_agendadas', '*/5 * * * *', () => {
  try {
    const nowIso = new Date().toISOString()
    let due = []
    try {
      due = $app.findRecordsByFilter(
        'scheduled_notifications',
        'sent != true && scheduled_at <= "' + nowIso + '"',
        'scheduled_at',
        50,
        0,
      )
    } catch (errRead) {
      console.warn('[scheduled_notifications] erro ao ler agendamentos: ' + errRead)
      return
    }
    if (due.length === 0) return

    for (const sched of due) {
      try {
        const notif = new Record($app.findCollectionByNameOrId('notifications'))
        notif.set('user', sched.getString('created_by'))
        notif.set('title', sched.getString('title') || 'Notificação')
        notif.set('body', sched.getString('message') || '')
        notif.set('type', 'scheduled')
        notif.set('link', '/gestao')
        notif.set('read', false)
        $app.save(notif)

        sched.set('sent', true)
        sched.set('sent_at', new Date().toISOString())
        $app.save(sched)
      } catch (errOne) {
        console.warn('[scheduled_notifications] falha ao entregar ' + sched.id + ': ' + errOne)
      }
    }
    console.log('[scheduled_notifications] entregues: ' + due.length)
  } catch (errFatal) {
    console.warn('[scheduled_notifications] erro inesperado no cron: ' + errFatal)
  }
})

// ---------- Rotas admin ----------
function isScheduledNotifAdmin(e) {
  const ADMIN_ROLES = ['admin', 'admin_master']
  const role = ((e.auth && e.auth.getString('role')) || '').trim()
  return Boolean(e.auth && e.auth.id) && ADMIN_ROLES.indexOf(role) !== -1
}

routerAdd('GET', '/backend/v1/notifications/scheduled', (e) => {
  if (!isScheduledNotifAdmin(e)) {
    return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
  }
  const items = []
  try {
    const rows = $app.findRecordsByFilter('scheduled_notifications', "id != ''", 'sent', 100, 0)
    for (const r of rows) {
      items.push({
        id: r.id,
        title: r.getString('title') || '',
        message: r.getString('message') || '',
        scheduled_at: r.get('scheduled_at') || null,
        sent: r.getBool('sent'),
        sent_at: r.get('sent_at') || null,
        created_by: r.getString('created_by') || '',
        created: r.get('created') || null,
      })
    }
  } catch (err) {
    console.warn('[scheduled_notifications] erro ao listar: ' + err)
  }
  return e.json(200, { success: true, items: items })
})

routerAdd('POST', '/backend/v1/notifications/scheduled', (e) => {
  if (!isScheduledNotifAdmin(e)) {
    return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
  }
  const data = e.requestInfo().body || {} || {}
  const title = (data.title || '').toString().trim()
  const message = (data.message || '').toString().trim()
  const scheduledAtRaw = (data.scheduled_at || '').toString().trim()

  if (!title || !scheduledAtRaw) {
    return e.json(400, {
      success: false,
      message: 'Título e data/hora do agendamento são obrigatórios.',
    })
  }
  const scheduledMs = new Date(scheduledAtRaw).getTime()
  if (isNaN(scheduledMs)) {
    return e.json(400, { success: false, message: 'Data/hora inválida.' })
  }

  try {
    const rec = new Record($app.findCollectionByNameOrId('scheduled_notifications'))
    rec.set('title', title)
    rec.set('message', message)
    rec.set('scheduled_at', new Date(scheduledMs).toISOString())
    rec.set('sent', false)
    rec.set('created_by', e.auth.id)
    $app.save(rec)
    return e.json(200, {
      success: true,
      id: rec.id,
      scheduled_at: new Date(scheduledMs).toISOString(),
      message: 'Notificação agendada para ' + new Date(scheduledMs).toLocaleString('pt-BR') + '.',
    })
  } catch (err) {
    console.warn('[scheduled_notifications] erro ao criar: ' + err)
    return e.json(500, { success: false, message: 'Falha ao criar o agendamento: ' + err })
  }
})

routerAdd('DELETE', '/backend/v1/notifications/scheduled', (e) => {
  if (!isScheduledNotifAdmin(e)) {
    return e.json(403, { success: false, message: 'Acesso restrito à administração.' })
  }
  const q = e.requestInfo().query || {}
  const id = ((q.id || '') + '').toString().trim()
  if (!id) {
    return e.json(400, { success: false, message: 'Parâmetro id é obrigatório.' })
  }
  try {
    const rec = $app.findRecordById('scheduled_notifications', id)
    $app.delete(rec)
    return e.json(200, { success: true, message: 'Agendamento excluído.' })
  } catch (err) {
    return e.json(404, { success: false, message: 'Agendamento não encontrado: ' + err })
  }
})
