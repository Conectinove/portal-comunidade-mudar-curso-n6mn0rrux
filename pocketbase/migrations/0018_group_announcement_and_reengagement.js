migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const groupsCol = app.findCollectionByNameOrId('groups')
    const userSettingsCol = app.findCollectionByNameOrId('user_settings')

    // 1. Adicionar campos de anúncio permanente na coleção 'groups'
    // pinned_announcement (texto do anúncio), pinned_announcement_author (relation users), pinned_announcement_at (date)
    if (!groupsCol.fields.getByName('pinned_announcement')) {
      groupsCol.fields.add(
        new TextField({
          name: 'pinned_announcement',
          required: false,
        }),
      )
    }

    if (!groupsCol.fields.getByName('pinned_announcement_author')) {
      groupsCol.fields.add(
        new RelationField({
          name: 'pinned_announcement_author',
          collectionId: usersCol.id,
          cascadeDelete: false,
          maxSelect: 1,
          required: false,
        }),
      )
    }

    if (!groupsCol.fields.getByName('pinned_announcement_at')) {
      groupsCol.fields.add(
        new DateField({
          name: 'pinned_announcement_at',
          required: false,
        }),
      )
    }

    app.save(groupsCol)

    // 2. Adicionar rastreamento de reengajamento na coleção 'user_settings'
    // last_reengagement_email_at (date) para evitar reenvios antes de 14 dias
    if (!userSettingsCol.fields.getByName('last_reengagement_email_at')) {
      userSettingsCol.fields.add(
        new DateField({
          name: 'last_reengagement_email_at',
          required: false,
        }),
      )
      app.save(userSettingsCol)
    }

    // 3. Semear um anúncio de demonstração no primeiro grupo para demonstrar a novidade visual
    try {
      const demoGroup = app.findFirstRecordByData(
        'groups',
        'name',
        'Troca de Curso — Dúvidas Gerais',
      )
      const ronaldo = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
      if (demoGroup && !demoGroup.getString('pinned_announcement')) {
        demoGroup.set(
          'pinned_announcement',
          '📢 Sejam todos bem-vindos ao grupo! Todo sábado às 10h temos sessão de dúvidas ao vivo e troca de materiais. Não deixem de conferir a Sala de Aula e manter a ofensiva ativa!',
        )
        if (ronaldo) {
          demoGroup.set('pinned_announcement_author', ronaldo.id)
        }
        demoGroup.set('pinned_announcement_at', new Date().toISOString())
        app.save(demoGroup)
      }
    } catch (_) {}
  },
  (app) => {
    try {
      const groupsCol = app.findCollectionByNameOrId('groups')
      if (groupsCol.fields.getByName('pinned_announcement')) {
        groupsCol.fields.removeByName('pinned_announcement')
      }
      if (groupsCol.fields.getByName('pinned_announcement_author')) {
        groupsCol.fields.removeByName('pinned_announcement_author')
      }
      if (groupsCol.fields.getByName('pinned_announcement_at')) {
        groupsCol.fields.removeByName('pinned_announcement_at')
      }
      app.save(groupsCol)
    } catch (_) {}

    try {
      const userSettingsCol = app.findCollectionByNameOrId('user_settings')
      if (userSettingsCol.fields.getByName('last_reengagement_email_at')) {
        userSettingsCol.fields.removeByName('last_reengagement_email_at')
        app.save(userSettingsCol)
      }
    } catch (_) {}
  },
)
