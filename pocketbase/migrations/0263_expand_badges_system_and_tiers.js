migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('badges')

    // 1. Garantir que os campos tier (select ou text) e xp_reward (number) existam na coleção badges
    let hasTier = false
    let hasXpReward = false

    try {
      collection.fields.getByName('tier')
      hasTier = true
    } catch {
      hasTier = false
    }

    try {
      collection.fields.getByName('xp_reward')
      hasXpReward = true
    } catch {
      hasXpReward = false
    }

    if (!hasTier) {
      collection.fields.add(
        new SelectField({
          name: 'tier',
          values: ['bronze', 'prata', 'ouro', 'diamante'],
          maxSelect: 1,
          required: false,
        }),
      )
    }

    if (!hasXpReward) {
      collection.fields.add(
        new NumberField({
          name: 'xp_reward',
          min: 0,
          required: false,
        }),
      )
    }

    app.save(collection)

    // 2. Atualizar badges existentes com seus tiers e pontos de XP
    const existingUpdates = [
      { key: 'primeiro_passo', tier: 'bronze', xp: 20 },
      { key: 'dedicado', tier: 'prata', xp: 50 },
      { key: 'explorador_madrugada', tier: 'ouro', xp: 100 },
      { key: 'digitador_veloz', tier: 'bronze', xp: 30 },
      { key: 'mestre_teclado', tier: 'prata', xp: 60 },
      { key: 'cerebro_ouro', tier: 'prata', xp: 50 },
      { key: 'mestre_simulados', tier: 'ouro', xp: 120 },
      { key: 'chama_acesa', tier: 'bronze', xp: 40 },
      { key: 'centurion', tier: 'prata', xp: 100 },
      { key: 'lenda_xp', tier: 'ouro', xp: 250 },
      { key: 'primeiro_post', tier: 'bronze', xp: 25 },
      { key: 'dez_comentarios', tier: 'prata', xp: 50 },
      { key: 'presenca_webinar', tier: 'bronze', xp: 30 },
      { key: 'super_streak', tier: 'ouro', xp: 100 },
    ]

    for (const item of existingUpdates) {
      try {
        const rec = app.findFirstRecordByFilter('badges', `key = '${item.key}'`)
        if (rec) {
          rec.set('tier', item.tier)
          rec.set('xp_reward', item.xp)
          app.save(rec)
        }
      } catch {
        // não encontrado, segue
      }
    }

    // 3. Adicionar novas medalhas para expandir o sistema completo (posts 10, comentários 100, ofensiva 30, primeiro certificado, curso concluído, trilha)
    const newExpandedBadges = [
      {
        key: 'comunicador_estrela',
        label: 'Comunicador Estrela',
        nome: 'Comunicador Estrela',
        description: 'Publicou 10 posts compartilhando aprendizados, dúvidas ou resumos no Feed.',
        icon: 'MessageSquare',
        color: '#8b5cf6',
        criterion_type: 'posts_count',
        target_value: 10,
        tier: 'prata',
        xp_reward: 100,
        active: true,
      },
      {
        key: 'comunidade_centenario',
        label: 'Voz da Comunidade',
        nome: 'Voz da Comunidade',
        description:
          'Alcançou a marca incrível de 100 comentários enriquecendo os debates da Comunidade.',
        icon: 'MessagesSquare',
        color: '#0284c7',
        criterion_type: 'comments_count',
        target_value: 100,
        tier: 'ouro',
        xp_reward: 300,
        active: true,
      },
      {
        key: 'ofensiva_mensal',
        label: 'Guerreiro da Constância',
        nome: 'Guerreiro da Constância',
        description: 'Manteve 30 dias ininterruptos de ofensiva estudando no portal MudarCurso.',
        icon: 'Flame',
        color: '#ea580c',
        criterion_type: 'streak_days',
        target_value: 30,
        tier: 'ouro',
        xp_reward: 250,
        active: true,
      },
      {
        key: 'primeiro_certificado',
        label: 'Mestre Certificado',
        nome: 'Mestre Certificado',
        description: 'Conquistou seu primeiro certificado oficial reconhecido pelo MudarCurso.',
        icon: 'Award',
        color: '#16a34a',
        criterion_type: 'certificates_count',
        target_value: 1,
        tier: 'prata',
        xp_reward: 150,
        active: true,
      },
      {
        key: 'primeiro_curso_completo',
        label: 'Pioneiro da Graduação',
        nome: 'Pioneiro da Graduação',
        description: 'Completou com êxito todas as aulas e atividades de um curso do catálogo.',
        icon: 'GraduationCap',
        color: '#9333ea',
        criterion_type: 'courses_completed',
        target_value: 1,
        tier: 'ouro',
        xp_reward: 200,
        active: true,
      },
      {
        key: 'trilha_conquistada',
        label: 'Explorador de Trilhas',
        nome: 'Explorador de Trilhas',
        description: 'Concluiu ou adquiriu uma trilha de aprendizagem personalizada no portal.',
        icon: 'Compass',
        color: '#f59e0b',
        criterion_type: 'tracks_completed',
        target_value: 1,
        tier: 'prata',
        xp_reward: 120,
        active: true,
      },
    ]

    for (const b of newExpandedBadges) {
      try {
        const existing = app.findFirstRecordByFilter('badges', `key = '${b.key}'`)
        if (existing) {
          existing.set('active', true)
          existing.set('criterion_type', b.criterion_type)
          existing.set('target_value', b.target_value)
          existing.set('nome', b.nome)
          existing.set('label', b.label)
          existing.set('description', b.description)
          existing.set('icon', b.icon)
          existing.set('color', b.color)
          existing.set('tier', b.tier)
          existing.set('xp_reward', b.xp_reward)
          app.save(existing)
          continue
        }
      } catch {
        // Record não existe ainda
      }

      const rec = new Record(collection)
      rec.set('key', b.key)
      rec.set('label', b.label)
      rec.set('nome', b.nome)
      rec.set('description', b.description)
      rec.set('icon', b.icon)
      rec.set('color', b.color)
      rec.set('criterion_type', b.criterion_type)
      rec.set('target_value', b.target_value)
      rec.set('tier', b.tier)
      rec.set('xp_reward', b.xp_reward)
      rec.set('active', true)
      app.save(rec)
    }
  },
  (app) => {
    const keys = [
      'comunicador_estrela',
      'comunidade_centenario',
      'ofensiva_mensal',
      'primeiro_certificado',
      'primeiro_curso_completo',
      'trilha_conquistada',
    ]
    for (const k of keys) {
      try {
        const rec = app.findFirstRecordByFilter('badges', `key = '${k}'`)
        if (rec) {
          app.delete(rec)
        }
      } catch {
        // ignore
      }
    }
  },
)
