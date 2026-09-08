migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const groupsCol = app.findCollectionByNameOrId('groups')

    // 1. Criar coleção 'user_onboarding'
    let onboardingCol
    try {
      onboardingCol = app.findCollectionByNameOrId('user_onboarding')
    } catch (_) {
      onboardingCol = new Collection({
        name: 'user_onboarding',
        type: 'base',
        // O usuário só vê, cria e edita o seu próprio onboarding
        listRule: "@request.auth.id != '' && user = @request.auth.id",
        viewRule: "@request.auth.id != '' && user = @request.auth.id",
        createRule: "@request.auth.id != '' && user = @request.auth.id",
        updateRule: "@request.auth.id != '' && user = @request.auth.id",
        deleteRule: "@request.auth.id != '' && user = @request.auth.id",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'completed',
            type: 'bool',
            required: false,
          },
          {
            name: 'completed_at',
            type: 'date',
            required: false,
          },
          {
            name: 'reward_claimed',
            type: 'bool',
            required: false,
          },
          {
            name: 'dismissed',
            type: 'bool',
            required: false,
          },
          {
            name: 'completed_steps',
            type: 'json',
            required: false,
            maxSize: 5120,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_user_onboarding_user ON user_onboarding (user)'],
      })
      app.save(onboardingCol)
    }

    // 2. Adicionar campos 'is_pinned' e 'pinned_by' na coleção 'group_messages'
    try {
      const messagesCol = app.findCollectionByNameOrId('group_messages')

      if (!messagesCol.fields.getByName('is_pinned')) {
        messagesCol.fields.add(
          new BoolField({
            name: 'is_pinned',
            required: false,
          }),
        )
      }

      if (!messagesCol.fields.getByName('pinned_by')) {
        messagesCol.fields.add(
          new RelationField({
            name: 'pinned_by',
            collectionId: usersCol.id,
            cascadeDelete: false,
            maxSelect: 1,
            required: false,
          }),
        )
      }

      if (!messagesCol.fields.getByName('pinned_at')) {
        messagesCol.fields.add(
          new DateField({
            name: 'pinned_at',
            required: false,
          }),
        )
      }

      // Adicionar índice em is_pinned para buscas rápidas
      messagesCol.addIndex('idx_group_messages_pinned', false, 'group, is_pinned', '')

      // Ajustar updateRule de group_messages para permitir que o dono do grupo ou admin possa atualizar
      // (ex: fixar/desafixar mensagem mesmo que não seja o autor original)
      // owner do grupo ou admin ou o próprio autor
      messagesCol.updateRule =
        "@request.auth.id != '' && (author = @request.auth.id || group.owner = @request.auth.id || @request.auth.role = 'admin')"

      app.save(messagesCol)
    } catch (msgErr) {
      console.log('Aviso ao atualizar group_messages com campos de fixação:', msgErr)
    }
  },
  (app) => {
    try {
      const onboardingCol = app.findCollectionByNameOrId('user_onboarding')
      app.delete(onboardingCol)
    } catch (_) {}

    try {
      const messagesCol = app.findCollectionByNameOrId('group_messages')
      const pField = messagesCol.fields.getByName('is_pinned')
      if (pField) messagesCol.fields.remove(pField)
      const pbField = messagesCol.fields.getByName('pinned_by')
      if (pbField) messagesCol.fields.remove(pbField)
      const paField = messagesCol.fields.getByName('pinned_at')
      if (paField) messagesCol.fields.remove(paField)
      messagesCol.removeIndex('idx_group_messages_pinned')
      messagesCol.updateRule =
        "@request.auth.id != '' && (author = @request.auth.id || @request.auth.role = 'admin')"
      app.save(messagesCol)
    } catch (_) {}
  },
)
