/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('track_challenges')
    } catch {
      // Coleção não existe
    }

    if (!collection) return

    // Atualizar valores permitidos do select `type`
    try {
      const typeField = collection.fields.getByName('type')
      if (typeField) {
        typeField.values = [
          'lessons_count',
          'track_percent',
          'quiz_score',
          'typing_speed',
          'course_completion',
          'feed_posts',
          'streak_days',
          'study_hours',
          'general',
        ]
        app.save(collection)
      }
    } catch (err) {
      console.log('Aviso ao atualizar campo type:', err)
    }

    // Novos desafios reais e engajadores
    const newChallenges = [
      {
        title: 'Ofensiva Imparável: 3 Dias Consecutivos',
        description: 'Mantenha sua rotina diária e estude por 3 dias seguidos na plataforma.',
        type: 'streak_days',
        target_value: 3,
        unit_label: 'dias de ofensiva',
        xp_reward: 140,
        badge_label: 'Foco Diário',
        deadline_days: 7,
        active: true,
      },
      {
        title: 'Voz na Comunidade: 2 Posts no Feed',
        description:
          'Compartilhe seus aprendizados, notas de estudo ou dúvidas publicando no feed.',
        type: 'feed_posts',
        target_value: 2,
        unit_label: 'posts compartilhados',
        xp_reward: 120,
        badge_label: 'Membro Ativo',
        deadline_days: 10,
        active: true,
      },
      {
        title: 'Primeira Conquista: Concluir 1 Curso da Trilha',
        description: 'Complete 100% de pelo menos um curso inteiro pertencente à sua trilha.',
        type: 'course_completion',
        target_value: 1,
        unit_label: 'curso concluído',
        xp_reward: 350,
        badge_label: 'Especialista em Formação',
        deadline_days: 30,
        active: true,
      },
      {
        title: 'Maratona do Conhecimento: 5 Horas de Estudo',
        description:
          'Acumule pelo menos 5 horas de estudo dedicadas às aulas e materiais da trilha.',
        type: 'study_hours',
        target_value: 5,
        unit_label: 'horas registradas',
        xp_reward: 220,
        badge_label: 'Dedicação Plena',
        deadline_days: 15,
        active: true,
      },
    ]

    for (const item of newChallenges) {
      try {
        const existing = app.findFirstRecordByFilter('track_challenges', `title = '${item.title}'`)
        if (!existing) {
          const record = new Record(collection, item)
          app.save(record)
        }
      } catch {
        try {
          const record = new Record(collection, item)
          app.save(record)
        } catch (err) {
          console.log('Aviso ao semear novo desafio 0278:', err)
        }
      }
    }
  },
  (app) => {
    try {
      const titles = [
        'Ofensiva Imparável: 3 Dias Consecutivos',
        'Voz na Comunidade: 2 Posts no Feed',
        'Primeira Conquista: Concluir 1 Curso da Trilha',
        'Maratona do Conhecimento: 5 Horas de Estudo',
      ]
      for (const t of titles) {
        try {
          const r = app.findFirstRecordByFilter('track_challenges', `title = '${t}'`)
          if (r) app.delete(r)
        } catch {}
      }
    } catch {}
  },
)
