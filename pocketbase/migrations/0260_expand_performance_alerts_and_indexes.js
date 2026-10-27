/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Expandir valores de alert_type na coleção performance_alerts
    try {
      const paCol = app.findCollectionByNameOrId('performance_alerts')
      if (paCol) {
        const alertTypeField = paCol.fields.getByName('alert_type')
        if (alertTypeField) {
          const currentValues = Array.isArray(alertTypeField.values) ? alertTypeField.values : []
          const extraAlertTypes = [
            'presenca_turma_baixa',
            'feed_sem_posts_7d',
            'pico_evasao_semanal',
            'receita_semanal_zerada',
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
      console.warn('Aviso ao atualizar alert_type em performance_alerts:', e)
    }

    // 2. Criar índices para acelerar consultas críticas (idempotente)
    const indexQueries = [
      'CREATE INDEX IF NOT EXISTS idx_engagement_events_user_created ON engagement_events (user, created DESC)',
      'CREATE INDEX IF NOT EXISTS idx_attendance_records_date_class ON attendance_records (date, class)',
      'CREATE INDEX IF NOT EXISTS idx_course_payments_created_status ON course_payments (created DESC, status)',
      'CREATE INDEX IF NOT EXISTS idx_crm_leads_status_created ON crm_leads (status, created DESC)',
      'CREATE INDEX IF NOT EXISTS idx_notifications_user_created ON notifications (user, created DESC)',
    ]

    for (const sql of indexQueries) {
      try {
        app.db().newQuery(sql).execute()
      } catch (err) {
        console.warn('Aviso ao aplicar índice (' + sql + '):', err)
      }
    }
  },
  (app) => {
    // Rollback sem perda de dados
  },
)
