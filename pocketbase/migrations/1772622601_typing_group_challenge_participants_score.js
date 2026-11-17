// Migração idempotente: adiciona best_value (number) e reached (bool) à coleção
// typing_group_challenge_participants (placar do desafio de grupo do /typing-lab).
migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('typing_group_challenge_participants')

      try {
        col.fields.getByName('best_value')
      } catch (e) {
        col.fields.add(new Field({ type: 'number', name: 'best_value' }))
        app.save(col)
      }

      try {
        col.fields.getByName('reached')
      } catch (e) {
        col.fields.add(new Field({ type: 'bool', name: 'reached' }))
        app.save(col)
      }
    } catch (err) {
      console.warn('[mig] typing_group_challenge_participants indisponível:', err)
    }
  },
  (app) => {
    // down idempotente: apenas remove os campos adicionados
    try {
      const col = app.findCollectionByNameOrId('typing_group_challenge_participants')
      try {
        col.fields.removeByName('best_value')
        app.save(col)
      } catch (e) {
        /* ignora */
      }
      try {
        col.fields.removeByName('reached')
        app.save(col)
      } catch (e) {
        /* ignora */
      }
    } catch (err) {
      /* ignora */
    }
  },
)
