/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('course_classes')

    // SLA de registro de chamada (horas após a aula, default 24h)
    if (!collection.fields.getByName('sla_attendance_hours')) {
      collection.fields.addAt(
        collection.fields.length,
        new NumberField({
          name: 'sla_attendance_hours',
          min: 1,
          max: 168,
          required: false,
        }),
      )
    }

    // SLA de resposta / feedback ao aluno (horas, default 48h)
    if (!collection.fields.getByName('sla_feedback_hours')) {
      collection.fields.addAt(
        collection.fields.length,
        new NumberField({
          name: 'sla_feedback_hours',
          min: 1,
          max: 168,
          required: false,
        }),
      )
    }

    // Flag ativação de monitoramento de SLA na turma
    if (!collection.fields.getByName('sla_enabled')) {
      collection.fields.addAt(
        collection.fields.length,
        new BoolField({
          name: 'sla_enabled',
          required: false,
        }),
      )
    }

    app.save(collection)
  },
  (app) => {
    const collection = app.findCollectionByNameOrId('course_classes')
    if (collection.fields.getByName('sla_attendance_hours')) {
      collection.fields.removeByName('sla_attendance_hours')
    }
    if (collection.fields.getByName('sla_feedback_hours')) {
      collection.fields.removeByName('sla_feedback_hours')
    }
    if (collection.fields.getByName('sla_enabled')) {
      collection.fields.removeByName('sla_enabled')
    }
    app.save(collection)
  },
)
