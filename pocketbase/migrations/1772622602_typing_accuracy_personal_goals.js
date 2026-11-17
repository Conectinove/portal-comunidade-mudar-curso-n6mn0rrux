// Migração idempotente: metas de precisão PERSONALIZADAS no /typing-lab.
// Adiciona a user_typing_goals: accuracy_period (select), accuracy_target_date (text ISO),
// accuracy_achieved (bool) e accuracy_achieved_at (text) — o alvo % já existe (target_accuracy, mig 0206).
migrate(
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('user_typing_goals')

      try {
        col.fields.getByName('accuracy_period')
      } catch (e) {
        col.fields.add(
          new Field({
            type: 'select',
            name: 'accuracy_period',
            values: ['diaria', 'semanal', 'mensal', 'geral'],
            maxSelect: 1,
          }),
        )
        app.save(col)
      }

      try {
        col.fields.getByName('accuracy_target_date')
      } catch (e) {
        col.fields.add(new Field({ type: 'text', name: 'accuracy_target_date' }))
        app.save(col)
      }

      try {
        col.fields.getByName('accuracy_achieved')
      } catch (e) {
        col.fields.add(new Field({ type: 'bool', name: 'accuracy_achieved' }))
        app.save(col)
      }

      try {
        col.fields.getByName('accuracy_achieved_at')
      } catch (e) {
        col.fields.add(new Field({ type: 'text', name: 'accuracy_achieved_at' }))
        app.save(col)
      }
    } catch (err) {
      console.warn('[mig] user_typing_goals indisponível:', err)
    }
  },
  (app) => {
    // down idempotente: apenas remove os campos adicionados
    try {
      const col = app.findCollectionByNameOrId('user_typing_goals')
      for (const name of [
        'accuracy_period',
        'accuracy_target_date',
        'accuracy_achieved',
        'accuracy_achieved_at',
      ]) {
        try {
          col.fields.removeByName(name)
          app.save(col)
        } catch (e) {
          /* ignora */
        }
      }
    } catch (err) {
      /* ignora */
    }
  },
)
