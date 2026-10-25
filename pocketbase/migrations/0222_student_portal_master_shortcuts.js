/// <reference path="../pb_data/types.d.ts" />

migrate((app) => {
  try {
    const settingsCol = app.findCollectionByNameOrId('app_settings')
    if (settingsCol) {
      let masterShortcutsRecord = null
      try {
        masterShortcutsRecord = app.findFirstRecordByFilter(
          'app_settings',
          "key = 'student_portal_master_shortcuts'",
        )
      } catch (_) {}

      if (!masterShortcutsRecord) {
        const initialShortcuts = [
          {
            id: 'sala-de-aula',
            title: 'Sala de Aula',
            path: '/aluno?tab=sala-do-aluno',
            icon: 'GraduationCap',
            color: '#7c3aed',
            isExternal: false,
            enabled: true,
            order: 1,
          },
          {
            id: 'trilhas',
            title: 'Trilhas',
            path: '/aluno?tab=trilhas',
            icon: 'Layers',
            color: '#ec4899',
            isExternal: false,
            enabled: true,
            order: 2,
          },
          {
            id: 'certificados',
            title: 'Certificados',
            path: '/aluno?tab=certificados',
            icon: 'Award',
            color: '#f59e0b',
            isExternal: false,
            enabled: true,
            order: 3,
          },
          {
            id: 'playbook',
            title: 'Playbook',
            path: '/aluno?tab=playbook',
            icon: 'BookOpen',
            color: '#10b981',
            isExternal: false,
            enabled: true,
            order: 4,
          },
          {
            id: 'comunidade',
            title: 'Comunidade',
            path: '/comunidade',
            icon: 'Users',
            color: '#3b82f6',
            isExternal: false,
            enabled: true,
            order: 5,
          },
          {
            id: 'typing-lab',
            title: 'Typing Lab',
            path: '/typing-lab',
            icon: 'Keyboard',
            color: '#8b5cf6',
            isExternal: false,
            enabled: true,
            order: 6,
          },
        ]

        const record = new Record(settingsCol)
        record.set('key', 'student_portal_master_shortcuts')
        record.set('value_text', JSON.stringify(initialShortcuts))
        record.set(
          'description',
          'Catálogo Mestre de atalhos do Portal do Aluno gerenciado pelo Admin Master',
        )
        app.save(record)
      }
    }

    // Garantir que a regra de update e view de student_shortcuts permita que admin_master leia e configure
    const studentShortcutsCol = app.findCollectionByNameOrId('student_shortcuts')
    if (studentShortcutsCol) {
      studentShortcutsCol.listRule =
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')"
      studentShortcutsCol.viewRule =
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')"
      studentShortcutsCol.updateRule =
        "@request.auth.id != '' && (user = @request.auth.id || @request.auth.role = 'admin_master')"
      app.save(studentShortcutsCol)
    }
  } catch (err) {
    console.log('[mig 0222] student_portal_master_shortcuts error:', err)
  }
})
