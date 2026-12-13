// Migração 1775000612 — coleção user_follows (FRENTE 1: seguir membros).
// follower = quem segue; following = quem é seguido. created p/ ordenação.
// Idempotente: se a coleção já existe, só garante o campo de preferência.
migrate(
  (app) => {
    let usersCol
    try {
      usersCol = app.findCollectionByNameOrId('users')
    } catch (_) {
      usersCol = null
    }
    if (!usersCol) return

    // Campo de preferência new_followers em user_notification_prefs (usado pelo hook de notificação)
    try {
      const prefsCol = app.findCollectionByNameOrId('user_notification_prefs')
      if (!prefsCol.fields.getByName('new_followers')) {
        prefsCol.fields.add(
          new BoolField({
            name: 'new_followers',
          }),
        )
        app.save(prefsCol)
      }
    } catch (_) {
      // coleção de preferências não existe ainda: hook faz fallback tolerante
    }

    let followCol
    try {
      followCol = app.findCollectionByNameOrId('user_follows')
    } catch (_) {
      followCol = null
    }
    if (!followCol) {
      followCol = new Collection({
        name: 'user_follows',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule:
          "@request.auth.id != '' && follower = @request.auth.id && following != '' && following != @request.auth.id",
        updateRule: null,
        deleteRule: "@request.auth.id != '' && follower = @request.auth.id",
        fields: [
          {
            name: 'follower',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'following',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_user_follows_pair ON user_follows (follower, following)',
          'CREATE INDEX idx_user_follows_following ON user_follows (following)',
        ],
      })
      app.save(followCol)
    }
  },
  (app) => {
    try {
      const followCol = app.findCollectionByNameOrId('user_follows')
      app.delete(followCol)
    } catch (_) {
      // já removida
    }
    try {
      const prefsCol = app.findCollectionByNameOrId('user_notification_prefs')
      const f = prefsCol.fields.getByName('new_followers')
      if (f) {
        prefsCol.fields.remove(f)
        app.save(prefsCol)
      }
    } catch (_) {
      // nada a remover
    }
  },
)
