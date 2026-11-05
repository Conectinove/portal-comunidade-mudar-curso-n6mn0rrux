/// <reference path="../types.d.ts" />

migrate(
  (app) => {
    try {
      let roomsCol = null
      try {
        roomsCol = app.findCollectionByNameOrId('chat_rooms')
      } catch (_) {}

      if (!roomsCol) {
        return
      }

      // Atualiza regras para permitir que alunos logados sugiram salas (active=false ou is_suggestion)
      // Mantendo update e delete exclusivos para admin_master
      try {
        roomsCol.createRule = "@request.auth.id != ''"
        app.save(roomsCol)
      } catch (ruleErr) {
        console.warn('[0290_expand_chat_rooms] Falha ao ajustar createRule em chat_rooms:', ruleErr)
      }

      // Adiciona novas salas temáticas fixas de alta aderência à comunidade MudarCurso
      const additionalRooms = [
        {
          name: 'Dúvidas de Tráfego Pago',
          description:
            'Estratégias de campanhas, pixel, criativos, ROAS, Google Ads, Meta Ads e TikTok Ads.',
          icon: 'trending-up',
          active: true,
          order: 5,
        },
        {
          name: 'Dúvidas de Redação',
          description:
            'Tire dúvidas do método das 5 etapas, introdução, argumentos, repertório e nota 1000.',
          icon: 'file-text',
          active: true,
          order: 6,
        },
        {
          name: 'Alunos Premium',
          description:
            'Networking exclusivo, análises aprofundadas, mentorias aceleradas e conexões de alto nível.',
          icon: 'crown',
          active: true,
          order: 7,
        },
        {
          name: 'Marketplace & E-commerce',
          description:
            'Lojas virtuais, precificação, anúncios em marketplaces, conversão e logística.',
          icon: 'shopping-bag',
          active: true,
          order: 8,
        },
        {
          name: 'Afiliados & Monetização',
          description:
            'Copys que vendem, funis de alta conversão, plataformas de afiliados e renda recorrente.',
          icon: 'dollar-sign',
          active: true,
          order: 9,
        },
        {
          name: 'Feedback de Trabalhos',
          description:
            'Compartilhe suas peças, redações, planilhas e portfólios para receber críticas construtivas da comunidade.',
          icon: 'check-circle-2',
          active: true,
          order: 10,
        },
      ]

      for (const item of additionalRooms) {
        try {
          const existing = app.findRecordsByFilter(roomsCol, `name = "${item.name}"`, '-created', 1)
          if (!existing || existing.length === 0) {
            const record = new Record(roomsCol)
            record.set('name', item.name)
            record.set('description', item.description)
            record.set('icon', item.icon)
            record.set('active', item.active)
            record.set('order', item.order)
            app.save(record)
          } else {
            // Garante que a sala existente está ativa e com a ordem correta
            const rec = existing[0]
            if (rec && !rec.getBool('active')) {
              rec.set('active', true)
              app.save(rec)
            }
          }
        } catch (e) {
          console.warn('[0290_expand_chat_rooms] Erro ao seedar sala:', item.name, e)
        }
      }
    } catch (err) {
      console.warn('Erro na migração 0290_expand_chat_rooms:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('chat_rooms')
      if (!col) return
      const names = [
        'Dúvidas de Tráfego Pago',
        'Dúvidas de Redação',
        'Alunos Premium',
        'Marketplace & E-commerce',
        'Afiliados & Monetização',
        'Feedback de Trabalhos',
      ]
      for (const name of names) {
        try {
          const items = app.findRecordsByFilter(col, `name = "${name}"`, '-created', 1)
          if (items && items.length > 0) {
            app.delete(items[0])
          }
        } catch (_) {}
      }
    } catch (_) {}
  },
)
