/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    let badgesColId = null
    try {
      const bCol = app.findCollectionByNameOrId('badges')
      if (bCol) badgesColId = bCol.id
    } catch (_) {}

    // 1. Coleção community_challenges
    let challengesCol
    try {
      challengesCol = app.findCollectionByNameOrId('community_challenges')
    } catch (_) {}

    if (!challengesCol) {
      challengesCol = new Collection({
        name: 'community_challenges',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        updateRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        deleteRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        fields: [
          { name: 'title', type: 'text', required: true },
          { name: 'description', type: 'text', required: false },
          {
            name: 'type',
            type: 'select',
            required: true,
            values: ['streak', 'posts', 'comments', 'lessons_watched', 'quiz_score'],
            maxSelect: 1,
          },
          { name: 'goal_value', type: 'number', required: true, min: 1 },
          { name: 'xp_reward', type: 'number', required: false, min: 0 },
          badgesColId
            ? {
                name: 'badge_id',
                type: 'relation',
                required: false,
                collectionId: badgesColId,
                maxSelect: 1,
              }
            : { name: 'badge_id', type: 'text', required: false },
          { name: 'starts_at', type: 'date', required: false },
          { name: 'ends_at', type: 'date', required: false },
          { name: 'is_active', type: 'bool', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_comm_chal_active ON community_challenges (is_active)',
          'CREATE INDEX idx_comm_chal_type ON community_challenges (type)',
        ],
      })
      app.save(challengesCol)
    }

    // 2. Coleção community_challenge_completions
    let completionsCol
    try {
      completionsCol = app.findCollectionByNameOrId('community_challenge_completions')
    } catch (_) {}

    if (!completionsCol) {
      completionsCol = new Collection({
        name: 'community_challenge_completions',
        type: 'base',
        listRule:
          '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master" || @request.auth.role = "professor" || @request.auth.role = "vendedor")',
        viewRule:
          '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master" || @request.auth.role = "professor" || @request.auth.role = "vendedor")',
        createRule: '@request.auth.id != ""',
        updateRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        deleteRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        fields: [
          {
            name: 'challenge',
            type: 'relation',
            required: true,
            collectionId: challengesCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'completed_at', type: 'date', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_comm_chal_comp_uniq ON community_challenge_completions (challenge, user)',
          'CREATE INDEX idx_comm_chal_comp_user ON community_challenge_completions (user)',
          'CREATE INDEX idx_comm_chal_comp_challenge ON community_challenge_completions (challenge)',
        ],
      })
      app.save(completionsCol)
    }

    // 3. Seed idempotente com 4 desafios definidos na especificação
    const now = new Date()
    const startsAt = now.toISOString()
    const endsAt = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000).toISOString() // 60 dias

    const seedChallenges = [
      {
        title: 'Desafio da Semana: publique 5 posts',
        description:
          'Compartilhe aprendizados, dúvidas ou resumos no Feed e inspire outros alunos.',
        type: 'posts',
        goal_value: 5,
        xp_reward: 100,
        starts_at: startsAt,
        ends_at: endsAt,
        is_active: true,
      },
      {
        title: 'Ofensiva de 7 dias',
        description: 'Mantenha seus estudos ativos por 7 dias consecutivos na plataforma.',
        type: 'streak',
        goal_value: 7,
        xp_reward: 150,
        starts_at: startsAt,
        ends_at: endsAt,
        is_active: true,
      },
      {
        title: 'Conclua 3 aulas esta semana',
        description: 'Assista e marque como concluídas pelo menos 3 aulas da sua grade curricular.',
        type: 'lessons_watched',
        goal_value: 3,
        xp_reward: 120,
        starts_at: startsAt,
        ends_at: endsAt,
        is_active: true,
      },
      {
        title: 'Comente em 10 posts',
        description:
          'Participe das conversas da comunidade comentando e tirando dúvidas de colegas.',
        type: 'comments',
        goal_value: 10,
        xp_reward: 80,
        starts_at: startsAt,
        ends_at: endsAt,
        is_active: true,
      },
    ]

    for (const item of seedChallenges) {
      try {
        const existing = app.findFirstRecordByFilter(
          'community_challenges',
          `title = '${item.title.replace(/'/g, "\\'")}'`,
        )
        if (!existing) {
          const rec = new Record(challengesCol)
          rec.set('title', item.title)
          rec.set('description', item.description)
          rec.set('type', item.type)
          rec.set('goal_value', item.goal_value)
          rec.set('xp_reward', item.xp_reward)
          rec.set('starts_at', item.starts_at)
          rec.set('ends_at', item.ends_at)
          rec.set('is_active', item.is_active)
          app.save(rec)
        }
      } catch (_) {
        const rec = new Record(challengesCol)
        rec.set('title', item.title)
        rec.set('description', item.description)
        rec.set('type', item.type)
        rec.set('goal_value', item.goal_value)
        rec.set('xp_reward', item.xp_reward)
        rec.set('starts_at', item.starts_at)
        rec.set('ends_at', item.ends_at)
        rec.set('is_active', item.is_active)
        app.save(rec)
      }
    }
  },
  (app) => {
    try {
      const compCol = app.findCollectionByNameOrId('community_challenge_completions')
      if (compCol) app.delete(compCol)
    } catch (_) {}
    try {
      const chalCol = app.findCollectionByNameOrId('community_challenges')
      if (chalCol) app.delete(chalCol)
    } catch (_) {}
  },
)
