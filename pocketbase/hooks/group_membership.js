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
    let joined = false
    if (index >= 0) {
      members.splice(index, 1)
    } else {
      members.push(userId)
      joined = true
    }
    group.set('members', members)
    $app.save(group)
    return e.json(200, { joined: joined, members: members })
  },
  $apis.requireAuth(),
)
