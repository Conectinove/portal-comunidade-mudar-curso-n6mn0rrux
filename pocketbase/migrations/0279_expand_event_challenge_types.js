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

    // Atualizar valores permitidos do select `type` para incluir novos tipos de evento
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
          'event_attendance',
          'event_live_participate',
          'event_rsvp',
        ]
        app.save(collection)
      }
    } catch (err) {
      console.log('Aviso ao atualizar campo type com desafios de evento:', err)
    }

    // Novos desafios reais e engajadores ligados a eventos da comunidade
    const eventChallenges = [
      {
        title: 'Presença Confirmada: Participe de 1 Evento ou Live',
        description: 'Participe de um evento ao vivo, aula magna ou encontro da comunidade.',
        type: 'event_attendance',
        target_value: 1,
        unit_label: 'evento participado',
        xp_reward: 180,
        badge_label: 'Membro Conectado',
        deadline_days: 14,
        active: true,
      },
      {
        title: 'Imersão ao Vivo: 2 Aulas Interativas ou Workshops',
        description: 'Assista e participe ativamente de 2 workshops ou sessões ao vivo.',
        type: 'event_live_participate',
        target_value: 2,
        unit_label: 'lives completadas',
        xp_reward: 260,
        badge_label: 'Engajado ao Vivo',
        deadline_days: 21,
        active: true,
      },
      {
        title: 'Agenda Ativa: Confirme Presença em 3 Eventos',
        description: 'Inscreva-se ou confirme presença na programação dos próximos eventos.',
        type: 'event_rsvp',
        target_value: 3,
        unit_label: 'inscrições em eventos',
        xp_reward: 150,
        badge_label: 'Explorador da Agenda',
        deadline_days: 30,
        active: true,
      },
    ]

    for (const item of eventChallenges) {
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
          console.log('Aviso ao semear desafio de evento 0279:', err)
        }
      }
    }
  },
  (app) => {
    // Reversão limpa
  },
)
