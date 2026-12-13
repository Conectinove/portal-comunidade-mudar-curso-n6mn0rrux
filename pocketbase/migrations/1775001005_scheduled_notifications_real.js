/// <reference path="../pb_data/types.d.ts" />
/**
 * Criação REAL da coleção `scheduled_notifications` (padrão banners 1775000305).
 *
 * As migrações 1775001001 e 1775001004 estão marcadas como aplicadas, mas a
 * coleção não persistiu (marcador stale — mesmo sintoma dos banners: o runner
 * casa por número e PULA tudo já marcado, então editar/recriar aqueles arquivos
 * é inócuo). A correção é um número de migração NOVO, idempotente.
 *
 * Campos no contrato do hook pocketbase/hooks/scheduled_notifications.js e do
 * painel src/components/admin/NotificacoesAgendadasPanel.tsx.
 */
migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('scheduled_notifications')
    } catch (e) {
      col = null
    }

    if (!col) {
      const usersCol = app.findCollectionByNameOrId('users')
      col = new Collection({
        name: 'scheduled_notifications',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        updateRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
        fields: [
          { name: 'title', type: 'text', required: true, presentable: true },
          { name: 'message', type: 'text' },
          { name: 'scheduled_at', type: 'date', required: true },
          { name: 'sent', type: 'bool' },
          { name: 'sent_at', type: 'date' },
          {
            name: 'status',
            type: 'select',
            maxSelect: 1,
            values: ['scheduled', 'sent', 'error', 'cancelled'],
          },
          { name: 'error', type: 'text' },
          { name: 'audience', type: 'select', maxSelect: 1, values: ['all', 'admins'] },
          { name: 'email_enabled', type: 'bool' },
          {
            name: 'created_by',
            type: 'relation',
            collectionId: usersCol.id,
            maxSelect: 1,
            cascadeDelete: false,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_sched_notif_sent_at ON scheduled_notifications (sent, scheduled_at)',
        ],
      })
      app.save(col)
      return
    }

    // Coleção já existe: garante os campos do contrato (idempotente).
    const ensureField = (field) => {
      try {
        col.fields.getByName(field.name)
      } catch (e) {
        col.fields.add(field)
      }
    }
    ensureField({ name: 'title', type: 'text', required: true, presentable: true })
    ensureField({ name: 'message', type: 'text' })
    ensureField({ name: 'scheduled_at', type: 'date', required: true })
    ensureField({ name: 'sent', type: 'bool' })
    ensureField({ name: 'sent_at', type: 'date' })
    ensureField({
      name: 'status',
      type: 'select',
      maxSelect: 1,
      values: ['scheduled', 'sent', 'error', 'cancelled'],
    })
    ensureField({ name: 'error', type: 'text' })
    ensureField({ name: 'audience', type: 'select', maxSelect: 1, values: ['all', 'admins'] })
    ensureField({ name: 'email_enabled', type: 'bool' })
    ensureField({ name: 'created', type: 'autodate', onCreate: true, onUpdate: false })
    ensureField({ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true })
    try {
      const usersCol = app.findCollectionByNameOrId('users')
      ensureField({
        name: 'created_by',
        type: 'relation',
        collectionId: usersCol.id,
        maxSelect: 1,
        cascadeDelete: false,
      })
    } catch (e) {}
    app.save(col)
  },
  (app) => {
    // Down: só remove a coleção se ainda estiver vazia (nunca apagar dados reais).
    try {
      const col = app.findCollectionByNameOrId('scheduled_notifications')
      const hasRecords =
        app.findRecordsByFilter('scheduled_notifications', 'id != ""', '-created', 1, 0).length > 0
      if (!hasRecords) {
        app.delete(col)
      }
    } catch (e) {
      // coleção não existe — nada a fazer
    }
  },
)
