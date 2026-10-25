// pocketbase/migrations/0208_seed_challenges_and_xp_config.js
migrate(
  (app) => {
    // 1. Seed desafios ativos
    try {
      const challengesCol = app.findCollectionByNameOrId('challenges')
      const count = app.countRecords('challenges', 'active = true')
      if (count === 0) {
        const now = new Date()
        const startStr = now.toISOString().slice(0, 10)
        const endMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
        const endStr = endMonth.toISOString().slice(0, 10)

        const items = [
          {
            title: 'Mestre do Teclado: 5 Sessões',
            description: 'Complete 5 treinos no Typing Lab com foco em precisão e velocidade.',
            type: 'digitacao',
            target_value: 5,
            xp_reward: 100,
            unit_label: 'sessões',
            badge_label: 'Agilidade Teclado',
            active: true,
            start_date: startStr,
            end_date: endStr,
          },
          {
            title: 'Constância de Ouro: 7 Dias de Ofensiva',
            description:
              'Mantenha sua ofensiva ativa de estudos por pelo menos 7 dias consecutivos.',
            type: 'streak',
            target_value: 7,
            xp_reward: 150,
            unit_label: 'dias',
            badge_label: 'Foco Diário',
            active: true,
            start_date: startStr,
            end_date: endStr,
          },
          {
            title: 'Gabarito da Semana: 3 Simulados',
            description: 'Realize 3 simulados de qualquer disciplina e teste seus conhecimentos.',
            type: 'quiz',
            target_value: 3,
            xp_reward: 120,
            unit_label: 'simulados',
            badge_label: 'Simulado Pro',
            active: true,
            start_date: startStr,
            end_date: endStr,
          },
          {
            title: 'Presença 100%: 4 Aulas Assistidas',
            description: 'Registre presença confirmada em pelo menos 4 aulas da sua grade.',
            type: 'presenca',
            target_value: 4,
            xp_reward: 100,
            unit_label: 'presenças',
            badge_label: 'Aluno Exemplar',
            active: true,
            start_date: startStr,
            end_date: endStr,
          },
          {
            title: 'Voz na Comunidade: 3 Interações no Feed',
            description:
              'Publique dúvidas, comentários construtivos ou compartilhe conquistas no feed.',
            type: 'feed',
            target_value: 3,
            xp_reward: 60,
            unit_label: 'interações',
            badge_label: 'Engajado',
            active: true,
            start_date: startStr,
            end_date: endStr,
          },
        ]

        for (const item of items) {
          const rec = new Record(challengesCol)
          for (const k of Object.keys(item)) {
            rec.set(k, item[k])
          }
          app.save(rec)
        }
      }
    } catch (err) {
      console.log('[0208] Aviso seed challenges:', err)
    }

    // 2. Seed app_settings gamification_xp_config
    try {
      const appSettingsCol = app.findCollectionByNameOrId('app_settings')
      let rec = null
      try {
        rec = app.findFirstRecordByData('app_settings', 'key', 'gamification_xp_config')
      } catch (_) {}

      if (!rec) {
        const defaultConfig = {
          lesson_complete: 20,
          typing_session: 15,
          simulado_base: 25,
          goal_validated: 50,
          mission_claim: 30,
          badge_earned: 40,
          feed_post: 10,
          feed_comment: 5,
          feed_like_received: 2,
        }
        const newRec = new Record(appSettingsCol)
        newRec.set('key', 'gamification_xp_config')
        newRec.set('value_bool', true)
        newRec.set('value_text', JSON.stringify(defaultConfig))
        newRec.set(
          'description',
          'Valores de XP creditados por ação do portal (editável no painel Master)',
        )
        app.save(newRec)
      }
    } catch (err) {
      console.log('[0208] Aviso seed xp_config:', err)
    }
  },
  (app) => {
    // Reversão limpa
  },
)
