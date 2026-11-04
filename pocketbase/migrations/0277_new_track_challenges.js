/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('track_challenges')
    } catch {
      // Coleção ainda não encontrada
    }

    if (!collection) return

    // Novos desafios reais focados em constância, presença e ritmo intensivo
    const newChallenges = [
      {
        title: 'Presença Ativa: 5 Aulas Consecutivas',
        description:
          'Mantenha a frequência ininterrupta assistindo ou participando de 5 aulas na sua trilha.',
        type: 'lessons_count',
        target_value: 5,
        xp_reward: 180,
        badge_label: 'Ritmo Imparável',
        unit_label: 'aulas',
        active: true,
        deadline_days: 14,
      },
      {
        title: 'Maratona do Conhecimento: 10 Aulas Concluídas',
        description: 'Complete 10 aulas em módulos de formação prática com foco total.',
        type: 'lessons_count',
        target_value: 10,
        xp_reward: 350,
        badge_label: 'Maratonista Pro',
        unit_label: 'aulas',
        active: true,
        deadline_days: 30,
      },
      {
        title: 'Domínio Pleno: 80% da Trilha',
        description: 'Avance até a reta final alcançando 80% do percurso completo da sua trilha.',
        type: 'track_percent',
        target_value: 80,
        xp_reward: 300,
        badge_label: 'Especialista em Formação',
        unit_label: '% da trilha',
        active: true,
        deadline_days: 21,
      },
      {
        title: 'Excelência em Avaliação: 90% em Simulado',
        description:
          'Alcance a faixa de excelência com 90% ou mais de acerto no banco de questões.',
        type: 'quiz_score',
        target_value: 90,
        xp_reward: 250,
        badge_label: 'Gabarito Master',
        unit_label: '% de acerto',
        active: true,
        deadline_days: 15,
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
          console.log('Aviso ao semear novo desafio 0277:', err)
        }
      }
    }
  },
  (app) => {
    try {
      const titles = [
        'Presença Ativa: 5 Aulas Consecutivas',
        'Maratona do Conhecimento: 10 Aulas Concluídas',
        'Domínio Pleno: 80% da Trilha',
        'Excelência em Avaliação: 90% em Simulado',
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
