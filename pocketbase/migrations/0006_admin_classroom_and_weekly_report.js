migrate(
  (app) => {
    // 1. Atualizar users com campo 'role' (admin | member), default para member
    const users = app.findCollectionByNameOrId('users')
    if (!users.fields.getByName('role')) {
      users.fields.add(
        new SelectField({
          name: 'role',
          required: false,
          values: ['admin', 'member'],
          maxSelect: 1,
        }),
      )
      app.save(users)
    }

    // Definir conta demo ronaldoconectinove@gmail.com como admin
    try {
      const adminRecord = app.findAuthRecordByEmail('users', 'ronaldoconectinove@gmail.com')
      adminRecord.set('role', 'admin')
      app.save(adminRecord)
    } catch (_) {
      console.log(
        'Usuário demo ronaldoconectinove@gmail.com ainda não cadastrado para atribuição de admin.',
      )
    }

    // 2. Atualizar user_settings com 'notify_weekly_report'
    const userSettings = app.findCollectionByNameOrId('user_settings')
    if (!userSettings.fields.getByName('notify_weekly_report')) {
      userSettings.fields.add(
        new BoolField({
          name: 'notify_weekly_report',
          required: false,
        }),
      )
      app.save(userSettings)
    }

    // 3. Atualizar classroom_lessons: adicionar campos de upload de vídeo e PDF
    const classroomLessons = app.findCollectionByNameOrId('classroom_lessons')
    if (!classroomLessons.fields.getByName('video_file')) {
      classroomLessons.fields.add(
        new FileField({
          name: 'video_file',
          maxSelect: 1,
          maxSize: 209715200, // 200MB
          mimeTypes: ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'],
        }),
      )
    }
    if (!classroomLessons.fields.getByName('pdf_file')) {
      classroomLessons.fields.add(
        new FileField({
          name: 'pdf_file',
          maxSelect: 1,
          maxSize: 52428800, // 50MB
          mimeTypes: ['application/pdf'],
        }),
      )
    }

    // Regras de RLS: membros autenticados leem, somente administradores podem criar, editar e excluir
    classroomLessons.listRule = "@request.auth.id != ''"
    classroomLessons.viewRule = "@request.auth.id != ''"
    classroomLessons.createRule = "@request.auth.id != '' && @request.auth.role = 'admin'"
    classroomLessons.updateRule = "@request.auth.id != '' && @request.auth.role = 'admin'"
    classroomLessons.deleteRule = "@request.auth.id != '' && @request.auth.role = 'admin'"

    app.save(classroomLessons)
  },
  (app) => {
    try {
      const classroomLessons = app.findCollectionByNameOrId('classroom_lessons')
      if (classroomLessons.fields.getByName('video_file')) {
        classroomLessons.fields.removeByName('video_file')
      }
      if (classroomLessons.fields.getByName('pdf_file')) {
        classroomLessons.fields.removeByName('pdf_file')
      }
      classroomLessons.createRule = null
      classroomLessons.updateRule = null
      classroomLessons.deleteRule = null
      app.save(classroomLessons)
    } catch (_) {}

    try {
      const userSettings = app.findCollectionByNameOrId('user_settings')
      if (userSettings.fields.getByName('notify_weekly_report')) {
        userSettings.fields.removeByName('notify_weekly_report')
      }
      app.save(userSettings)
    } catch (_) {}

    try {
      const users = app.findCollectionByNameOrId('users')
      if (users.fields.getByName('role')) {
        users.fields.removeByName('role')
      }
      app.save(users)
    } catch (_) {}
  },
)
