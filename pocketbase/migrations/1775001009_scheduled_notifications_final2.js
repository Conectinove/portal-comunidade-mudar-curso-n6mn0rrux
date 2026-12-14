/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração 1775001009 — corretiva FINAL: cria a coleção `scheduled_notifications` no live.
 *
 * Histórico do marcador stale: 1775001005/1006/1007/1008 estão TODAS marcadas
 * como aplicadas mas a coleção NÃO persistiu. O apply da 1009 revelou o erro
 * real: "indexes: (2: The index definition already exists.)" — o save abortado
 * da 1775001005 deixou os índices idx_sched_notif_* ÓRFÃOS no SQLite (a tabela
 * e os índices existem; só falta o metadado da coleção em _collections).
 * Qualquer app.save que declare esses índices explode. Solução: DROP INDEX via
 * SQL cru (app.db()) antes do save — o PocketBase recria os índices declarados.
 *
 * JSVM: findCollectionByNameOrId LANÇA 'sql: no rows in result set' quando a
 * coleção não existe — checagem sempre em try/catch. Collection não tem .set()
 * (apenas Record): atribuição direta.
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

    // Derruba índices órfãos deixados pelo save abortado da 1775001005.
    // DROP INDEX IF EXISTS é inofensivo se a tabela/índice não existir.
    const dropOrphanIndexes = () => {
      try {
        app.db().newQuery('DROP INDEX IF EXISTS idx_sched_notif_status_time').execute()
        app.db().newQuery('DROP INDEX IF EXISTS idx_sched_notif_sent_time').execute()
        console.log('[1775001009] índices órfãos derrubados (ou nada a derrubar)')
      } catch (e) {
        console.log('[1775001009] DROP INDEX falhou: ' + e)
      }
    }

    if (col) {
      // Coleção já existe: garante campos e índices faltantes sem tocar em dados.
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
      const idxJson = '' + (col.indexes || '')
      if (idxJson.indexOf('idx_sched_notif_status_time') === -1) {
        dropOrphanIndexes()
        col.addIndex('idx_sched_notif_status_time', false, 'status, scheduled_at', '')
      }
      if (idxJson.indexOf('idx_sched_notif_sent_time') === -1) {
        dropOrphanIndexes()
        col.addIndex('idx_sched_notif_sent_time', false, 'sent, scheduled_at', '')
      }
      app.save(col)
      const verify = app.findCollectionByNameOrId('scheduled_notifications')
      console.log('[1775001009] coleção confirmada, id=' + verify.id)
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
    // Remove os índices órfãos ANTES do save — com eles presentes, o save
    // falha com "The index definition already exists" e a coleção nunca
    // persiste (foi exatamente o que travou 1005→1008).
    dropOrphanIndexes()
    app.save(collection)
    // Prova final: se a coleção não existir após o save, lança — o runner
    // registra o erro e o marcador da migração não é gravado como applied.
    const check = app.findCollectionByNameOrId('scheduled_notifications')
    console.log('[1775001009] coleção criada e confirmada, id=' + check.id)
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
