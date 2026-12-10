/// <reference path="../pb_data/types.d.ts" />
// 0.0.1010 — Interações + agendamento das páginas personalizadas:
//  1) cron que publica automaticamente rascunhos com scheduled_at <= agora
//  2) recálculo dos contadores (likes_count/comments_count) a cada save de
//     page_likes / page_comments — números reais, nunca estimados
//  3) endpoint POST /backend/v1/portal-custom-pages/{id}/interactions →
//     devolve liked (p/ o usuário atual), likes, comments
// Regras do projeto: e.requestInfo() (nunca $apis.requestInfo);
// findCollectionByNameOrId lança quando a coleção não existe — tratar sem
// quebrar o hook.
cronAdd('portalPagesScheduledPublish', '*/2 * * * *', () => {
  try {
    const now = new Date().toISOString().replace('T', ' ')
    let records = []
    try {
      records = $app.findRecordsByFilter(
        'portal_custom_pages',
        "status = 'draft' && scheduled_at != '' && scheduled_at <= @now",
        'scheduled_at',
        50,
        0,
      )
    } catch (err) {
      console.error('[portal-pages-cron] findRecordsByFilter falhou:', err)
      return
    }
    let published = 0
    records.forEach((rec) => {
      try {
        rec.set('status', 'published')
        rec.set('scheduled_at', null)
        $app.save(rec)
        published++
      } catch (err) {
        console.error('[portal-pages-cron] falha ao publicar', rec.get('id'), err)
      }
    })
    if (published) {
      console.log(
        '[portal-pages-cron] páginas publicadas automaticamente:',
        published,
        'agora =',
        now,
      )
    }
  } catch (err) {
    console.error('[portal-pages-cron] erro inesperado:', err)
  }
})

const recountInteractions = (pageId) => {
  if (!pageId) return
  try {
    const page = $app.findRecordById('portal_custom_pages', pageId)
    let likes = 0
    try {
      likes = $app.countRecords('page_likes', { page: pageId })
    } catch {
      try {
        likes = $app.findRecordsByFilter('page_likes', "page = '" + pageId + "'", '', 0, 0).length
      } catch {
        likes = Number(page.get('likes_count') || 0)
      }
    }
    let comments = 0
    try {
      comments = $app.countRecords('page_comments', { page: pageId })
    } catch {
      try {
        comments = $app.findRecordsByFilter(
          'page_comments',
          "page = '" + pageId + "'",
          '',
          0,
          0,
        ).length
      } catch {
        comments = Number(page.get('comments_count') || 0)
      }
    }
    page.set('likes_count', Number(likes) || 0)
    page.set('comments_count', Number(comments) || 0)
    $app.save(page)
  } catch {
    // página pode ter sido apagada entre o save e o recount — ignorar
  }
}

onRecordAfterCreateSuccess(
  (e) => {
    recountInteractions(String(e.record.get('page') || ''))
  },
  'page_likes',
  'page_comments',
)

onRecordAfterDeleteSuccess(
  (e) => {
    recountInteractions(String(e.record.get('page') || ''))
  },
  'page_likes',
  'page_comments',
)

onRecordAfterUpdateSuccess(
  (e) => {
    recountInteractions(String(e.record.get('page') || ''))
  },
  'page_likes',
  'page_comments',
)

routerAdd('POST', '/backend/v1/portal-custom-pages/{id}/interactions', (c) => {
  try {
    const id = String(c.request.pathValue('id') || '').trim()
    if (!id) {
      return c.json(400, { success: false, error: 'id da página obrigatório' })
    }
    let page = null
    try {
      page = $app.findRecordById('portal_custom_pages', id)
    } catch {
      return c.json(404, { success: false, error: 'página não encontrada' })
    }
    const authId = c.auth && c.auth.id ? String(c.auth.id) : ''
    let liked = false
    if (authId) {
      try {
        const existing = $app.findFirstRecordByFilter(
          'page_likes',
          "page = '" + id + "' && user = '" + authId + "'",
        )
        liked = !!existing
      } catch {
        liked = false
      }
    }
    return c.json(200, {
      success: true,
      liked,
      likes: Number(page.get('likes_count') || 0),
      comments: Number(page.get('comments_count') || 0),
    })
  } catch (err) {
    console.error('[portal-pages-interactions] erro:', err)
    return c.json(500, { success: false, error: String(err) })
  }
})
