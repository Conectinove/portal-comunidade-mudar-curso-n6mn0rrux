migrate(
  (app) => {
    // Criar coleção 'friendships' para conexões de amizade entre alunos
    let friendshipsCol
    try {
      friendshipsCol = app.findCollectionByNameOrId('friendships')
    } catch (_) {
      friendshipsCol = new Collection({
        name: 'friendships',
        type: 'base',
        listRule:
          "@request.auth.id != '' && (requester = @request.auth.id || target = @request.auth.id)",
        viewRule:
          "@request.auth.id != '' && (requester = @request.auth.id || target = @request.auth.id)",
        createRule:
          "@request.auth.id != '' && requester = @request.auth.id && target != @request.auth.id",
        updateRule:
          "@request.auth.id != '' && (requester = @request.auth.id || target = @request.auth.id)",
        deleteRule:
          "@request.auth.id != '' && (requester = @request.auth.id || target = @request.auth.id)",
        fields: [
          {
            name: 'requester',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'target',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'status',
            type: 'select',
            required: true,
            values: ['pending', 'accepted', 'rejected'],
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_friendships_pair ON friendships (requester, target)',
          'CREATE INDEX idx_friendships_status ON friendships (status)',
        ],
      })
      app.save(friendshipsCol)
    }

    // Semear amizades iniciais para a conta do usuário (Ronaldo) para a tela já nascer com conexões reais
    try {
      const ronaldo = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
      const carlos = app.findAuthRecordByEmail('users', 'carlos.seed@mudarcurso.com.br')
      const italo = app.findAuthRecordByEmail('users', 'italo.seed@mudarcurso.com.br')
      const luciane = app.findAuthRecordByEmail('users', 'luciane.seed@mudarcurso.com.br')

      if (ronaldo && carlos) {
        try {
          const f1 = new Record(friendshipsCol)
          f1.set('requester', ronaldo.id)
          f1.set('target', carlos.id)
          f1.set('status', 'accepted')
          app.save(f1)
        } catch (_) {}
      }

      if (ronaldo && italo) {
        try {
          const f2 = new Record(friendshipsCol)
          f2.set('requester', ronaldo.id)
          f2.set('target', italo.id)
          f2.set('status', 'accepted')
          app.save(f2)
        } catch (_) {}
      }

      if (ronaldo && luciane) {
        try {
          const f3 = new Record(friendshipsCol)
          f3.set('requester', luciane.id)
          f3.set('target', ronaldo.id)
          f3.set('status', 'pending')
          app.save(f3)
        } catch (_) {}
      }
    } catch (seedErr) {
      console.log('Aviso ao semear amizades iniciais:', seedErr)
    }
  },
  (app) => {
    try {
      const friendshipsCol = app.findCollectionByNameOrId('friendships')
      app.delete(friendshipsCol)
    } catch (_) {}
  },
)
