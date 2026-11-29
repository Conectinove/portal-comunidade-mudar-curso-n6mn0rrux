/**
 * 1775000012 — Portal templates compartilhados + sort_order do catálogo.
 *
 * 1. Garante a coleção `ctlabs_portal_templates` (galeria única de modelos de
 *    layout sincronizada via backend) com o campo novo `scope` — valores
 *    válidos: ctlabs | typing-lab | lab-aulas | shared (default 'ctlabs') —
 *    e índice (scope, is_public).
 * 2. Garante a coluna opcional `sort_order` (number) em `courses` para o
 *    reorder do catálogo (drag-and-drop no painel admin).
 *
 * Regras: herdam o padrão existente (owner/admin/master — writes admin-only
 * via isMasterAdmin no cliente; leitura para autenticados). Nenhuma policy
 * nova de outras coleções.
 *
 * Idempotente: try/catch em findCollectionByNameOrId (lança 'sql: no rows in
 * result set' quando a coleção não existe) e verificação campo a campo.
 */
migrate(
  (app) => {
    // ---------- 1. ctlabs_portal_templates ----------
    let templates = null
    try {
      templates = app.findCollectionByNameOrId('ctlabs_portal_templates')
    } catch {
      templates = null
    }

    if (!templates) {
      templates = new Collection({
        name: 'ctlabs_portal_templates',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != ""',
        updateRule: '@request.auth.id != ""',
        deleteRule: '@request.auth.id != ""',
        fields: [
          { name: 'name', type: 'text', required: true },
          {
            name: 'scope',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['ctlabs', 'typing-lab', 'lab-aulas', 'shared'],
          },
          { name: 'is_public', type: 'bool' },
          { name: 'config', type: 'json' },
        ],
      })
      app.save(templates)
    } else {
      // Garante o campo scope (idempotente) em bases onde a coleção já existe.
      if (!templates.fields.getByName('scope')) {
        templates.fields.add(
          new Field({
            name: 'scope',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['ctlabs', 'typing-lab', 'lab-aulas', 'shared'],
          }),
        )
      }
      if (!templates.fields.getByName('is_public')) {
        templates.fields.add(new Field({ name: 'is_public', type: 'bool' }))
      }
      if (!templates.fields.getByName('config')) {
        templates.fields.add(new Field({ name: 'config', type: 'json' }))
      }
      app.save(templates)
    }

    // Recarrega e garante o índice (scope, is_public) — idempotente.
    try {
      const t = app.findCollectionByNameOrId('ctlabs_portal_templates')
      const hasIndex = (t.indexes || []).some((idx) => idx.includes('idx_portal_templates_scope'))
      if (!hasIndex) {
        t.indexes = [
          ...(t.indexes || []),
          'CREATE INDEX IF NOT EXISTS idx_portal_templates_scope ON ctlabs_portal_templates (scope, is_public)',
        ]
        app.save(t)
      }
    } catch {
      /* coleção ainda não disponível — não deve acontecer após o save acima */
    }

    // ---------- 2. courses.sort_order ----------
    let courses = null
    try {
      courses = app.findCollectionByNameOrId('courses')
    } catch {
      courses = null
    }
    if (courses && !courses.fields.getByName('sort_order')) {
      courses.fields.add(new Field({ name: 'sort_order', type: 'number', onlyInt: true }))
      app.save(courses)
    }
  },
  (app) => {
    // down: reverter o que for seguro (remover índice e campos opcionais).
    try {
      const t = app.findCollectionByNameOrId('ctlabs_portal_templates')
      t.indexes = (t.indexes || []).filter((idx) => !idx.includes('idx_portal_templates_scope'))
      app.save(t)
    } catch {
      /* noop */
    }
    try {
      const c = app.findCollectionByNameOrId('courses')
      if (c.fields.getByName('sort_order')) {
        c.fields.removeByName('sort_order')
        app.save(c)
      }
    } catch {
      /* noop */
    }
  },
)
