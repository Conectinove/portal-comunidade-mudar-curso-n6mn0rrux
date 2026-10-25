// pocketbase/migrations/0211_typing_lab_pages_and_rewards.js
migrate(
  (app) => {
    // 1. Coleção lab_custom_pages (Páginas Avançadas do Laboratório)
    try {
      const existing = app.findCollectionByNameOrId('lab_custom_pages')
      if (!existing) throw new Error('not found')
    } catch (_) {
      const pagesCol = new Collection({
        name: 'lab_custom_pages',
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
            name: 'slug',
            type: 'text',
            required: true,
          },
          {
            name: 'seo_description',
            type: 'text',
          },
          {
            name: 'content_html',
            type: 'text',
          },
          {
            name: 'hero_badge',
            type: 'text',
          },
          {
            name: 'published',
            type: 'bool',
          },
          {
            name: 'order',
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
          'CREATE UNIQUE INDEX idx_lab_pages_slug ON lab_custom_pages (slug)',
          'CREATE INDEX idx_lab_pages_published ON lab_custom_pages (published)',
        ],
      })
      app.save(pagesCol)

      // Seed das 3 páginas oficiais do laboratório
      const defaultPages = [
        {
          title: 'Home do Laboratório',
          slug: 'home',
          seo_description: 'Treinamento profissional de digitação e velocidade no teclado.',
          content_html:
            '<h2>Visão Principal de Prática</h2><p>Pratique com textos reais e métricas precisas em tempo real.</p>',
          hero_badge: 'Início',
          published: true,
          order: 1,
        },
        {
          title: 'Ranking Geral WPM',
          slug: 'ranking',
          seo_description: 'Classificação oficial dos melhores digitadores do laboratório.',
          content_html:
            '<h2>Placar Geral de Velocidade</h2><p>Acompanhe os digitadores mais rápidos da comunidade e conquiste o topo do ranking.</p>',
          hero_badge: 'Classificação',
          published: true,
          order: 2,
        },
        {
          title: 'Certificado de Digitação',
          slug: 'certificado',
          seo_description: 'Validação oficial de velocidade WPM e emissão de certificado.',
          content_html:
            '<h2>Certificação Oficial CtLabs</h2><p>Ao alcançar os critérios de precisão e velocidade, seu certificado de proficiência é emitido automaticamente.</p>',
          hero_badge: 'Certificação',
          published: true,
          order: 3,
        },
      ]

      for (const p of defaultPages) {
        const rec = new Record(pagesCol)
        rec.set('title', p.title)
        rec.set('slug', p.slug)
        rec.set('seo_description', p.seo_description)
        rec.set('content_html', p.content_html)
        rec.set('hero_badge', p.hero_badge)
        rec.set('published', p.published)
        rec.set('order', p.order)
        app.save(rec)
      }
    }

    // 2. Garantir desafios de digitação específicos ativos na coleção challenges
    try {
      const challengesCol = app.findCollectionByNameOrId('challenges')
      if (challengesCol) {
        const countTyping = app.countRecords('challenges', "type = 'digitacao'")
        if (countTyping < 3) {
          const now = new Date()
          const startStr = now.toISOString().slice(0, 10)
          const endMonth = new Date(now.getFullYear(), now.getMonth() + 2, 0)
          const endStr = endMonth.toISOString().slice(0, 10)

          const extraChallenges = [
            {
              title: 'Velocista 45+ WPM',
              description:
                'Atinja no mínimo 45 WPM em uma sessão de digitação com 92% ou mais de precisão.',
              type: 'digitacao',
              target_value: 45,
              xp_reward: 120,
              unit_label: 'WPM',
              badge_label: 'Dedo Veloz',
              active: true,
              start_date: startStr,
              end_date: endStr,
            },
            {
              title: 'Maratona do Teclado: 10 Treinos',
              description: 'Conclua 10 sessões de digitação no Typing Lab.',
              type: 'digitacao',
              target_value: 10,
              xp_reward: 180,
              unit_label: 'sessões',
              badge_label: 'Dedicado',
              active: true,
              start_date: startStr,
              end_date: endStr,
            },
            {
              title: 'Mira Impecável: 98% de Precisão',
              description:
                'Atinja pelo menos 98% de precisão em uma sessão de no mínimo 60 segundos.',
              type: 'digitacao',
              target_value: 98,
              xp_reward: 150,
              unit_label: '% precisão',
              badge_label: 'Mão Firme',
              active: true,
              start_date: startStr,
              end_date: endStr,
            },
          ]

          for (const ch of extraChallenges) {
            const rec = new Record(challengesCol)
            for (const key of Object.keys(ch)) {
              rec.set(key, ch[key])
            }
            app.save(rec)
          }
        }
      }
    } catch (err) {
      console.log('Seed de desafios typing aviso:', err)
    }

    // 3. Garantir itens de recompensa por XP na coleção rewards caso ainda vazia
    try {
      const rewardsCol = app.findCollectionByNameOrId('rewards')
      if (rewardsCol) {
        const countRewards = app.countRecords('rewards', 'active = true')
        if (countRewards === 0) {
          const defaultRewards = [
            {
              title: 'Badge Exclusivo: Teclado Dourado',
              description: 'Destaque visual exclusivo para seu perfil na comunidade.',
              xp_cost: 300,
              badge_name: 'Teclado Dourado',
              active: true,
            },
            {
              title: 'Desconto de R$ 50 em Curso EAD',
              description: 'Cupom de R$ 50 para usar em qualquer curso da MudarCurso.',
              xp_cost: 800,
              badge_name: 'Bônus 50',
              active: true,
            },
            {
              title: 'Mentoria Express de Carreira (30min)',
              description: 'Sessão individual com professor ou mentor da plataforma.',
              xp_cost: 1500,
              badge_name: 'Mentoria VIP',
              active: true,
            },
            {
              title: 'Certificado Físico Impresso com Selo',
              description: 'Envio de certificado oficial impresso e encadernado.',
              xp_cost: 2000,
              badge_name: 'Diploma Ouro',
              active: true,
            },
          ]
          for (const rw of defaultRewards) {
            const rec = new Record(rewardsCol)
            for (const key of Object.keys(rw)) {
              rec.set(key, rw[key])
            }
            app.save(rec)
          }
        }
      }
    } catch (err) {
      console.log('Seed de rewards aviso:', err)
    }
  },
  (app) => {
    try {
      const pagesCol = app.findCollectionByNameOrId('lab_custom_pages')
      if (pagesCol) app.delete(pagesCol)
    } catch (_) {}
  },
)
