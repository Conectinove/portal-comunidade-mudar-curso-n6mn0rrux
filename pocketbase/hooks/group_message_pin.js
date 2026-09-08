routerAdd(
  'POST',
  '/backend/v1/groups/messages/pin',
  (e) => {
    const body = e.requestInfo().body || {}
    const userId = e.auth?.id
    if (!userId) return e.unauthorizedError('Autenticação necessária')

    const messageId = body.message_id
    if (!messageId) return e.badRequestError('ID da mensagem é obrigatório')

    const isPinned = body.pin === undefined ? true : Boolean(body.pin)

    let updatedMessage = null

    try {
      const message = $app.findRecordById('group_messages', messageId)
      const groupId = message.getString('group')
      const group = $app.findRecordById('groups', groupId)
      const groupOwnerId = group.getString('owner')

      // Verificar permissão: dono do grupo ou admin da comunidade
      const requestingUser = $app.findRecordById('users', userId)
      const isAdmin = requestingUser && requestingUser.getString('role') === 'admin'
      const isOwner = groupOwnerId === userId

      if (!isAdmin && !isOwner) {
        return e.forbiddenError(
          'Apenas o dono do grupo ou administradores podem fixar/desafixar mensagens.',
        )
      }

      // Se for fixar (pin = true), opcionalmente desafixar as anteriores do mesmo grupo para manter 1 destaque limpo,
      // ou suportar múltiplas fixadas (o requisito diz: "se houver mais de uma fixada, mostrar a mais recente com contador").
      // Portanto, mantemos todas que estiverem com is_pinned = true e gravamos pinned_by e pinned_at.
      message.set('is_pinned', isPinned)
      if (isPinned) {
        message.set('pinned_by', userId)
        message.set('pinned_at', new Date().toISOString())
      } else {
        message.set('pinned_by', null)
        message.set('pinned_at', null)
      }

      $app.save(message)
      updatedMessage = message
    } catch (err) {
      console.error('Erro ao alternar fixação de mensagem:', err)
      return e.badRequestError('Não foi possível atualizar a fixação da mensagem.')
    }

    return e.json(200, {
      success: true,
      message_id: updatedMessage.id,
      is_pinned: updatedMessage.getBool('is_pinned'),
      pinned_by: updatedMessage.getString('pinned_by'),
      pinned_at: updatedMessage.getString('pinned_at'),
    })
  },
  $apis.requireAuth(),
)
