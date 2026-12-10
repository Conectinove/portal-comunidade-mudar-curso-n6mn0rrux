/// <reference path="../pb_data/types.d.ts" />
/**
 * Frente 2 — Coleção `study_group_meetings`: encontros agendados de grupos de estudo.
 *
 * Campos: group (relation groups), title, scheduled_at (date), description,
 * location (texto livre ou link de chamada), created_by (relation users).
 *
 * O chat da UI mescla as coleções `groups` e `study_groups`; os encontros
 * ficam ancorados em `groups` (coleção em que as mensagens do chat já vivem).
 *
 * Idempotente: findCollectionByNameOrId LANÇA 'sql: no rows in result set'
 * quando a coleção não existe — a checagem é sempre em try/catch (JSVM).
 */
migrate(
  (app) => {
    let existing = null
    try {
      existing = app.findCollectionByNameOrId('study_group_meetings')
    } catch (e) {
      existing = null
    }

    const groupCollectionId = app.findCollectionByNameOrId('groups').id
    const usersCollectionId = '_pb_users_auth_'

    const fields = [
      {
        name: 'group',
        type: 'relation',
        required: true,
        collectionId: groupCollectionId,
        maxSelect: 1,
        cascadeDelete: true,
      },
      { name: 'title', type: 'text', required: true, min: 2, max: 200, presentable: true },
      { name: 'scheduled_at', type: 'date', required: true },
      { name: 'description', type: 'text', max: 1000 },
      { name: 'location', type: 'text', max: 500 },
      { name: 'created_by', type: 'relation', collectionId: usersCollectionId, maxSelect: 1 },
      { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
      { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
    ]
    const indexes = [
      'CREATE INDEX idx_sgm_group ON study_group_meetings (group)',
      'CREATE INDEX idx_sgm_scheduled ON study_group_meetings (scheduled_at)',
    ]

    if (existing) {
      // Coleção já existe: garante campos/regras no contrato esperado.
      const ensureField = (field) => {
        try {
          existing.fields.getByName(field.name)
        } catch (e) {
          existing.fields.add(field)
        }
      }
      for (const field of fields) ensureField(field)
      existing.listRule =
        "@request.auth.id != '' && (group.members:each ?= @request.auth.id || group.owner = @request.auth.id || @request.auth.role = 'admin')"
      existing.viewRule =
        "@request.auth.id != '' && (group.members:each ?= @request.auth.id || group.owner = @request.auth.id || @request.auth.role = 'admin')"
      existing.createRule =
        "@request.auth.id != '' && (group.owner = @request.auth.id || @request.auth.role = 'admin')"
      existing.updateRule =
        "@request.auth.id != '' && (group.owner = @request.auth.id || created_by = @request.auth.id || @request.auth.role = 'admin')"
      existing.deleteRule =
        "@request.auth.id != '' && (group.owner = @request.auth.id || created_by = @request.auth.id || @request.auth.role = 'admin')"
      app.save(existing)
      return
    }

    const collection = new Collection({
      name: 'study_group_meetings',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (group.members:each ?= @request.auth.id || group.owner = @request.auth.id || @request.auth.role = 'admin')",
      viewRule:
        "@request.auth.id != '' && (group.members:each ?= @request.auth.id || group.owner = @request.auth.id || @request.auth.role = 'admin')",
      createRule:
        "@request.auth.id != '' && (group.owner = @request.auth.id || @request.auth.role = 'admin')",
      updateRule:
        "@request.auth.id != '' && (group.owner = @request.auth.id || created_by = @request.auth.id || @request.auth.role = 'admin')",
      deleteRule:
        "@request.auth.id != '' && (group.owner = @request.auth.id || created_by = @request.auth.id || @request.auth.role = 'admin')",
      fields,
      indexes,
    })
    app.save(collection)
  },
  (app) => {
    // Down: só remove a coleção se ainda estiver vazia (nunca apagar dados reais).
    try {
      const collection = app.findCollectionByNameOrId('study_group_meetings')
      const hasRecords =
        app.findRecordsByFilter('study_group_meetings', 'id != ""', '-created', 1, 0).length > 0
      if (!hasRecords) {
        app.delete(collection)
      }
    } catch (e) {
      // coleção inexistente — no-op
    }
  },
)
