/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // Criação da coleção track_challenges caso não exista
    let collection = null
    try {
      collection = app.findCollectionByNameOrId('track_challenges')
    } catch {
      // Coleção não existe, cria agora
    }

    if (!collection) {
      collection = new Collection({
        name: 'track_challenges',
        type: 'base',
        system: false,
        listRule: '',
        viewRule: '',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != ""',
        deleteRule:
          '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
        fields: [
          {
            name: 'track',
            type: 'relation',
            required: false,
            collectionId: 'pbc_2362674245', // learning_tracks
            cascadeDelete: false,
          },
          {
            name: 'title',
            type: 'text',
            required: true,
          },
          {
            name: 'description',
            type: 'text',
            required: false,
          },
          {
            name: 'type',
            type: 'select',
            required: true,
            values: ['lessons_count', 'track_percent', 'quiz_score', 'typing_speed', 'general'],
          },
          {
            name: 'target_value',
            type: 'number',
            required: true,
          },
          {
            name: 'xp_reward',
            type: 'number',
            required: false,
          },
          {
            name: 'badge_label',
            type: 'text',
            required: false,
          },
          {
            name: 'unit_label',
            type: 'text',
            required: false,
          },
          {
            name: 'active',
            type: 'bool',
            required: false,
          },
          {
            name: 'deadline_days',
            type: 'number',
            required: false,
          },
        ],
        indexes: [
          'CREATE INDEX idx_track_challenges_track ON track_challenges (track)',
          'CREATE INDEX idx_track_challenges_active ON track_challenges (active)',
        ],
      })
      app.save(collection)
    }

    // Desafios padrão para enriquecer as trilhas
    const seedChallenges = [
      {
        title: 'Arrancada Inicial: 3 Aulas em 7 Dias',
        description:
          'Conclua pelo menos 3 aulas da sua trilha para engatar o ritmo de aprendizado.',
        type: 'lessons_count',
        target_value: 3,
        xp_reward: 120,
        badge_label: 'Arrancada de Ouro',
        unit_label: 'aulas',
        active: true,
        deadline_days: 7,
      },
      {
        title: 'Meio Caminho Andado: 50% da Trilha',
        description: 'Alcance 50% de progresso acumulado na trilha de aprendizado ativa.',
        type: 'track_percent',
        target_value: 50,
        xp_reward: 200,
        badge_label: 'Foco Intermediário',
        unit_label: '% da trilha',
        active: true,
        deadline_days: 14,
      },
      {
        title: 'Mestre da Avaliação: 70% em Simulado',
        description: 'Obtenha 70% ou mais de aproveitamento em um simulado vinculado à trilha.',
        type: 'quiz_score',
        target_value: 70,
        xp_reward: 150,
        badge_label: 'Gabarito da Trilha',
        unit_label: '% de acerto',
        active: true,
        deadline_days: 10,
      },
      {
        title: 'Velocidade Prática: 40 WPM no Teclado',
        description: 'Atinja 40 WPM ou mais em qualquer exercício de digitação do Typing Lab.',
        type: 'typing_speed',
        target_value: 40,
        xp_reward: 100,
        badge_label: 'Agilidade Digital',
        unit_label: 'WPM',
        active: true,
        deadline_days: 7,
      },
    ]

    for (const item of seedChallenges) {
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
          console.log('Aviso ao semear desafio de trilha:', err)
        }
      }
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('track_challenges')
      if (col) app.delete(col)
    } catch {}
  },
)
