// pocketbase/migrations/0213_seed_more_typing_challenges.js
migrate(
  (app) => {
    try {
      const challengesCol = app.findCollectionByNameOrId('challenges')
      if (!challengesCol) return

      const now = new Date()
      const startStr = now.toISOString().slice(0, 10)
      const endMonth = new Date(now.getFullYear(), now.getMonth() + 6, 0)
      const endStr = endMonth.toISOString().slice(0, 10)

      const newTypingChallenges = [
        {
          title: 'Maratona de Precisão (10 Treinos ≥95%)',
          description:
            'Alcance 10 sessões no Typing Lab com pelo menos 95% de precisão para consolidar uma digitação limpa e técnica.',
          type: 'digitacao',
          target_value: 10,
          xp_reward: 200,
          unit_label: 'sessões ≥95%',
          badge_label: 'Precisão Cirúrgica',
          active: true,
        },
        {
          title: 'Foguete 80+ WPM',
          description:
            'Ultrapasse a barreira de 80 WPM em uma sessão de digitação com no mínimo 90% de precisão.',
          type: 'digitacao',
          target_value: 80,
          xp_reward: 250,
          unit_label: 'WPM',
          badge_label: 'Foguete',
          active: true,
        },
        {
          title: 'Maratonista 25 Treinos',
          description:
            'Acumule 25 treinos concluídos no Typing Lab fortalecendo a memória muscular dos dedos.',
          type: 'digitacao',
          target_value: 25,
          xp_reward: 220,
          unit_label: 'treinos',
          badge_label: 'Super Maratonista',
          active: true,
        },
        {
          title: 'Zero Erros (100% Precisão)',
          description:
            'Complete uma sessão com 100% de precisão (zero erros de tecla) e no mínimo 50 caracteres digitados.',
          type: 'digitacao',
          target_value: 100,
          xp_reward: 180,
          unit_label: '% precisão',
          badge_label: 'Impecável',
          active: true,
        },
        {
          title: 'Maratona de Foco (60 Minutos em um Dia)',
          description: 'Acumule pelo menos 60 minutos de digitação ativa praticando no mesmo dia.',
          type: 'digitacao',
          target_value: 60,
          xp_reward: 240,
          unit_label: 'minutos no dia',
          badge_label: 'Mestre do Foco',
          active: true,
        },
        {
          title: 'Consistência de Aço (5 Dias Seguidos)',
          description:
            'Pratique digitação por pelo menos 5 dias consecutivos mantendo sua rotina de treinamento ativa.',
          type: 'digitacao',
          target_value: 5,
          xp_reward: 210,
          unit_label: 'dias seguidos',
          badge_label: 'Consistência de Aço',
          active: true,
        },
        {
          title: 'Sprint 30 Dias (Dedicação Total)',
          description:
            'Pratique e conclua treinos de digitação em pelo menos 15 dias distintos dentro da jornada de 30 dias.',
          type: 'digitacao',
          target_value: 15,
          xp_reward: 350,
          unit_label: 'dias praticados',
          badge_label: 'Sprint de Elite',
          active: true,
        },
      ]

      for (const item of newTypingChallenges) {
        try {
          const existing = app.findFirstRecordByFilter('challenges', `title = "${item.title}"`)
          if (!existing) {
            const rec = new Record(challengesCol)
            rec.set('title', item.title)
            rec.set('description', item.description)
            rec.set('type', item.type)
            rec.set('target_value', item.target_value)
            rec.set('xp_reward', item.xp_reward)
            rec.set('unit_label', item.unit_label)
            rec.set('badge_label', item.badge_label)
            rec.set('active', item.active)
            rec.set('start_date', startStr)
            rec.set('end_date', endStr)
            app.save(rec)
          }
        } catch (_) {
          const rec = new Record(challengesCol)
          rec.set('title', item.title)
          rec.set('description', item.description)
          rec.set('type', item.type)
          rec.set('target_value', item.target_value)
          rec.set('xp_reward', item.xp_reward)
          rec.set('unit_label', item.unit_label)
          rec.set('badge_label', item.badge_label)
          rec.set('active', item.active)
          rec.set('start_date', startStr)
          rec.set('end_date', endStr)
          app.save(rec)
        }
      }
    } catch (err) {
      console.log('[0213] Erro ao semear novos desafios de digitação:', err)
    }
  },
  (app) => {
    // Reversão limpa opcional
  },
)
