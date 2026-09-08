migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const groupsCol = app.findCollectionByNameOrId('groups')

    // 1. Criar coleção 'group_messages'
    let groupMessagesCol
    try {
      groupMessagesCol = app.findCollectionByNameOrId('group_messages')
    } catch (_) {
      groupMessagesCol = new Collection({
        name: 'group_messages',
        type: 'base',
        // listRule e viewRule: membros do grupo ou admin
        listRule:
          "@request.auth.id != '' && (group.members:each ?= @request.auth.id || @request.auth.role = 'admin')",
        viewRule:
          "@request.auth.id != '' && (group.members:each ?= @request.auth.id || @request.auth.role = 'admin')",
        // createRule: apenas autor autenticado sendo membro do grupo
        createRule:
          "@request.auth.id != '' && author = @request.auth.id && (group.members:each ?= @request.auth.id || @request.auth.role = 'admin')",
        // updateRule: próprio autor ou admin
        updateRule:
          "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin')",
        // deleteRule: próprio autor, dono do grupo ou admin
        deleteRule:
          "@request.auth.id != '' && (author = @request.auth.id || group.owner = @request.auth.id || @request.auth.role = 'admin')",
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
            name: 'author',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'content',
            type: 'text',
            required: true,
            min: 1,
            max: 1000,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_group_messages_group_created ON group_messages (group, created DESC)',
          'CREATE INDEX idx_group_messages_author ON group_messages (author)',
        ],
      })
      app.save(groupMessagesCol)
    }

    // 2. Atualizar 'posts' para dar suporte a duelo compartilhado
    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      const postTypeField = postsCol.fields.getByName('post_type')
      if (postTypeField) {
        postTypeField.values = ['regular', 'certificate', 'duel']
      }

      if (!postsCol.fields.getByName('duel_friend')) {
        postsCol.fields.add(
          new RelationField({
            name: 'duel_friend',
            collectionId: usersCol.id,
            maxSelect: 1,
            required: false,
            cascadeDelete: false,
          }),
        )
      }

      if (!postsCol.fields.getByName('duel_user_xp')) {
        postsCol.fields.add(
          new NumberField({
            name: 'duel_user_xp',
            required: false,
          }),
        )
      }

      if (!postsCol.fields.getByName('duel_friend_xp')) {
        postsCol.fields.add(
          new NumberField({
            name: 'duel_friend_xp',
            required: false,
          }),
        )
      }

      if (!postsCol.fields.getByName('duel_data')) {
        postsCol.fields.add(
          new JSONField({
            name: 'duel_data',
            required: false,
            maxSize: 10240,
          }),
        )
      }

      app.save(postsCol)
    } catch (postsErr) {
      console.log('Aviso ao estender posts para duelo:', postsErr)
    }

    // 3. Semear mensagens iniciais de demonstração nos grupos existentes
    try {
      const allGroups = app.findRecordsByFilter('groups', "id != ''", '-created', 10, 0)
      for (const grp of allGroups) {
        const members = grp.get('members') || []
        const grpMembers = Array.isArray(members) ? members : []
        if (grpMembers.length === 0) continue

        let msgCount = 0
        try {
          msgCount = app.countRecords('group_messages', `group = "${grp.id}"`)
        } catch (_) {}

        if (msgCount === 0 && grpMembers[0]) {
          const firstMemberId = grpMembers[0]
          const msg = new Record(groupMessagesCol)
          msg.set('group', grp.id)
          msg.set('author', firstMemberId)
          msg.set(
            'content',
            'Boas-vindas ao chat do grupo! Vamos manter o foco nos estudos e tirar dúvidas por aqui. 🚀',
          )
          app.save(msg)

          if (grpMembers[1]) {
            const secondMemberId = grpMembers[1]
            const reply = new Record(groupMessagesCol)
            reply.set('group', grp.id)
            reply.set('author', secondMemberId)
            reply.set('content', 'Contem comigo! Animado para a meta desta semana. 💪')
            app.save(reply)
          }
        }
      }
    } catch (seedErr) {
      console.log('Aviso ao semear mensagens de grupo:', seedErr)
    }
  },
  (app) => {
    try {
      const groupMessagesCol = app.findCollectionByNameOrId('group_messages')
      app.delete(groupMessagesCol)
    } catch (_) {}

    try {
      const postsCol = app.findCollectionByNameOrId('posts')
      const df = postsCol.fields.getByName('duel_friend')
      if (df) postsCol.fields.remove(df)
      const dux = postsCol.fields.getByName('duel_user_xp')
      if (dux) postsCol.fields.remove(dux)
      const dfx = postsCol.fields.getByName('duel_friend_xp')
      if (dfx) postsCol.fields.remove(dfx)
      const dd = postsCol.fields.getByName('duel_data')
      if (dd) postsCol.fields.remove(dd)
      const typeF = postsCol.fields.getByName('post_type')
      if (typeF) {
        typeF.values = ['regular', 'certificate']
      }
      app.save(postsCol)
    } catch (_) {}
  },
)
