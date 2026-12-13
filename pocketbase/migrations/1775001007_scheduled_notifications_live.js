/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração 1775001007 — cria a coleção `scheduled_notifications` no live.
 *
 * 1775001005 está marcada como aplicada mas a coleção NÃO persistiu (marcador
 * stale, mesmo sintoma dos banners 1775000302→0307). E o smoke test 1775001006
 * gravou o marcador dele antes de falhar — portanto o número 1775001006 também
 * é pulado pelo runner. A correção é o próximo número livre: 1775001007.
 *
 * Idempotente: findCollectionByNameOrId LANÇA 'sql: no rows in result set'
 * quando a coleção não existe — checagem sempre em try/catch (JSVM).
 * Campos conforme o contrato do hook pocketbase/hooks/scheduled_notifications.js
 * e do painel src/components/admin/NotificacoesAgendadasPanel.tsx.
 */
migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('scheduled_notifications')
    } catch (e) {
      col = null
    }

    const FIELDS = [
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
      { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
      { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
    ]
    if (col) {
      // Coleção já existe: garante campos faltantes sem tocar em dados.
      FIELDS.forEach((field) => {
        try {
          col.fields.getByName(field.name)
        } catch (e) {
          col.fields.add(field)
        }
      })
      try {
        const usersCol = app.findCollectionByNameOrId('users')
        try {
          col.fields.getByName('created_by')
        } catch (e) {
          col.fields.add({
            name: 'created_by',
            type: 'relation',
            collectionId: usersCol.id,
            maxSelect: 1,
            cascadeDelete: false,
          })
        }
      } catch (e) {}
      // Garante os índices do contrato. col.indexes volta como STRING JSON
      // (array de CREATE INDEX) — detectar por containment; e o erro
      // "index definition already exists" é lançado no app.save, não no
      // addIndex, então o save também fica protegido (a 1775001005 já criou
      // estes índices no live antes do lote falhar).
      const idxJson = '' + (col.indexes || '')
      try {
        if (idxJson.indexOf('idx_sched_notif_status_time') === -1) {
          col.addIndex('idx_sched_notif_status_time', false, 'status, scheduled_at', '')
        }
        if (idxJson.indexOf('idx_sched_notif_sent_time') === -1) {
          col.addIndex('idx_sched_notif_sent_time', false, 'sent, scheduled_at', '')
        }
        app.save(col)
      } catch (e) {
        // índice já existe / nada a mudar — segue sem quebrar o lote
      }
      return
    }

    const usersCol = app.findCollectionByNameOrId('users')
    const collection = new Collection({
      name: 'scheduled_notifications',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
      updateRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
      deleteRule: "@request.auth.id != '' && @request.auth.role = 'admin_master'",
      fields: FIELDS,
    })
    collection.fields.add({
      name: 'created_by',
      type: 'relation',
      collectionId: usersCol.id,
      maxSelect: 1,
      cascadeDelete: false,
    })
    collection.addIndex('idx_sched_notif_status_time', false, 'status, scheduled_at', '')
    collection.addIndex('idx_sched_notif_sent_time', false, 'sent, scheduled_at', '')
    app.save(collection)
  },
  (app) => {
    // Down: não destrói dados — remove a coleção apenas se estiver vazia.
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
