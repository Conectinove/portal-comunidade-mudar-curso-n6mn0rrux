/// <reference path="../types.d.ts" />

migrate(
  (app) => {
    try {
      let roomsCol = null
      try {
        roomsCol = app.findCollectionByNameOrId('chat_rooms')
      } catch (_) {}

      if (!roomsCol) {
        roomsCol = new Collection({
          name: 'chat_rooms',
          type: 'base',
          listRule: "@request.auth.id != ''",
          viewRule: "@request.auth.id != ''",
          createRule: "@request.auth.role = 'admin_master'",
          updateRule: "@request.auth.role = 'admin_master'",
          deleteRule: "@request.auth.role = 'admin_master'",
          fields: [
            {
              name: 'name',
              type: 'text',
              required: true,
            },
            {
              name: 'description',
              type: 'text',
              required: false,
            },
            {
              name: 'icon',
              type: 'text',
              required: false,
            },
            {
              name: 'active',
              type: 'bool',
              required: false,
            },
            {
              name: 'order',
              type: 'number',
              required: false,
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
          indexes: ['CREATE INDEX idx_chat_rooms_order ON chat_rooms (order, active)'],
        })
        app.save(roomsCol)
      }

      // Seed das 4 salas temáticas fixas pedidas pelo usuário
      const seedRooms = [
        {
          name: 'Dúvidas Gerais',
          description:
            'Espaço aberto para tirar dúvidas sobre aulas, exercícios e rotina de estudos.',
          icon: 'help-circle',
          active: true,
          order: 1,
        },
        {
          name: 'Vagas e Oportunidades',
          description: 'Divulgação de vagas de emprego, estágios, editais de concursos e freelas.',
          icon: 'briefcase',
          active: true,
          order: 2,
        },
        {
          name: 'Sucesso de Alunos',
          description:
            'Compartilhe suas aprovações, contratações, certificados e vitórias conquistadas.',
          icon: 'trophy',
          active: true,
          order: 3,
        },
        {
          name: 'Eventos ao Vivo',
          description:
            'Debates, avisos de transmissões, mentorias ao vivo e encontros da comunidade.',
          icon: 'radio',
          active: true,
          order: 4,
        },
      ]

      for (const item of seedRooms) {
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
          }
        } catch (e) {
          console.warn('[0289_create_chat_rooms] Erro ao seedar sala:', item.name, e)
        }
      }
    } catch (err) {
      console.warn('Erro na migração 0289_create_chat_rooms:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('chat_rooms')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
