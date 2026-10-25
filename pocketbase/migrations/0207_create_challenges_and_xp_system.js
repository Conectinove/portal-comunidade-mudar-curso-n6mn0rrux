// pocketbase/migrations/0207_create_challenges_and_xp_system.js
migrate(
  (app) => {
    // 1. Coleção challenges (Desafios)
    try {
      const existingChallenges = app.findCollectionByNameOrId('challenges')
      if (!existingChallenges) throw new Error('not found')
    } catch (_) {
      const challengesCol = new Collection({
        name: 'challenges',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'title',
            type: 'text',
            required: true,
          },
          {
            name: 'description',
            type: 'text',
          },
          {
            name: 'type',
            type: 'select',
            required: true,
            values: ['quiz', 'streak', 'presenca', 'digitacao', 'feed', 'geral'],
            maxSelect: 1,
          },
          {
            name: 'target_value',
            type: 'number',
            required: true,
            min: 1,
          },
          {
            name: 'xp_reward',
            type: 'number',
            required: false,
            min: 0,
          },
          {
            name: 'start_date',
            type: 'text',
          },
          {
            name: 'end_date',
            type: 'text',
          },
          {
            name: 'active',
            type: 'bool',
          },
          {
            name: 'badge_label',
            type: 'text',
          },
          {
            name: 'unit_label',
            type: 'text',
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
          {
            name: 'updated',
            type: 'autodate',
            onCreate: true,
            onUpdate: true,
          },
        ],
        indexes: [
          'CREATE INDEX idx_challenges_type ON challenges (type)',
          'CREATE INDEX idx_challenges_active ON challenges (active)',
        ],
      })
      app.save(challengesCol)
    }

    // 2. Coleção challenge_participations (Participações em Desafios)
    try {
      const existingPart = app.findCollectionByNameOrId('challenge_participations')
      if (!existingPart) throw new Error('not found')
    } catch (_) {
      const challengesCol = app.findCollectionByNameOrId('challenges')
      const partCol = new Collection({
        name: 'challenge_participations',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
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
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'progress',
            type: 'number',
            min: 0,
          },
          {
            name: 'completed',
            type: 'bool',
          },
          {
            name: 'completed_at',
            type: 'text',
          },
          {
            name: 'reward_claimed',
            type: 'bool',
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
          {
            name: 'updated',
            type: 'autodate',
            onCreate: true,
            onUpdate: true,
          },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_challenge_part_unique ON challenge_participations (challenge, user)',
          'CREATE INDEX idx_challenge_part_user ON challenge_participations (user)',
          'CREATE INDEX idx_challenge_part_completed ON challenge_participations (completed)',
        ],
      })
      app.save(partCol)
    }

    // 3. Coleção xp_history (Histórico de transações de XP: créditos/débitos/ajustes manuais)
    try {
      const existingHistory = app.findCollectionByNameOrId('xp_history')
      if (!existingHistory) throw new Error('not found')
    } catch (_) {
      const historyCol = new Collection({
        name: 'xp_history',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != ''",
        updateRule: "@request.auth.id != ''",
        deleteRule: "@request.auth.id != ''",
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'amount',
            type: 'number',
            required: true,
          },
          {
            name: 'type',
            type: 'select',
            required: true,
            values: [
              'lesson_complete',
              'typing_session',
              'simulado',
              'goal_validated',
              'mission',
              'badge',
              'feed_post',
              'feed_comment',
              'feed_like_received',
              'reward_redeem',
              'challenge_reward',
              'manual_adjustment',
              'referral',
              'other',
            ],
            maxSelect: 1,
          },
          {
            name: 'description',
            type: 'text',
            required: true,
          },
          {
            name: 'reference_id',
            type: 'text',
          },
          {
            name: 'performed_by',
            type: 'relation',
            collectionId: '_pb_users_auth_',
            maxSelect: 1,
          },
          {
            name: 'balance_before',
            type: 'number',
          },
          {
            name: 'balance_after',
            type: 'number',
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
          {
            name: 'updated',
            type: 'autodate',
            onCreate: true,
            onUpdate: true,
          },
        ],
        indexes: [
          'CREATE INDEX idx_xp_history_user ON xp_history (user)',
          'CREATE INDEX idx_xp_history_type ON xp_history (type)',
          'CREATE INDEX idx_xp_history_created ON xp_history (created)',
        ],
      })
      app.save(historyCol)
    }

    // 4. Seed de desafios padrão ativos caso não existam
    try {
      const challengesCol = app.findCollectionByNameOrId('challenges')
      const count = app.countRecords('challenges', 'active = true')
      if (count === 0) {
        const now = new Date()
        const startStr = now.toISOString().slice(0, 10)
        const endMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0)
        const endStr = endMonth.toISOString().slice(0, 10)

        const defaultChallenges = [
          {
            title: 'Mestre do Teclado: 5 Sessões',
            description: 'Complete 5 treinos no Typing Lab com foco em precisão e ritmo.',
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

        for (const ch of defaultChallenges) {
          const rec = new Record(challengesCol)
          for (const key of Object.keys(ch)) {
            rec.set(key, ch[key])
          }
          app.save(rec)
        }
      }
    } catch (err) {
      console.log('Seed de desafios aviso:', err)
    }

    // 5. Configuração padrão de valores de XP em app_settings
    try {
      const appSettingsCol = app.findCollectionByNameOrId('app_settings')
      const existingConfig = app.findFirstRecordByData(
        'app_settings',
        'key',
        'gamification_xp_config',
      )
      if (!existingConfig) {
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
        const rec = new Record(appSettingsCol)
        rec.set('key', 'gamification_xp_config')
        rec.set('value_bool', true)
        rec.set('value_text', JSON.stringify(defaultConfig))
        rec.set(
          'description',
          'Valores de XP creditados por ação do portal (editável no painel Master)',
        )
        app.save(rec)
      }
    } catch (err) {
      console.log('Seed de gamification_xp_config aviso:', err)
    }
  },
  (app) => {
    try {
      const c3 = app.findCollectionByNameOrId('xp_history')
      if (c3) app.delete(c3)
    } catch (_) {}
    try {
      const c2 = app.findCollectionByNameOrId('challenge_participations')
      if (c2) app.delete(c2)
    } catch (_) {}
    try {
      const c1 = app.findCollectionByNameOrId('challenges')
      if (c1) app.delete(c1)
    } catch (_) {}
  },
)
