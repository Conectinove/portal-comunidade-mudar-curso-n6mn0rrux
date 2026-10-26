/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    try {
      const existing = app.findCollectionByNameOrId('gamification_events')
      if (existing) return
    } catch (_) {}

    const usersCol = app.findCollectionByNameOrId('users')

    const col = new Collection({
      name: 'gamification_events',
      type: 'base',
      listRule:
        '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")',
      viewRule:
        '@request.auth.id != "" && (user = @request.auth.id || @request.auth.role = "admin" || @request.auth.role = "admin_master")',
      createRule: '@request.auth.id != ""',
      updateRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      deleteRule:
        '@request.auth.id != "" && (@request.auth.role = "admin" || @request.auth.role = "admin_master")',
      fields: [
        {
          name: 'user',
          type: 'relation',
          required: true,
          collectionId: usersCol.id,
          cascadeDelete: true,
          maxSelect: 1,
        },
        {
          name: 'tipo',
          type: 'select',
          required: true,
          values: [
            'aula_assistida',
            'simulado_concluido',
            'ofensiva_dia',
            'quiz_perfeito',
            'curso_concluido',
            'avaliacao_enviada',
            'post_publicado',
            'comentario',
            'login_dia',
          ],
        },
        { name: 'pontos', type: 'number', required: true },
        { name: 'metadata', type: 'json' },
        { name: 'dedup_key', type: 'text' }, // ex.: login_dia_userId_2026-10-26
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [],
    })
    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('gamification_events')
      if (col) app.delete(col)
    } catch (_) {}
  },
)
