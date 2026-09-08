onRecordAfterUpdateSuccess((e) => {
  const invite = e.record
  try {
    const status = invite.getString('status')
    const originalStatus = invite.original().getString('status')
    const groupId = invite.getString('group')
    const inviteeId = invite.getString('invitee')
    const inviterId = invite.getString('inviter')

    if (originalStatus === 'pending' && status === 'accepted' && groupId && inviteeId) {
      // 1. Adicionar o usuário aos membros do grupo automaticamente
      try {
        const group = $app.findRecordById('groups', groupId)
        const currentMembers = group.get('members') || []
        const members = Array.isArray(currentMembers) ? currentMembers.slice() : []
        if (members.indexOf(inviteeId) < 0) {
          members.push(inviteeId)
          group.set('members', members)
          $app.save(group)
        }

        // 2. Notificar o dono/inviter de que o convite foi aceito
        if (inviterId && inviterId !== inviteeId) {
          const invitee = $app.findRecordById('users', inviteeId)
          const inviteeName = invitee ? invitee.getString('name') || 'O convidado' : 'O convidado'
          const groupName = group.getString('name') || 'seu grupo'

          const notifCol = $app.findCollectionByNameOrId('notifications')
          const notif = new Record(notifCol)
          notif.set('user', inviterId)
          notif.set('title', '🎉 Convite de Grupo Aceito!')
          notif.set(
            'body',
            inviteeName + ' aceitou seu convite e agora faz parte do grupo "' + groupName + '"!',
          )
          notif.set('read', false)
          $app.save(notif)
        }
      } catch (saveErr) {
        console.error('Falha ao adicionar membro ao grupo após aceite do convite:', saveErr)
      }
    }
  } catch (err) {
    console.error('Falha no hook de atualização de group_invite:', err)
  }
  e.next()
}, 'group_invites')
