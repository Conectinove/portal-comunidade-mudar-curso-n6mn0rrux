/// <reference path="../types.d.ts" />

migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('chat_messages')
      if (!col) return

      let hasRoom = false
      let hasMessage = false

      for (const f of col.fields) {
        if (f.name === 'room') hasRoom = true
        if (f.name === 'message') hasMessage = true
      }

      if (!hasRoom) {
        col.fields.add(
          new TextField({
            name: 'room',
            required: false,
          }),
        )
      }

      if (!hasMessage) {
        col.fields.add(
          new TextField({
            name: 'message',
            required: false,
          }),
        )
      }

      // Ajustar regras de acesso para permitir chat comunitário compartilhado:
      // Usuários autenticados podem ver mensagens de salas comunitárias ou suas próprias mensagens de assistente
      // Usuários autenticados podem criar mensagens
      // Usuário pode deletar sua própria mensagem OU admin_master pode deletar de qualquer um
      col.listRule = "@request.auth.id != ''"
      col.viewRule = "@request.auth.id != ''"
      col.createRule = "@request.auth.id != '' && @request.body.user = @request.auth.id"
      col.updateRule =
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')"
      col.deleteRule =
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')"

      // Adicionar índice em room e created se não existir
      let hasRoomIndex = false
      for (const idx of col.indexes) {
        if (idx.includes('idx_chat_messages_room')) hasRoomIndex = true
      }
      if (!hasRoomIndex) {
        col.indexes.push(
          'CREATE INDEX idx_chat_messages_room_created ON chat_messages (room, created)',
        )
      }

      app.save(col)
    } catch (err) {
      console.warn('Erro ao atualizar coleção chat_messages:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('chat_messages')
      if (!col) return
      col.fields.removeByName('room')
      col.fields.removeByName('message')
      col.listRule = "@request.auth.id != '' && user = @request.auth.id"
      col.viewRule = "@request.auth.id != '' && user = @request.auth.id"
      col.createRule = "@request.auth.id != '' && @request.body.user = @request.auth.id"
      col.updateRule = "@request.auth.id != '' && user = @request.auth.id"
      col.deleteRule = "@request.auth.id != '' && user = @request.auth.id"
      app.save(col)
    } catch {}
  },
)
