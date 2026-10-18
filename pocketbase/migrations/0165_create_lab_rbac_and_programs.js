// pocketbase/migrations/0165_create_lab_rbac_and_programs.js
migrate(
  (app) => {
    // 1. Coleção lab_rbac_roles
    if (!app.hasTable('lab_rbac_roles')) {
      const rbacCol = new Collection({
        name: 'lab_rbac_roles',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        fields: [
          { name: 'role', type: 'text', required: true },
          { name: 'label', type: 'text', required: true },
          { name: 'permissions', type: 'json' },
          { name: 'order', type: 'number' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_lab_rbac_role ON lab_rbac_roles (role)'],
      })
      app.save(rbacCol)
    }

    // 2. Seed inicial da Matriz RBAC
    const rbacCollection = app.findCollectionByNameOrId('lab_rbac_roles')
    const seedRoles = [
      { role: 'admin_master', label: 'Admin Master', permissions: ['all'], order: 1 },
      {
        role: 'admin',
        label: 'Administrador',
        permissions: ['edit_config', 'view_logs', 'publish'],
        order: 2,
      },
      {
        role: 'instructor',
        label: 'Professor / Instrutor',
        permissions: ['view_pedagogico', 'edit_pedagogico'],
        order: 3,
      },
      {
        role: 'pedagogico',
        label: 'Coordenação Pedagógica',
        permissions: ['edit_ementa', 'edit_criterios'],
        order: 4,
      },
      { role: 'student', label: 'Aluno', permissions: ['run_lab', 'view_ranking'], order: 5 },
      { role: 'visitor', label: 'Visitante', permissions: ['preview_only'], order: 6 },
    ]

    for (const r of seedRoles) {
      try {
        app.findFirstRecordByData('lab_rbac_roles', 'role', r.role)
      } catch (_) {
        const record = new Record(rbacCollection)
        record.set('role', r.role)
        record.set('label', r.label)
        record.set('permissions', r.permissions)
        record.set('order', r.order)
        app.save(record)
      }
    }

    // 3. Coleção lab_programs
    if (!app.hasTable('lab_programs')) {
      const programsCol = new Collection({
        name: 'lab_programs',
        type: 'base',
        listRule: '',
        viewRule: '',
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        fields: [
          { name: 'lab_slug', type: 'text', required: true },
          { name: 'name', type: 'text', required: true },
          { name: 'total_modules', type: 'number' },
          { name: 'lessons_count', type: 'number' },
          { name: 'active', type: 'bool' },
          { name: 'order', type: 'number' },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE INDEX idx_lab_programs_slug ON lab_programs (lab_slug)'],
      })
      app.save(programsCol)
    }

    // 4. Seed inicial dos Programas do Lab
    const programsCollection = app.findCollectionByNameOrId('lab_programs')
    const seedPrograms = [
      {
        lab_slug: 'digitacao',
        name: 'Digitação Básica: Linha Guia',
        total_modules: 4,
        lessons_count: 16,
        active: true,
        order: 1,
      },
      {
        lab_slug: 'digitacao',
        name: 'Linha Superior e Inferior',
        total_modules: 4,
        lessons_count: 16,
        active: true,
        order: 2,
      },
      {
        lab_slug: 'digitacao',
        name: 'Números e Símbolos ABNT2',
        total_modules: 3,
        lessons_count: 12,
        active: true,
        order: 3,
      },
      {
        lab_slug: 'digitacao',
        name: 'Aceleração & Resistência Profissional',
        total_modules: 5,
        lessons_count: 20,
        active: true,
        order: 4,
      },
    ]

    for (const p of seedPrograms) {
      try {
        app.findFirstRecordByFilter(
          'lab_programs',
          "lab_slug = '" + p.lab_slug + "' && name = '" + p.name.replace(/'/g, "''") + "'",
        )
      } catch (_) {
        const record = new Record(programsCollection)
        record.set('lab_slug', p.lab_slug)
        record.set('name', p.name)
        record.set('total_modules', p.total_modules)
        record.set('lessons_count', p.lessons_count)
        record.set('active', p.active)
        record.set('order', p.order)
        app.save(record)
      }
    }
  },
  (app) => {
    try {
      const programsCol = app.findCollectionByNameOrId('lab_programs')
      app.delete(programsCol)
    } catch (_) {}
    try {
      const rbacCol = app.findCollectionByNameOrId('lab_rbac_roles')
      app.delete(rbacCol)
    } catch (_) {}
  },
)
