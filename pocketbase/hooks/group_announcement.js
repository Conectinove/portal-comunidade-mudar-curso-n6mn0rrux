routerAdd(
  'POST',
  '/backend/v1/groups/announcement',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')

    const groupId = body.group_id
    if (!groupId) return e.badRequestError('ID do grupo é obrigatório')

    // announcement pode ser string vazia para remover, ou texto
    const announcementText = typeof body.announcement === 'string' ? body.announcement.trim() : ''

    let updatedGroup = null

    try {
      const group = $app.findRecordById('groups', groupId)
      const groupOwnerId = group.getString('owner')

      // Verificar permissão: dono do grupo ou admin da comunidade
      const requestingUser = $app.findRecordById('users', userId)
      const isAdmin = requestingUser && requestingUser.getString('role') === 'admin'
      const isOwner = groupOwnerId === userId

      if (!isAdmin && !isOwner) {
        return e.forbiddenError(
          'Apenas o dono do grupo ou administradores podem definir ou remover o anúncio permanente.',
        )
      }

      if (announcementText.length > 0) {
        group.set('pinned_announcement', announcementText)
        group.set('pinned_announcement_author', userId)
        group.set('pinned_announcement_at', new Date().toISOString())
      } else {
        group.set('pinned_announcement', '')
        group.set('pinned_announcement_author', null)
        group.set('pinned_announcement_at', null)
      }

      $app.save(group)
      updatedGroup = group
    } catch (err) {
      console.error('Erro ao atualizar anúncio permanente do grupo:', err)
      return e.badRequestError('Não foi possível atualizar o anúncio do grupo.')
    }

    return e.json(200, {
      success: true,
      group_id: updatedGroup.id,
      pinned_announcement: updatedGroup.getString('pinned_announcement'),
      pinned_announcement_author: updatedGroup.getString('pinned_announcement_author'),
      pinned_announcement_at: updatedGroup.getString('pinned_announcement_at'),
    })
  },
  $apis.requireAuth(),
)
