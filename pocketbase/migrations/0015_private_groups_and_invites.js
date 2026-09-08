migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const groupsCol = app.findCollectionByNameOrId('groups')

    // 1. Adicionar campo 'is_private' na coleção 'groups'
    if (!groupsCol.fields.getByName('is_private')) {
      groupsCol.fields.add(
        new BoolField({
          name: 'is_private',
          required: false,
        }),
      )
    }

    // Atualizar regras de groups:
    // listRule e viewRule: acessível para usuários autenticados
    // createRule: qualquer autenticado como owner
    // updateRule: owner ou admin pode editar
    // deleteRule: owner ou admin pode deletar
    groupsCol.listRule = "@request.auth.id != ''"
    groupsCol.viewRule = "@request.auth.id != ''"
    groupsCol.createRule = "@request.auth.id != '' && owner = @request.auth.id"
    groupsCol.updateRule =
      "@request.auth.id != '' && (owner = @request.auth.id || @request.auth.role = 'admin')"
    groupsCol.deleteRule =
      "@request.auth.id != '' && (owner = @request.auth.id || @request.auth.role = 'admin')"

    app.save(groupsCol)

    // 2. Criar coleção 'group_invites' para convites de grupos privados
    let invitesCol
    try {
      invitesCol = app.findCollectionByNameOrId('group_invites')
    } catch (_) {
      invitesCol = new Collection({
        name: 'group_invites',
        type: 'base',
        // O usuário pode listar se for o remetente (inviter), convidado (invitee) ou dono/membro do grupo
        listRule:
          "@request.auth.id != '' && (invitee = @request.auth.id || inviter = @request.auth.id || group.owner = @request.auth.id)",
        viewRule:
          "@request.auth.id != '' && (invitee = @request.auth.id || inviter = @request.auth.id || group.owner = @request.auth.id)",
        createRule:
          "@request.auth.id != '' && inviter = @request.auth.id && invitee != @request.auth.id",
        updateRule:
          "@request.auth.id != '' && (invitee = @request.auth.id || inviter = @request.auth.id || group.owner = @request.auth.id)",
        deleteRule:
          "@request.auth.id != '' && (inviter = @request.auth.id || group.owner = @request.auth.id)",
        fields: [
          {
            name: 'group',
            type: 'relation',
            required: true,
            collectionId: groupsCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'inviter',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'invitee',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'status',
            type: 'select',
            required: true,
            values: ['pending', 'accepted', 'rejected'],
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_group_invites_unique ON group_invites (group, invitee)',
          'CREATE INDEX idx_group_invites_invitee ON group_invites (invitee, status)',
          'CREATE INDEX idx_group_invites_group ON group_invites (group)',
        ],
      })
      app.save(invitesCol)
    }

    // 3. Semear um grupo privado de demonstração se ainda não existir
    try {
      const ronaldo = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
      const carlos = app.findAuthRecordByEmail('users', 'carlos.seed@mudarcurso.com.br')
      const luciane = app.findAuthRecordByEmail('users', 'luciane.seed@mudarcurso.com.br')

      let existingDemoPrivateGroup = null
      try {
        existingDemoPrivateGroup = app.findFirstRecordByData(
          'groups',
          'name',
          'Grupo de Elite — Medicina & Redação Nota 1000',
        )
      } catch (_) {}

      if (!existingDemoPrivateGroup && ronaldo) {
        const demoGroup = new Record(groupsCol)
        demoGroup.set('name', 'Grupo de Elite — Medicina & Redação Nota 1000')
        demoGroup.set(
          'description',
          'Grupo fechado e exclusivo para debates aprofundados, correções mútuas de redação e metas diárias intensivas. Entrada restrita a convidados.',
        )
        demoGroup.set('owner', ronaldo.id)
        const initialMembers = [ronaldo.id]
        if (carlos) initialMembers.push(carlos.id)
        demoGroup.set('members', initialMembers)
        demoGroup.set('is_private', true)
        app.save(demoGroup)

        // Enviar um convite pendente para a Luciane para testar fluxo de convite
        if (luciane && invitesCol) {
          try {
            const invite = new Record(invitesCol)
            invite.set('group', demoGroup.id)
            invite.set('inviter', ronaldo.id)
            invite.set('invitee', luciane.id)
            invite.set('status', 'pending')
            app.save(invite)
          } catch (_) {}
        }
      }
    } catch (seedErr) {
      console.log('Aviso ao semear grupo privado:', seedErr)
    }
  },
  (app) => {
    try {
      const invitesCol = app.findCollectionByNameOrId('group_invites')
      app.delete(invitesCol)
    } catch (_) {}

    try {
      const groupsCol = app.findCollectionByNameOrId('groups')
      const field = groupsCol.fields.getByName('is_private')
      if (field) {
        groupsCol.fields.remove(field)
        app.save(groupsCol)
      }
    } catch (_) {}
  },
)
