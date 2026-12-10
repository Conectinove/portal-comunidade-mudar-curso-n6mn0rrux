// Frente 2 — Hook de moderação de comentários de páginas (page_comments).
// POST /backend/v1/page-comments-moderate
//   body {}                                    → lista todos (autor/página/texto/data/status)
//   body { action: 'approve'|'hide', id }      → grava status 'aprovado'/'oculto'
//   body { action: 'delete', id }              → exclui o comentário
// Segurança: $apis.requireAuth() + checagem de role admin_master no handler
// (mesmo padrão do hook reviews_moderate.js, que já está no ar).
// Regras do JSVM: e.requestInfo() (nunca $apis.requestInfo); helpers top-level
// não são visíveis nos callbacks — lógica toda inline.

routerAdd(
  'POST',
  '/backend/v1/page-comments-moderate',
  (e) => {
    const info = e.requestInfo()
    const auth = e.auth
    if (!auth) {
      return e.json(401, { success: false, error: 'Autenticação obrigatória.' })
    }
    if (auth.getString('role') !== 'admin_master') {
      return e.json(403, { success: false, error: 'Acesso restrito a administradores master.' })
    }

    const body = (info && info.body) || {}
    const action = body.action || 'list'

    // ---------- APPROVE / HIDE ----------
    if (action === 'approve' || action === 'hide') {
      const id = body.id ? String(body.id) : ''
      if (!id) {
        return e.json(400, { success: false, error: 'Informe o id do comentário.' })
      }
      let record = null
      try {
        record = $app.findRecordById('page_comments', id)
      } catch (_) {
        return e.json(404, { success: false, error: 'Comentário não encontrado.' })
      }
      try {
        record.set('status', action === 'approve' ? 'aprovado' : 'oculto')
        $app.save(record)
      } catch (err) {
        return e.json(500, { success: false, error: 'Falha ao atualizar status: ' + err })
      }
      return e.json(200, {
        success: true,
        id: id,
        status: action === 'approve' ? 'aprovado' : 'oculto',
      })
    }

    // ---------- DELETE ----------
    if (action === 'delete') {
      const id = body.id ? String(body.id) : ''
      if (!id) {
        return e.json(400, { success: false, error: 'Informe o id do comentário a excluir.' })
      }
      let record = null
      try {
        record = $app.findRecordById('page_comments', id)
      } catch (_) {
        return e.json(404, { success: false, error: 'Comentário não encontrado.' })
      }
      try {
        $app.delete(record)
      } catch (err) {
        return e.json(500, { success: false, error: 'Falha ao excluir comentário: ' + err })
      }
      return e.json(200, { success: true })
    }

    // ---------- LIST ----------
    try {
      const records = $app.findRecordsByFilter('page_comments', '', '-created', 500, 0)
      const comments = []
      for (const r of records) {
        let pageName = ''
        let pageSlug = ''
        try {
          const p = $app.findRecordById('portal_custom_pages', r.getString('page'))
          pageName = p.getString('name') || ''
          pageSlug = p.getString('slug') || ''
        } catch (_) {
          // página removida: mantém só o id
        }

        let userName = r.getString('user_name')
        let userEmail = ''
        try {
          const u = $app.findRecordById('users', r.getString('user'))
          if (!userName) userName = u.getString('name') || ''
          userEmail = u.getString('email') || ''
        } catch (_) {
          // autor removido: mantém o user_name gravado no comentário
        }

        comments.push({
          id: r.id,
          page: r.getString('page'),
          page_name: pageName,
          page_slug: pageSlug,
          user: r.getString('user'),
          user_name: userName,
          user_email: userEmail,
          body: r.getString('body'),
          status: r.getString('status') || 'aprovado',
          created: r.getString('created'),
        })
      }
      return e.json(200, { success: true, comments })
    } catch (err) {
      return e.json(500, { success: false, error: 'Falha ao listar comentários: ' + err })
    }
  },
  $apis.requireAuth(),
)
