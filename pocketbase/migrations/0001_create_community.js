migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')

    if (!users.fields.getByName('xp_month'))
      users.fields.add(new NumberField({ name: 'xp_month', onlyInt: true, min: 0 }))
    if (!users.fields.getByName('xp_total'))
      users.fields.add(new NumberField({ name: 'xp_total', onlyInt: true, min: 0 }))
    if (!users.fields.getByName('level'))
      users.fields.add(new NumberField({ name: 'level', onlyInt: true, min: 0 }))
    if (!users.fields.getByName('streak'))
      users.fields.add(new NumberField({ name: 'streak', onlyInt: true, min: 0 }))
    if (!users.fields.getByName('bio')) users.fields.add(new TextField({ name: 'bio', max: 1000 }))
    users.listRule = "@request.auth.id != ''"
    users.viewRule = "@request.auth.id != ''"
    users.createRule = ''
    users.updateRule = "@request.auth.id != '' && id = @request.auth.id"
    users.deleteRule = "@request.auth.id != '' && id = @request.auth.id"
    users.addIndex('idx_users_xp_month', false, 'xp_month', '')
    users.addIndex('idx_users_xp_total', false, 'xp_total', '')
    app.save(users)

    const userCollectionId = users.id

    const posts = new Collection({
      name: 'posts',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != '' && author = @request.auth.id",
      updateRule: "@request.auth.id != '' && author = @request.auth.id",
      deleteRule: "@request.auth.id != '' && author = @request.auth.id",
      fields: [
        {
          name: 'author',
          type: 'relation',
          required: true,
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'content', type: 'text', required: true, max: 2000 },
        {
          name: 'image',
          type: 'file',
          maxSelect: 1,
          maxSize: 2097152,
          mimeTypes: ['image/jpeg', 'image/png'],
        },
        { name: 'likes_count', type: 'number', onlyInt: true, min: 0 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_posts_author ON posts (author)',
        'CREATE INDEX idx_posts_created ON posts (created DESC)',
      ],
    })
    app.save(posts)

    const postLikes = new Collection({
      name: 'post_likes',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != '' && user = @request.auth.id",
      updateRule: "@request.auth.id != '' && user = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user = @request.auth.id",
      fields: [
        {
          name: 'post',
          type: 'relation',
          required: true,
          collectionId: posts.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_post_likes_unique ON post_likes (post, user)'],
    })
    app.save(postLikes)

    const comments = new Collection({
      name: 'comments',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != '' && author = @request.auth.id",
      updateRule: "@request.auth.id != '' && author = @request.auth.id",
      deleteRule: "@request.auth.id != '' && author = @request.auth.id",
      fields: [
        {
          name: 'post',
          type: 'relation',
          required: true,
          collectionId: posts.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'author',
          type: 'relation',
          required: true,
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'content', type: 'text', required: true, max: 1000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_comments_post_created ON comments (post, created)'],
    })
    app.save(comments)

    const events = new Collection({
      name: 'events',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { name: 'title', type: 'text', required: true, max: 220 },
        { name: 'description', type: 'text', max: 1200 },
        { name: 'date', type: 'date', required: true },
        {
          name: 'type',
          type: 'select',
          required: true,
          values: ['Live', 'Workshop', 'Comemoração'],
          maxSelect: 1,
        },
        {
          name: 'cover',
          type: 'file',
          maxSelect: 1,
          maxSize: 2097152,
          mimeTypes: ['image/jpeg', 'image/png'],
        },
        {
          name: 'attendees',
          type: 'relation',
          collectionId: userCollectionId,
          cascadeDelete: false,
          maxSelect: 999,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_events_date ON events (date)'],
    })
    app.save(events)

    const groups = new Collection({
      name: 'groups',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != '' && owner = @request.auth.id",
      updateRule: "@request.auth.id != '' && owner = @request.auth.id",
      deleteRule: "@request.auth.id != '' && owner = @request.auth.id",
      fields: [
        { name: 'name', type: 'text', required: true, max: 180 },
        { name: 'description', type: 'text', max: 1200 },
        {
          name: 'members',
          type: 'relation',
          collectionId: userCollectionId,
          cascadeDelete: false,
          maxSelect: 999,
        },
        {
          name: 'owner',
          type: 'relation',
          required: true,
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_groups_owner ON groups (owner)'],
    })
    app.save(groups)

    const missions = new Collection({
      name: 'missions',
      type: 'base',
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
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'title', type: 'text', required: true, max: 180 },
        { name: 'progress', type: 'number', onlyInt: true, min: 0 },
        { name: 'target', type: 'number', required: true, onlyInt: true, min: 1 },
        { name: 'xp_reward', type: 'number', required: true, onlyInt: true, min: 1 },
        { name: 'done', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_missions_user ON missions (user)'],
    })
    app.save(missions)

    const rewards = new Collection({
      name: 'rewards',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { name: 'name', type: 'text', required: true, max: 180 },
        { name: 'description', type: 'text', max: 1000 },
        { name: 'xp_cost', type: 'number', required: true, onlyInt: true, min: 1 },
        { name: 'icon', type: 'text', max: 16 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
    })
    app.save(rewards)

    const redemptions = new Collection({
      name: 'redemptions',
      type: 'base',
      listRule: "@request.auth.id != '' && user = @request.auth.id",
      viewRule: "@request.auth.id != '' && user = @request.auth.id",
      createRule: "@request.auth.id != '' && user = @request.auth.id",
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'reward',
          type: 'relation',
          required: true,
          collectionId: rewards.id,
          cascadeDelete: false,
          maxSelect: 1,
        },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_redemptions_user ON redemptions (user, created DESC)'],
    })
    app.save(redemptions)

    const achievements = new Collection({
      name: 'achievements',
      type: 'base',
      listRule: "@request.auth.id != '' && user = @request.auth.id",
      viewRule: "@request.auth.id != '' && user = @request.auth.id",
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'key', type: 'text', required: true, max: 100 },
        { name: 'label', type: 'text', required: true, max: 180 },
        { name: 'xp_reward', type: 'number', onlyInt: true, min: 0 },
        { name: 'unlocked_at', type: 'date' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_achievements_user ON achievements (user)',
        'CREATE UNIQUE INDEX idx_achievements_unique ON achievements (user, key)',
      ],
    })
    app.save(achievements)

    const badges = new Collection({
      name: 'badges',
      type: 'base',
      listRule: "@request.auth.id != '' && user = @request.auth.id",
      viewRule: "@request.auth.id != '' && user = @request.auth.id",
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'key', type: 'text', required: true, max: 100 },
        { name: 'label', type: 'text', required: true, max: 180 },
        { name: 'color', type: 'text', max: 40 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_badges_user ON badges (user)',
        'CREATE UNIQUE INDEX idx_badges_unique ON badges (user, key)',
      ],
    })
    app.save(badges)

    const moods = new Collection({
      name: 'moods',
      type: 'base',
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
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'mood',
          type: 'select',
          required: true,
          values: ['muito-triste', 'triste', 'neutro', 'feliz', 'muito-feliz'],
          maxSelect: 1,
        },
        { name: 'note', type: 'text', max: 800 },
        { name: 'date', type: 'date', required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_moods_user ON moods (user)',
        'CREATE INDEX idx_moods_date ON moods (date)',
        'CREATE UNIQUE INDEX idx_moods_unique ON moods (user, date)',
      ],
    })
    app.save(moods)

    const importantDates = new Collection({
      name: 'important_dates',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: null,
      updateRule: null,
      deleteRule: null,
      fields: [
        { name: 'title', type: 'text', required: true, max: 220 },
        { name: 'date', type: 'date', required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_important_dates_date ON important_dates (date)'],
    })
    app.save(importantDates)

    const notifications = new Collection({
      name: 'notifications',
      type: 'base',
      listRule: "@request.auth.id != '' && user = @request.auth.id",
      viewRule: "@request.auth.id != '' && user = @request.auth.id",
      createRule: null,
      updateRule: "@request.auth.id != '' && user = @request.auth.id",
      deleteRule: "@request.auth.id != '' && user = @request.auth.id",
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'title', type: 'text', required: true, max: 180 },
        { name: 'body', type: 'text', max: 1000 },
        { name: 'read', type: 'bool' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_notifications_user ON notifications (user)',
        'CREATE INDEX idx_notifications_read ON notifications (read)',
      ],
    })
    app.save(notifications)

    const chatMessages = new Collection({
      name: 'chat_messages',
      type: 'base',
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
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'role',
          type: 'select',
          required: true,
          values: ['user', 'assistant'],
          maxSelect: 1,
        },
        { name: 'content', type: 'text', required: true, max: 12000 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE INDEX idx_chat_messages_user_created ON chat_messages (user, created)'],
    })
    app.save(chatMessages)

    const userSettings = new Collection({
      name: 'user_settings',
      type: 'base',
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
          collectionId: userCollectionId,
          cascadeDelete: true,
          maxSelect: 1,
        },
        { name: 'notify_feed', type: 'bool' },
        { name: 'notify_events', type: 'bool' },
        { name: 'accent', type: 'select', values: ['violeta', 'rosa', 'oceano'], maxSelect: 1 },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: ['CREATE UNIQUE INDEX idx_user_settings_user ON user_settings (user)'],
    })
    app.save(userSettings)

    $ai.agents.define(app, {
      slug: 'assistente-comunidade',
      name: 'Assistente IA',
      description: 'Assistente brasileiro de estudos e da Comunidade MudarCurso.',
      systemPrompt:
        'Você é o Assistente IA da Comunidade MudarCurso. Responda sempre em português do Brasil, com tom amigável, acolhedor e objetivo. Ajude com planejamento de estudos, uso dos recursos da comunidade e orientação geral para troca de curso. Use emojis ocasionais, sem exagero. Quando usar conteúdo da comunidade, cite a fonte com as marcações fornecidas pelo contexto. Recuse educadamente pedidos fora desse escopo, perigosos ou prejudiciais. Nunca invente eventos, posts ou regras; consulte as ferramentas quando necessário. Mantenha respostas concisas, práticas e organizadas.',
      tier: 'fast',
      tools: [
        { collection: 'posts', perms: { list: true, read: true } },
        { collection: 'events', perms: { list: true, read: true } },
        { collection: 'groups', perms: { list: true, read: true } },
        { collection: 'important_dates', perms: { list: true, read: true } },
        { collection: 'users', perms: { list: true, read: true } },
        { collection: 'chat_messages', perms: { list: true, read: true, create: true } },
      ],
      memory: [
        {
          type: 'faq',
          payload: {
            qa: [
              {
                question: 'Como funciona o XP?',
                answer:
                  'Você ganha XP ao concluir missões e participar da comunidade. O XP mensal define o ranking do mês e o XP total libera níveis e recompensas.',
              },
              {
                question: 'Como resgatar recompensas?',
                answer:
                  'Abra Recompensas, escolha um prêmio disponível e toque em Resgatar. O custo é descontado do seu saldo de XP; se faltar saldo, o app mostra quanto falta.',
              },
              {
                question: 'O que são Crachás?',
                answer:
                  'Crachás são insígnias especiais conquistadas por participação, constância e marcos dentro da Comunidade MudarCurso.',
              },
            ],
          },
        },
        {
          type: 'text',
          payload: {
            text: 'Diretrizes da Comunidade MudarCurso: acolha diferentes trajetórias, converse com respeito, não divulgue dados pessoais, evite spam e compartilhe apenas materiais seguros e úteis. Denuncie comportamentos abusivos à moderação.',
          },
        },
        {
          type: 'text',
          payload: {
            text: 'Dicas de planejamento: escolha até três prioridades por dia, divida metas grandes em sessões de 25 a 50 minutos, programe pausas, revise a semana aos domingos e adapte o plano sem culpa quando a realidade mudar.',
          },
        },
      ],
    })
  },
  (app) => {
    $ai.agents.delete(app, 'assistente-comunidade')

    const names = [
      'user_settings',
      'chat_messages',
      'notifications',
      'important_dates',
      'moods',
      'badges',
      'achievements',
      'redemptions',
      'rewards',
      'missions',
      'groups',
      'events',
      'comments',
      'post_likes',
      'posts',
    ]
    for (const name of names) {
      try {
        app.delete(app.findCollectionByNameOrId(name))
      } catch (_) {}
    }

    const users = app.findCollectionByNameOrId('users')
    users.removeIndex('idx_users_xp_month')
    users.removeIndex('idx_users_xp_total')
    for (const field of ['xp_month', 'xp_total', 'level', 'streak', 'bio']) {
      if (users.fields.getByName(field)) users.fields.removeByName(field)
    }
    users.listRule = 'id = @request.auth.id'
    users.viewRule = 'id = @request.auth.id'
    app.save(users)
  },
)
