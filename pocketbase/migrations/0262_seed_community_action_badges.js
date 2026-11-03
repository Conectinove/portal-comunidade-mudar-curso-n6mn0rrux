migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('badges')

    const newBadges = [
      {
        key: 'primeiro_post',
        label: 'Primeira Voz',
        nome: 'Primeira Voz',
        description: 'Publicou seu 1º post no Feed da Comunidade MudarCurso.',
        icon: 'MessageSquarePlus',
        color: '#8b5cf6',
        criterion_type: 'posts_count',
        target_value: 1,
        active: true,
      },
      {
        key: 'dez_comentarios',
        label: 'Voz Ativa',
        nome: 'Voz Ativa',
        description: 'Fez 10 comentários construtivos nas discussões do Feed.',
        icon: 'MessagesSquare',
        color: '#0ea5e9',
        criterion_type: 'comments_count',
        target_value: 10,
        active: true,
      },
      {
        key: 'presenca_webinar',
        label: 'Presença VIP',
        nome: 'Presença VIP',
        description: 'Marcou presença em aulas magnas e webinars ao vivo da Donna.',
        icon: 'CalendarCheck',
        color: '#10b981',
        criterion_type: 'lessons_completed',
        target_value: 3,
        active: true,
      },
      {
        key: 'super_streak',
        label: 'Fogo Olímpico',
        nome: 'Fogo Olímpico',
        description: 'Manteve uma ofensiva de 14 dias seguidos de estudos.',
        icon: 'Flame',
        color: '#f97316',
        criterion_type: 'streak_days',
        target_value: 14,
        active: true,
      },
    ]

    for (const b of newBadges) {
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
          app.save(existing)
          continue
        }
      } catch {
        // not found, will create
      }

      const record = new Record(collection)
      record.set('key', b.key)
      record.set('label', b.label)
      record.set('nome', b.nome)
      record.set('description', b.description)
      record.set('icon', b.icon)
      record.set('color', b.color)
      record.set('criterion_type', b.criterion_type)
      record.set('target_value', b.target_value)
      record.set('active', true)
      app.save(record)
    }
  },
  (app) => {
    const keys = ['primeiro_post', 'dez_comentarios', 'presenca_webinar', 'super_streak']
    for (const k of keys) {
      try {
        const record = app.findFirstRecordByFilter('badges', `key = '${k}'`)
        if (record) {
          app.delete(record)
        }
      } catch {
        // ignore
      }
    }
  },
)
