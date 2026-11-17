/// <reference path="../pb_data/types.d.ts" />
/**
 * 0304 — Migração idempotente: coleção typing_badges (medalhas do /typing-lab).
 * Campos: user (relation users), badge_key (text), earned_at (date), created.
 * FRENTE 4 — persistência das conquistas avaliadas a cada sessão salva no lab.
 */
migrate(
  (app) => {
    try {
      app.findCollectionByNameOrId('typing_badges')
      console.log('0304: coleção typing_badges já existe, nada a fazer')
      return
    } catch (_) {
      /* segue para criar */
    }

    let usersCol
    try {
      usersCol = app.findCollectionByNameOrId('users')
    } catch (_) {
      throw new Error('0304: coleção users não encontrada')
    }

    const col = new Collection({
      type: 'base',
      name: 'typing_badges',
      fields: [
        {
          name: 'user',
          type: 'relation',
          collectionId: usersCol.id,
          maxSelect: 1,
          required: true,
          cascadeDelete: true,
        },
        { name: 'badge_key', type: 'text', required: true },
        { name: 'earned_at', type: 'date', required: false },
      ],
    })

    try {
      col.indexes = [
        'CREATE INDEX idx_typing_badges_user ON typing_badges (user)',
        'CREATE UNIQUE INDEX idx_typing_badges_user_key ON typing_badges (user, badge_key)',
      ]
    } catch (e) {
      console.log('0304: índice não criado: ' + e)
    }

    app.save(col)
    console.log('0304: coleção typing_badges criada')
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('typing_badges')
      app.delete(col)
      console.log('0304: coleção typing_badges removida (down)')
    } catch (_) {
      /* ausente */
    }
  },
)
