/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Expandir valores de event_type na coleção engagement_events
    try {
      const col = app.findCollectionByNameOrId('engagement_events')
      if (col) {
        const typeField = col.fields.getByName('event_type')
        if (typeField) {
          const currentValues = Array.isArray(typeField.values) ? typeField.values : []
          const newValues = [
            'lesson_progress_25',
            'lesson_progress_50',
            'lesson_progress_75',
            'lesson_watch_time',
          ]
          let modified = false
          for (const nv of newValues) {
            if (!currentValues.includes(nv)) {
              currentValues.push(nv)
              modified = true
            }
          }
          if (modified) {
            typeField.values = currentValues
            app.save(col)
          }
        }
      }
    } catch (e) {
      console.warn('Aviso ao atualizar engagement_events:', e)
    }

    // 2. Expandir valores de alert_type na coleção performance_alerts
    try {
      const paCol = app.findCollectionByNameOrId('performance_alerts')
      if (paCol) {
        const alertTypeField = paCol.fields.getByName('alert_type')
        if (alertTypeField) {
          const currentValues = Array.isArray(alertTypeField.values) ? alertTypeField.values : []
          const extraAlertTypes = [
            'ritmo_vendas_baixo',
            'checkout_abandonado_4h',
            'cupom_donna10_alto_uso',
          ]
          let modified = false
          for (const ev of extraAlertTypes) {
            if (!currentValues.includes(ev)) {
              currentValues.push(ev)
              modified = true
            }
          }
          if (modified) {
            alertTypeField.values = currentValues
            app.save(paCol)
          }
        }
      }
    } catch (e) {
      console.warn('Aviso ao atualizar performance_alerts:', e)
    }
  },
  (app) => {
    // rollback sem perda de dados
  },
)
