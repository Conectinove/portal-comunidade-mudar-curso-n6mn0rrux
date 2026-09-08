onRecordCreate((e) => {
  const message = e.record
  try {
    const groupId = message.getString('group')
    const authorId = message.getString('author')
    const content = message.getString('content') || ''

    if (!groupId || !authorId) {
      throw new BadRequestError('Mensagem inválida: grupo e autor são obrigatórios.')
    }

    if (content.length > 1000) {
      throw new BadRequestError('A mensagem deve ter no máximo 1000 caracteres.')
    }

    const group = $app.findRecordById('groups', groupId)
    const members = group.get('members') || []
    const memberList = Array.isArray(members) ? members : []
    const isMember = memberList.indexOf(authorId) >= 0

    // Verificar se o autor é membro do grupo ou admin
    let isAdmin = false
    try {
      const author = $app.findRecordById('users', authorId)
      if (author && author.getString('role') === 'admin') {
        isAdmin = true
      }
    } catch (_) {}

    if (!isMember && !isAdmin) {
      throw new ForbiddenError('Apenas membros do grupo podem enviar mensagens no chat interno.')
    }
  } catch (err) {
    if (err instanceof BadRequestError || err instanceof ForbiddenError) {
      throw err
    }
    console.error('Erro na validação da mensagem de grupo:', err)
  }
  e.next()
}, 'group_messages')
