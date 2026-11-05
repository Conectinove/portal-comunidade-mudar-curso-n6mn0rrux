/// <reference path="../types.d.ts" />

migrate(
  (app) => {
    try {
      const usersCol = app.findCollectionByNameOrId('users')

      // 1. Adicionar campo is_pinned na coleção chat_messages se não existir
      const chatCol = app.findCollectionByNameOrId('chat_messages')
      if (chatCol) {
        let hasPinned = false
        for (const f of chatCol.fields) {
          if (f.name === 'is_pinned') hasPinned = true
        }
        if (!hasPinned) {
          chatCol.fields.add(
            new BoolField({
              name: 'is_pinned',
              required: false,
            }),
          )
          app.save(chatCol)
        }
      }

      // 2. Coleção chat_room_configs para slow mode, palavras proibidas e mensagem fixada
      let roomConfigCol = null
      try {
        roomConfigCol = app.findCollectionByNameOrId('chat_room_configs')
      } catch (_) {}

      if (!roomConfigCol) {
        roomConfigCol = new Collection({
          name: 'chat_room_configs',
          type: 'base',
          listRule: "@request.auth.id != ''",
          viewRule: "@request.auth.id != ''",
          createRule: "@request.auth.role = 'admin_master'",
          updateRule: "@request.auth.role = 'admin_master'",
          deleteRule: "@request.auth.role = 'admin_master'",
          fields: [
            {
              name: 'room',
              type: 'text',
              required: true,
            },
            {
              name: 'slow_mode_seconds',
              type: 'number',
              required: false,
            },
            {
              name: 'pinned_message_id',
              type: 'text',
              required: false,
            },
            {
              name: 'forbidden_words',
              type: 'text',
              required: false,
            },
            {
              name: 'extra_config',
              type: 'json',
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
          indexes: ['CREATE UNIQUE INDEX idx_chat_room_configs_room ON chat_room_configs (room)'],
        })
        app.save(roomConfigCol)
      }

      // 3. Coleção chat_mutes para silenciar usuários
      let mutesCol = null
      try {
        mutesCol = app.findCollectionByNameOrId('chat_mutes')
      } catch (_) {}

      if (!mutesCol) {
        mutesCol = new Collection({
          name: 'chat_mutes',
          type: 'base',
          listRule: "@request.auth.id != ''",
          viewRule: "@request.auth.id != ''",
          createRule: "@request.auth.role = 'admin_master'",
          updateRule: "@request.auth.role = 'admin_master'",
          deleteRule: "@request.auth.role = 'admin_master'",
          fields: [
            {
              name: 'user',
              type: 'relation',
              collectionId: usersCol.id,
              required: true,
              cascadeDelete: true,
              maxSelect: 1,
            },
            {
              name: 'room',
              type: 'text',
              required: false,
            },
            {
              name: 'muted_by',
              type: 'relation',
              collectionId: usersCol.id,
              required: false,
              maxSelect: 1,
            },
            {
              name: 'expires_at',
              type: 'date',
              required: true,
            },
            {
              name: 'reason',
              type: 'text',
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
          indexes: [
            'CREATE INDEX idx_chat_mutes_user ON chat_mutes (user)',
            'CREATE INDEX idx_chat_mutes_room ON chat_mutes (room)',
          ],
        })
        app.save(mutesCol)
      }
    } catch (err) {
      console.warn('Erro na migração 0286_chat_moderation_expansion:', err)
    }
  },
  (app) => {
    try {
      const reports = app.findCollectionByNameOrId('chat_reports')
      if (reports) app.delete(reports)
    } catch (_) {}
    try {
      const mutes = app.findCollectionByNameOrId('chat_mutes')
      if (mutes) app.delete(mutes)
    } catch (_) {}
    try {
      const roomConfigs = app.findCollectionByNameOrId('chat_room_configs')
      if (roomConfigs) app.delete(roomConfigs)
    } catch (_) {}
  },
)
