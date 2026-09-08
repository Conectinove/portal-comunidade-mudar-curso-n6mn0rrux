migrate(
  (app) => {
    // 1. Estender coleção 'quizzes' com campos de Desafio Semanal
    try {
      const quizzesCol = app.findCollectionByNameOrId('quizzes')

      if (!quizzesCol.fields.getByName('is_weekly_challenge')) {
        quizzesCol.fields.add(
          new BoolField({
            name: 'is_weekly_challenge',
            required: false,
          }),
        )
      }

      if (!quizzesCol.fields.getByName('challenge_starts_at')) {
        quizzesCol.fields.add(
          new DateField({
            name: 'challenge_starts_at',
            required: false,
          }),
        )
      }

      if (!quizzesCol.fields.getByName('challenge_ends_at')) {
        quizzesCol.fields.add(
          new DateField({
            name: 'challenge_ends_at',
            required: false,
          }),
        )
      }

      if (!quizzesCol.fields.getByName('challenge_bonus_xp')) {
        quizzesCol.fields.add(
          new NumberField({
            name: 'challenge_bonus_xp',
            onlyInt: true,
            min: 0,
            max: 1000,
            required: false,
          }),
        )
      }

      quizzesCol.addIndex('idx_quizzes_weekly_challenge', false, 'is_weekly_challenge', '')
      app.save(quizzesCol)
    } catch (e) {
      console.log('Aviso ao adicionar campos de desafio semanal em quizzes:', e)
    }
  },
  (app) => {
    try {
      const quizzesCol = app.findCollectionByNameOrId('quizzes')
      quizzesCol.removeIndex('idx_quizzes_weekly_challenge')

      const challengeField = quizzesCol.fields.getByName('is_weekly_challenge')
      if (challengeField) quizzesCol.fields.remove(challengeField)

      const startsField = quizzesCol.fields.getByName('challenge_starts_at')
      if (startsField) quizzesCol.fields.remove(startsField)

      const endsField = quizzesCol.fields.getByName('challenge_ends_at')
      if (endsField) quizzesCol.fields.remove(endsField)

      const bonusField = quizzesCol.fields.getByName('challenge_bonus_xp')
      if (bonusField) quizzesCol.fields.remove(bonusField)

      app.save(quizzesCol)
    } catch (_) {}
  },
)
