// pocketbase/migrations/0212_typing_lab_challenges_rewards_redemptions.js
migrate(
  (app) => {
    // 1. Atualizar select do campo status em redemptions para incluir 'cancelado' (pendente | concluido | cancelado)
    try {
      const redemptionsCol = app.findCollectionByNameOrId('redemptions')
      if (redemptionsCol) {
        const statusField = redemptionsCol.fields.getByName('status')
        if (statusField) {
          statusField.values = ['pendente', 'concluido', 'cancelado']
          app.save(redemptionsCol)
        }
      }
    } catch (err) {
      console.log('[0212] Aviso ao atualizar campo status em redemptions:', err)
    }

    // 2. Garantir os 3 desafios de digitação do Typing Lab
    try {
      const challengesCol = app.findCollectionByNameOrId('challenges')
      if (challengesCol) {
        const requiredChallenges = [
          {
            title: 'Velocista 45+ WPM',
            description:
              'Atinja no mínimo 45 WPM em uma sessão de digitação com 90% ou mais de precisão.',
            type: 'digitacao',
            target_value: 45,
            xp_reward: 120,
            unit_label: 'WPM',
            badge_label: 'Velocista',
            active: true,
          },
          {
            title: 'Maratona do Teclado: 10 Treinos',
            description: 'Conclua 10 treinos no Typing Lab acumulados.',
            type: 'digitacao',
            target_value: 10,
            xp_reward: 180,
            unit_label: 'treinos',
            badge_label: 'Maratonista',
            active: true,
          },
          {
            title: 'Mira Impecável: 98% Precisão',
            description:
              'Atinja pelo menos 98% de precisão em uma sessão de digitação no Typing Lab.',
            type: 'digitacao',
            target_value: 98,
            xp_reward: 150,
            unit_label: '% precisão',
            badge_label: 'Mira Impecável',
            active: true,
          },
        ]

        const now = new Date()
        const startStr = now.toISOString().slice(0, 10)
        const endMonth = new Date(now.getFullYear(), now.getMonth() + 3, 0)
        const endStr = endMonth.toISOString().slice(0, 10)

        for (const item of requiredChallenges) {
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
      }
    } catch (err) {
      console.log('[0212] Aviso ao criar desafios de digitação:', err)
    }

    // 3. Garantir catálogo de premiação na coleção rewards
    try {
      const rewardsCol = app.findCollectionByNameOrId('rewards')
      if (rewardsCol) {
        const requiredRewards = [
          {
            name: 'Teclado Dourado',
            description: 'Destaque visual e troféu exclusivo para seu perfil na comunidade.',
            xp_cost: 300,
            icon: '⌨️',
            stock: 999,
            active: true,
          },
          {
            name: 'Desconto R$50 em Curso EAD',
            description: 'Cupom de R$ 50 para usar em qualquer curso da plataforma MudarCurso.',
            xp_cost: 800,
            icon: '🎟️',
            stock: 100,
            active: true,
          },
          {
            name: 'Mentoria Express 30min',
            description: 'Sessão individual online de 30 minutos com professor ou mentor.',
            xp_cost: 1500,
            icon: '🎓',
            stock: 50,
            active: true,
          },
          {
            name: 'Certificado Físico',
            description: 'Emissão, impressão e envio do seu certificado oficial com selo.',
            xp_cost: 2000,
            icon: '📜',
            stock: 50,
            active: true,
          },
        ]

        for (const rw of requiredRewards) {
          try {
            const existing = app.findFirstRecordByFilter('rewards', `name = "${rw.name}"`)
            if (!existing) {
              const rec = new Record(rewardsCol)
              rec.set('name', rw.name)
              rec.set('description', rw.description)
              rec.set('xp_cost', rw.xp_cost)
              rec.set('icon', rw.icon)
              rec.set('stock', rw.stock)
              rec.set('active', rw.active)
              app.save(rec)
            }
          } catch (_) {
            const rec = new Record(rewardsCol)
            rec.set('name', rw.name)
            rec.set('description', rw.description)
            rec.set('xp_cost', rw.xp_cost)
            rec.set('icon', rw.icon)
            rec.set('stock', rw.stock)
            rec.set('active', rw.active)
            app.save(rec)
          }
        }
      }
    } catch (err) {
      console.log('[0212] Aviso ao criar rewards:', err)
    }
  },
  (app) => {
    // Revert opcional
  },
)
