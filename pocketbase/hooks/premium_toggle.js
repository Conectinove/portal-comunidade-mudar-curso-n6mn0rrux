// Frente 1 (backend) — Promover/rebaixar usuário para 'estudante_premium' (admin-only).
// Rota: POST /backend/v1/admin/users/premium-toggle
// Body: { user_id: string }
// O role 'estudante_premium' já existe no select users.role — não criamos campo novo.
routerAdd(
  'POST',
  '/backend/v1/admin/users/premium-toggle',
  (e) => {
    const auth = e.auth
    if (!auth) return e.unauthorizedError('Autenticação necessária')
    const callerRole = (auth.getString('role') || '').trim()
    if (callerRole !== 'admin_master' && callerRole !== 'admin') {
      return e.forbiddenError('Acesso restrito — apenas admin master/admin')
    }

    const body = e.requestInfo().body || {}
    const targetUserId = String(body.user_id || '')
    if (!targetUserId) return e.badRequestError('Informe o user_id')

    let target
    try {
      target = $app.findRecordById('users', targetUserId)
    } catch (_) {
      return e.badRequestError('Usuário não encontrado')
    }

    const currentRole = (target.getString('role') || '').trim()
    // 'member' não existe no select users.role — o role comum é 'estudante'
    // (mesmo valor usado pelo asaas_webhook.js ao rebaixar por inadimplência)
    const nextRole = currentRole === 'estudante_premium' ? 'estudante' : 'estudante_premium'
    if (targetUserId === auth.id && nextRole === 'estudante') {
      return e.badRequestError('Você não pode remover seu próprio acesso admin')
    }

    try {
      target.set('role', nextRole)
      $app.save(target)
    } catch (err) {
      return e.badRequestError('Não foi possível atualizar o papel: ' + err)
    }

    return e.json(200, {
      ok: true,
      user_id: targetUserId,
      role: nextRole,
      is_premium: nextRole === 'estudante_premium',
    })
  },
  $apis.requireAuth(),
)
