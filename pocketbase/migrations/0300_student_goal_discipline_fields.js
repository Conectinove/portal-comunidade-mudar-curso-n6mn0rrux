/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração idempotente: campos de disciplina em student_goals (frente 2 das 4 do /aluno).
 * - goal_type: 'semanal' | 'disciplina' (metas semanais existentes continuam com target_metric semanal_*)
 * - track_id: texto livre com o id/nome da trilha/disciplina escolhida
 * - achievement_notified: flag anti-duplicação da notificação de meta atingida
 */
migrate(
  (app) => {
    let collection
    try {
      collection = app.findCollectionByNameOrId('student_goals')
    } catch (e) {
      console.log('0300: coleção student_goals inexistente, nada a fazer')
      return null
    }

    const ensureField = (field) => {
      try {
        collection.fields.getByName(field.name)
      } catch (e) {
        collection.fields.add(field)
      }
    }

    ensureField(
      new Field({
        type: 'select',
        name: 'goal_type',
        values: ['semanal', 'disciplina'],
        maxSelect: 1,
      }),
    )
    ensureField(new Field({ type: 'text', name: 'track_id' }))
    ensureField(new Field({ type: 'bool', name: 'achievement_notified' }))

    app.save(collection)
    console.log('0300: campos goal_type/track_id/achievement_notified garantidos em student_goals')
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('student_goals')
      const removeSafe = (name) => {
        try {
          collection.fields.removeByName(name)
        } catch (e) {
          /* já ausente */
        }
      }
      removeSafe('goal_type')
      removeSafe('track_id')
      removeSafe('achievement_notified')
      app.save(collection)
    } catch (e) {
      /* coleção ausente */
    }
  },
)
