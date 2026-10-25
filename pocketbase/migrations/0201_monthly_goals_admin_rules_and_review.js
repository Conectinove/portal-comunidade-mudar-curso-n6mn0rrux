migrate(
  (app) => {
    // 1. Atualizar API rules e campos de monthly_goals para permitir gestão por admin/professor
    try {
      const monthlyGoalsCol = app.findCollectionByNameOrId('monthly_goals')
      if (monthlyGoalsCol) {
        // Expandir regras para permitir admin_master, admin e professor listarem e atualizarem
        monthlyGoalsCol.listRule =
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')"
        monthlyGoalsCol.viewRule =
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')"
        monthlyGoalsCol.updateRule =
          "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')"

        let changed = false
        if (!monthlyGoalsCol.fields.getByName('evidence_review_notes')) {
          monthlyGoalsCol.fields.add(
            new TextField({
              name: 'evidence_review_notes',
              required: false,
            }),
          )
          changed = true
        }
        if (!monthlyGoalsCol.fields.getByName('reviewed_by')) {
          monthlyGoalsCol.fields.add(
            new RelationField({
              name: 'reviewed_by',
              collectionId: '_pb_users_auth_',
              required: false,
              maxSelect: 1,
            }),
          )
          changed = true
        }
        if (!monthlyGoalsCol.fields.getByName('reviewed_at')) {
          monthlyGoalsCol.fields.add(
            new DateField({
              name: 'reviewed_at',
              required: false,
            }),
          )
          changed = true
        }
        if (!monthlyGoalsCol.fields.getByName('xp_reward')) {
          monthlyGoalsCol.fields.add(
            new NumberField({
              name: 'xp_reward',
              required: false,
            }),
          )
          changed = true
        }

        app.save(monthlyGoalsCol)
      }
    } catch (err) {
      console.log('Erro ao atualizar monthly_goals:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('monthly_goals')
      if (col) {
        col.listRule = "@request.auth.id != '' && user = @request.auth.id"
        col.viewRule = "@request.auth.id != '' && user = @request.auth.id"
        col.updateRule = "@request.auth.id != '' && user = @request.auth.id"
        app.save(col)
      }
    } catch (_) {}
  },
)
