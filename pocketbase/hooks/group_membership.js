routerAdd(
  'POST',
  '/backend/v1/groups/membership',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')
    if (!body.group_id) return e.badRequestError('Selecione um grupo')

    const group = $app.findRecordById('groups', body.group_id)
    const current = group.get('members') || []
    const members = Array.isArray(current) ? current.slice() : []
    const index = members.indexOf(userId)
    const isPrivate = group.getBool('is_private')
    const ownerId = group.getString('owner')

    let joined = false
    if (index >= 0) {
      // Sair do grupo (se for dono e tiver outros membros, pode sair, ou se for o único membro)
      members.splice(index, 1)
    } else {
      // Tentar entrar no grupo
      // Se for privado e o usuário não for o dono nem admin, precisa verificar se possui convite aceito
      if (isPrivate && userId !== ownerId && e.auth?.get('role') !== 'admin') {
        let hasAcceptedInvite = false
        try {
          const invite = $app.findFirstRecordByData(
            'group_invites',
            'group',
            group.id,
            'invitee',
            userId,
          )
          if (invite && invite.getString('status') === 'accepted') {
            hasAcceptedInvite = true
          }
        } catch (_) {}

        if (!hasAcceptedInvite) {
          return e.forbiddenError('Este grupo é privado e aceita apenas membros convidados.')
        }
      }

      members.push(userId)
      joined = true
    }
    group.set('members', members)
    $app.save(group)
    return e.json(200, { joined: joined, members: members })
  },
  $apis.requireAuth(),
)
