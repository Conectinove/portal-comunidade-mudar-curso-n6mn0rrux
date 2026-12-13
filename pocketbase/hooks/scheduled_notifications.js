// Frente 3 — Notificações agendadas do portal (/gestao)
// Cron a cada 5 min: entrega as notificações cujo scheduled_at <= agora, com:
//   - registro em `notifications` (sino do Layout, exibido em tempo real)
//   - e-mail transacional quando email_enabled (padrão $app.newMailClient())
// Marca sent=true/sent_at/status='sent' ou status='error' com a mensagem do erro.
//
// Rotas admin (login + role admin/admin_master):
//   GET    /backend/v1/notifications/scheduled            — lista
//   POST   /backend/v1/notifications/scheduled            — cria
//   PUT    /backend/v1/notifications/scheduled?id=X       — edita pendente
//   DELETE /backend/v1/notifications/scheduled?id=X       — exclui
//   POST   /backend/v1/notifications/scheduled/cancel     — cancela pendente
//
// Convenções do projeto (JSVM v0.23+): e.requestInfo() (nunca $apis.requestInfo),
// new Record(collection) com .set, e.next() em finally. IMPORTANTE: helpers/
// constantes do topo do arquivo NÃO são visíveis dentro dos callbacks de rota
// neste JSVM — toda lógica necessária fica inline no próprio callback.

cronAdd('entregar_notificacoes_agendadas', '*/5 * * * *', () => {
  try {
    const nowIso = new Date().toISOString()
    const due = $app.findRecordsByFilter(
      'scheduled_notifications',
      'sent != true && status != "cancelled" && scheduled_at <= "' + nowIso + '"',
      'scheduled_at',
      50,
      0,
    )
    if (due.length === 0) return

    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Portal MudarCurso.com.br'
    const baseUrl = $os.getenv('PORTAL_BASE_URL') || 'https://www.mudarcurso.com.br'

    let okCount = 0
    let errCount = 0
    for (const sched of due) {
      const title = sched.getString('title') || 'Notificação'
      const message = sched.getString('message') || ''
      const audience = sched.getString('audience') || 'all'
      const emailEnabled = sched.getBool('email_enabled')

      try {
        // Público-alvo: 'all' = todos os membros verificados; 'admins' = admin/admin_master
        const filter =
          audience === 'admins' ? "role = 'admin' || role = 'admin_master'" : 'verified = true'
        const targets = $app.findRecordsByFilter('users', filter, '-created', 500, 0)
        if (targets.length === 0) {
          throw 'Nenhum destinatário encontrado para o público selecionado.'
        }

        let delivered = 0
        for (const user of targets) {
          // 1. Sino (coleção notifications)
          try {
            const notif = new Record($app.findCollectionByNameOrId('notifications'))
            notif.set('user', user.id)
            notif.set('title', title)
            notif.set('body', message)
            notif.set('read', false)
            $app.save(notif)
            delivered++
          } catch (notifErr) {
            console.warn('[scheduled_notifications] falha no sino p/ ' + user.id + ': ' + notifErr)
          }

          // 2. E-mail transacional (opcional)
          if (emailEnabled) {
            const userEmail = (user.getString('email') || '').trim()
            if (userEmail) {
              try {
                const safeTitle = ('' + title).replace(/[<>&]/g, ' ')
                const safeMsg = ('' + (message || title)).replace(/[<>&]/g, ' ')
                const userName = user.getString('name') || 'Membro'
                const htmlBody =
                  '<!DOCTYPE html><html><head><meta charset="utf-8">' +
                  '<style>' +
                  'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;background:#f6f3fb;margin:0;padding:24px;color:#2d264b;}' +
                  '.card{max-width:560px;margin:0 auto;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 8px 30px rgba(139,92,246,.12);}' +
                  '.header{background:linear-gradient(135deg,#7c3aed,#ec4899);padding:32px 24px;text-align:center;color:#fff;}' +
                  '.header h1{margin:0;font-size:22px;font-weight:900;letter-spacing:-.5px;}' +
                  '.content{padding:28px 24px;font-size:14px;line-height:1.6;}' +
                  '.box{background:#faf5ff;border:1px solid #ede9fe;border-radius:14px;padding:18px;margin:20px 0;}' +
                  '.btn{display:inline-block;background:linear-gradient(135deg,#7c3aed,#ec4899);color:#fff!important;text-decoration:none;padding:12px 28px;border-radius:99px;font-weight:800;font-size:13px;margin:16px 0 10px;}' +
                  '.footer{text-align:center;font-size:11px;color:#8c829e;padding:20px 24px;border-top:1px solid #f1edfb;}' +
                  '</style></head><body>' +
                  '<div class="card">' +
                  '<div class="header"><h1>' +
                  safeTitle +
                  '</h1></div>' +
                  '<div class="content">' +
                  '<p>Olá, <strong>' +
                  userName +
                  '</strong>!</p>' +
                  '<div class="box"><p>' +
                  safeMsg +
                  '</p></div>' +
                  '<div style="text-align:center;"><a href="' +
                  baseUrl +
                  '/comunidade/feed" class="btn">Abrir o portal</a></div>' +
                  '</div>' +
                  '<div class="footer">Comunidade MudarCurso · <a href="' +
                  baseUrl +
                  '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a></div>' +
                  '</div></body></html>'

                const mailMsg = new MailerMessage()
                mailMsg.from = { address: senderAddr, name: senderName }
                mailMsg.to = [{ address: userEmail, name: userName }]
                mailMsg.subject = title + ' · Comunidade MudarCurso'
                mailMsg.html = htmlBody
                $app.newMailClient().send(mailMsg)
              } catch (mailErr) {
                console.warn(
                  '[scheduled_notifications] falha no e-mail p/ ' + user.id + ': ' + mailErr,
                )
              }
            }
          }
        }

        if (delivered === 0) {
          throw 'Nenhuma notificação entregue aos ' + targets.length + ' destinatários.'
        }

        sched.set('sent', true)
        sched.set('sent_at', new Date().toISOString())
        sched.set('status', 'sent')
        sched.set('error', '')
        $app.save(sched)
        okCount++
      } catch (errOne) {
        try {
          sched.set('status', 'error')
          sched.set('error', ('' + errOne).slice(0, 500))
          $app.save(sched)
        } catch (_) {}
        errCount++
        console.warn('[scheduled_notifications] falha ao entregar ' + sched.id + ': ' + errOne)
      }
    }
    console.log(
      '[scheduled_notifications] processadas: ' +
        due.length +
        ' ok=' +
        okCount +
        ' erro=' +
        errCount,
    )
  } catch (errFatal) {
    console.warn('[scheduled_notifications] erro inesperado no cron: ' + errFatal)
  }
})

// NOTA: helpers/constantes do topo NÃO são visíveis dentro dos callbacks de
// rota neste JSVM — a checagem de role está inline em cada rota abaixo.

routerAdd('GET', '/backend/v1/notifications/scheduled', (e) => {
  let resp
  try {
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || (role !== 'admin' && role !== 'admin_master')) {
      resp = e.json(403, { success: false, message: 'Acesso restrito à administração.' })
      return resp
    }
    const items = []
    const rows = $app.findRecordsByFilter('scheduled_notifications', "id != ''", '-created', 100, 0)
    for (const r of rows) {
      items.push({
        id: r.id,
        title: r.getString('title') || '',
        message: r.getString('message') || '',
        scheduled_at: r.get('scheduled_at') || null,
        sent: r.getBool('sent'),
        sent_at: r.get('sent_at') || null,
        status: r.getString('status') || (r.getBool('sent') ? 'sent' : 'scheduled'),
        error: r.getString('error') || '',
        audience: r.getString('audience') || 'all',
        email_enabled: r.getBool('email_enabled'),
        created: r.get('created') || null,
      })
    }
    resp = e.json(200, { success: true, items: items })
  } catch (err) {
    console.warn('[scheduled_notifications] erro ao listar: ' + err)
    resp = e.json(500, { success: false, message: 'Falha ao listar: ' + err })
  }
  return resp
})

routerAdd('POST', '/backend/v1/notifications/scheduled', (e) => {
  let resp
  try {
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || (role !== 'admin' && role !== 'admin_master')) {
      resp = e.json(403, { success: false, message: 'Acesso restrito à administração.' })
      return resp
    }
    const data = e.requestInfo().body || {}
    const title = (data.title || '').toString().trim()
    const message = (data.message || '').toString().trim()
    const scheduledAtRaw = (data.scheduled_at || '').toString().trim()
    const audience = (data.audience || 'all').toString().trim() === 'admins' ? 'admins' : 'all'
    const emailEnabled = data.email_enabled === true

    if (!title || !scheduledAtRaw) {
      resp = e.json(400, {
        success: false,
        message: 'Título e data/hora do agendamento são obrigatórios.',
      })
      return resp
    }
    const scheduledMs = new Date(scheduledAtRaw).getTime()
    if (isNaN(scheduledMs)) {
      resp = e.json(400, { success: false, message: 'Data/hora inválida.' })
      return resp
    }

    const rec = new Record($app.findCollectionByNameOrId('scheduled_notifications'))
    rec.set('title', title)
    rec.set('message', message)
    rec.set('scheduled_at', new Date(scheduledMs).toISOString())
    rec.set('sent', false)
    rec.set('status', 'scheduled')
    rec.set('audience', audience)
    rec.set('email_enabled', emailEnabled)
    rec.set('created_by', e.auth.id)
    $app.save(rec)
    resp = e.json(200, {
      success: true,
      id: rec.id,
      message: 'Notificação agendada para ' + new Date(scheduledMs).toLocaleString('pt-BR') + '.',
    })
  } catch (err) {
    console.warn('[scheduled_notifications] erro ao criar: ' + err)
    resp = e.json(500, { success: false, message: 'Falha ao criar o agendamento: ' + err })
  }
  return resp
})

// Editar um agendamento pendente (título, mensagem, data, público, e-mail)
routerAdd('PUT', '/backend/v1/notifications/scheduled', (e) => {
  let resp
  try {
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || (role !== 'admin' && role !== 'admin_master')) {
      resp = e.json(403, { success: false, message: 'Acesso restrito à administração.' })
      return resp
    }
    const info = e.requestInfo()
    const body = info.body || {}
    const q = info.query || {}
    const id = ((body.id || q.id || '') + '').toString().trim()
    if (!id) {
      resp = e.json(400, { success: false, message: 'Parâmetro id é obrigatório.' })
      return resp
    }
    const rec = $app.findRecordById('scheduled_notifications', id)
    if (rec.getBool('sent')) {
      resp = e.json(400, {
        success: false,
        message: 'Notificação já enviada — não pode ser editada.',
      })
      return resp
    }
    const title = (body.title || '').toString().trim()
    if (title) rec.set('title', title)
    if (typeof body.message === 'string') rec.set('message', body.message.trim())
    const scheduledAtRaw = (body.scheduled_at || '').toString().trim()
    if (scheduledAtRaw) {
      const ms = new Date(scheduledAtRaw).getTime()
      if (isNaN(ms)) {
        resp = e.json(400, { success: false, message: 'Data/hora inválida.' })
        return resp
      }
      rec.set('scheduled_at', new Date(ms).toISOString())
    }
    if (body.audience) rec.set('audience', body.audience === 'admins' ? 'admins' : 'all')
    if (typeof body.email_enabled === 'boolean') rec.set('email_enabled', body.email_enabled)
    rec.set('status', 'scheduled')
    rec.set('error', '')
    $app.save(rec)
    resp = e.json(200, { success: true, message: 'Agendamento atualizado.' })
  } catch (err) {
    resp = e.json(404, { success: false, message: 'Agendamento não encontrado: ' + err })
  }
  return resp
})

// Cancelar um agendamento pendente (status 'cancelled'; sent=true impede reentrega)
routerAdd('POST', '/backend/v1/notifications/scheduled/cancel', (e) => {
  let resp
  try {
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || (role !== 'admin' && role !== 'admin_master')) {
      resp = e.json(403, { success: false, message: 'Acesso restrito à administração.' })
      return resp
    }
    const info = e.requestInfo()
    const data = info.body || {}
    const q = info.query || {}
    const id = ((data.id || q.id || '') + '').toString().trim()
    if (!id) {
      resp = e.json(400, { success: false, message: 'Parâmetro id é obrigatório.' })
      return resp
    }
    const rec = $app.findRecordById('scheduled_notifications', id)
    if (rec.getBool('sent')) {
      resp = e.json(400, { success: false, message: 'Notificação já enviada.' })
      return resp
    }
    rec.set('status', 'cancelled')
    rec.set('sent', true)
    rec.set('sent_at', new Date().toISOString())
    rec.set('error', 'Cancelada pela administração.')
    $app.save(rec)
    resp = e.json(200, { success: true, message: 'Agendamento cancelado.' })
  } catch (err) {
    resp = e.json(404, { success: false, message: 'Agendamento não encontrado: ' + err })
  }
  return resp
})

routerAdd('DELETE', '/backend/v1/notifications/scheduled', (e) => {
  let resp
  try {
    const role = ((e.auth && e.auth.getString('role')) || '').trim()
    if (!e.auth || !e.auth.id || (role !== 'admin' && role !== 'admin_master')) {
      resp = e.json(403, { success: false, message: 'Acesso restrito à administração.' })
      return resp
    }
    const q = e.requestInfo().query || {}
    const id = ((q.id || '') + '').toString().trim()
    if (!id) {
      resp = e.json(400, { success: false, message: 'Parâmetro id é obrigatório.' })
      return resp
    }
    const rec = $app.findRecordById('scheduled_notifications', id)
    $app.delete(rec)
    resp = e.json(200, { success: true, message: 'Agendamento excluído.' })
  } catch (err) {
    resp = e.json(404, { success: false, message: 'Agendamento não encontrado: ' + err })
  }
  return resp
})
