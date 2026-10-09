migrate(
  (app) => {
    const users = app.findCollectionByNameOrId('users')
    const roleField = users.fields.getByName('role')

    // Atualiza os valores do SelectField para incluir os 6 novos papéis + retrocompatibilidade
    if (roleField) {
      roleField.values = [
        'visitante',
        'estudante',
        'estudante_premium',
        'professor',
        'vendedor',
        'admin_master',
        // mantidos temporariamente para garantir migração sem falha de validação:
        'admin',
        'member',
      ]
      app.save(users)
    }

    // 1. Converter usuários com 'admin' para 'admin_master'
    app
      .db()
      .newQuery(`
      UPDATE users
      SET role = 'admin_master'
      WHERE role = 'admin' OR email = 'ronaldoconectinove@gmail.com'
    `)
      .execute()

    // 2. Converter usuários com 'member' ou vazios/nulos para 'estudante'
    app
      .db()
      .newQuery(`
      UPDATE users
      SET role = 'estudante'
      WHERE role = 'member' OR role = '' OR role IS NULL
    `)
      .execute()

    // 3. Garantir admin master para conta principal
    try {
      const adminRecord = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
      adminRecord.set('role', 'admin_master')
      app.save(adminRecord)
    } catch (_) {}

    // 4. Refinar os valores finais permitidos do SelectField (removendo os legados)
    const refreshedUsers = app.findCollectionByNameOrId('users')
    const finalRoleField = refreshedUsers.fields.getByName('role')
    if (finalRoleField) {
      finalRoleField.values = [
        'visitante',
        'estudante',
        'estudante_premium',
        'professor',
        'vendedor',
        'admin_master',
      ]
      finalRoleField.maxSelect = 1
    }

    // 5. Atualizar regra de update de users para permitir que admin_master (ou admin legado) atualize
    refreshedUsers.updateRule =
      "@request.auth.id != '' && (id = @request.auth.id || @request.auth.role = 'admin_master' || @request.auth.role = 'admin')"

    app.save(refreshedUsers)

    // 6. Atualizar coleções com create/update/delete que exigiam role = 'admin' para aceitar admin_master e professor onde aplicável
    const collectionsToUpdate = [
      'classroom_lessons',
      'rewards',
      'quizzes',
      'quiz_questions',
      'quiz_schedules',
      'study_materials',
      'courses',
      'course_classes',
      'class_lessons',
      'course_modules',
    ]

    collectionsToUpdate.forEach((name) => {
      try {
        const col = app.findCollectionByNameOrId(name)
        if (col.createRule && col.createRule.includes("@request.auth.role = 'admin'")) {
          col.createRule = col.createRule.replace(
            "@request.auth.role = 'admin'",
            "(@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')",
          )
        }
        if (col.updateRule && col.updateRule.includes("@request.auth.role = 'admin'")) {
          col.updateRule = col.updateRule.replace(
            "@request.auth.role = 'admin'",
            "(@request.auth.role = 'admin_master' || @request.auth.role = 'admin' || @request.auth.role = 'professor')",
          )
        }
        if (col.deleteRule && col.deleteRule.includes("@request.auth.role = 'admin'")) {
          col.deleteRule = col.deleteRule.replace(
            "@request.auth.role = 'admin'",
            "(@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
          )
        }
        app.save(col)
      } catch (_) {}
    })

    // Redemptions: admin_master
    try {
      const red = app.findCollectionByNameOrId('redemptions')
      if (red.updateRule && red.updateRule.includes("@request.auth.role = 'admin'")) {
        red.updateRule = red.updateRule.replace(
          "@request.auth.role = 'admin'",
          "(@request.auth.role = 'admin_master' || @request.auth.role = 'admin')",
        )
        app.save(red)
      }
    } catch (_) {}
  },
  (app) => {
    // Reverter valores
    const users = app.findCollectionByNameOrId('users')
    const roleField = users.fields.getByName('role')
    if (roleField) {
      roleField.values = ['admin', 'member']
      app.save(users)
    }

    app
      .db()
      .newQuery(`
      UPDATE users
      SET role = 'admin'
      WHERE role = 'admin_master'
    `)
      .execute()

    app
      .db()
      .newQuery(`
      UPDATE users
      SET role = 'member'
      WHERE role != 'admin'
    `)
      .execute()
  },
)
