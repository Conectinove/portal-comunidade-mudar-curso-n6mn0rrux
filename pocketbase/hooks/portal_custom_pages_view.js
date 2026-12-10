/// <reference path="../pb_data/types.d.ts" />
// 0.0.908 — Analytics de páginas personalizadas.
// POST /backend/v1/portal-custom-pages/{id}/view → incrementa views (+1) e,
// quando o cliente marca `unique: true` (visitor id anônimo em localStorage no
// lado do cliente), unique_visitors (+1). Escrita direta na coleção NÃO é
// pública: apenas este hook (contexto servidor) altera os contadores.
routerAdd('POST', '/backend/v1/portal-custom-pages/{id}/view', (e) => {
  try {
    const id = String(e.request.pathValue('id') || '').trim()
    if (!id) {
      e.next()
      return e.json(400, { success: false, error: 'id da página obrigatório' })
    }

    let page = null
    try {
      page = $app.findRecordById('portal_custom_pages', id)
    } catch {
      e.next()
      return e.json(404, { success: false, error: 'página não encontrada' })
    }

    // Apenas páginas publicadas (ou agendadas cuja hora já chegou) contam view.
    const status = String(page.get('status') || '')
    const scheduledAtRaw = String(page.get('scheduled_at') || '')
    let isPublic = status === 'published'
    if (!isPublic && scheduledAtRaw) {
      try {
        isPublic = new Date(scheduledAtRaw).getTime() <= Date.now()
      } catch {
        isPublic = false
      }
    }
    if (!isPublic) {
      e.next()
      return e.json(403, { success: false, error: 'página não está publicada' })
    }

    const body = (e.requestInfo() && e.requestInfo().body) || {}
    const countsUnique = body.unique === true

    const rec = $app.findRecordById('portal_custom_pages', id)
    rec.set('views', Number(rec.get('views') || 0) + 1)
    if (countsUnique) {
      rec.set('unique_visitors', Number(rec.get('unique_visitors') || 0) + 1)
    }
    rec.set('last_viewed_at', new Date().toISOString().replace('T', ' '))
    $app.save(rec)

    e.next()
    return e.json(200, {
      success: true,
      views: Number(rec.get('views') || 0),
      unique_visitors: Number(rec.get('unique_visitors') || 0),
    })
  } catch (err) {
    console.error('[portal-custom-pages-view] Erro:', err)
    e.next()
    return e.json(500, { success: false, error: String(err) })
  }
})
