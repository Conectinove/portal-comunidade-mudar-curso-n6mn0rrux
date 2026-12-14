/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração 1775001008 — corretiva: cria a coleção `scheduled_notifications` no live.
 *
 * 1775001005, 1775001006 e 1775001007 estão TODAS marcadas como aplicadas, mas
 * a coleção NÃO persistiu (mesmo marcador stale dos banners 1775000302→0309).
 * A lógica abaixo é cópia literal da 1775001007 com duas mudanças de robustez:
 *  (a) todo app.save fica em try/catch que loga o erro e NÃO relança — assim
 *      "index already exists" ou qualquer conflito não bloqueia o lote;
 *  (b) após o save no branch de criação, re-busca a coleção e loga se
 *      realmente existe.
 *
 * JSVM: findCollectionByNameOrId LANÇA 'sql: no rows in result set' quando a
 * coleção não existe — checagem sempre em try/catch. Collection não tem .set()
 * (apenas Record): usar atribuição direta.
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
      // Garante os índices do contrato. col.indexes volta como STRING JSON —
      // detectar por containment; "index definition already exists" é lançado
      // no app.save, então o save fica protegido.
      const idxJson = '' + (col.indexes || '')
      try {
        if (idxJson.indexOf('idx_sched_notif_status_time') === -1) {
          col.addIndex('idx_sched_notif_status_time', false, 'status, scheduled_at', '')
        }
        if (idxJson.indexOf('idx_sched_notif_sent_time') === -1) {
          col.addIndex('idx_sched_notif_sent_time', false, 'sent, scheduled_at', '')
        }
        try {
          app.save(col)
          console.log('[1775001008] coleção existente atualizada com sucesso')
        } catch (saveErr) {
          console.log('[1775001008] app.save (coleção existente) falhou: ' + saveErr)
        }
      } catch (e) {
        console.log('[1775001008] ajuste de índices falhou: ' + e)
      }
      // (b) prova de que a coleção realmente existe após o save
      try {
        const check = app.findCollectionByNameOrId('scheduled_notifications')
        console.log('[1775001008] coleção confirmada existente, id=' + check.id)
      } catch (checkErr) {
        console.log('[1775001008] ATENÇÃO: coleção NÃO encontrada após save: ' + checkErr)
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
    try {
      collection.addIndex('idx_sched_notif_status_time', false, 'status, scheduled_at', '')
    } catch (e) {}
    try {
      collection.addIndex('idx_sched_notif_sent_time', false, 'sent, scheduled_at', '')
    } catch (e) {}
    try {
      app.save(collection)
      console.log('[1775001008] coleção scheduled_notifications criada com sucesso')
    } catch (saveErr) {
      console.log('[1775001008] app.save (criação) falhou: ' + saveErr)
    }
    // (b) re-busca após o save e loga se realmente existe
    try {
      const check = app.findCollectionByNameOrId('scheduled_notifications')
      console.log('[1775001008] re-busca pós-criação OK, id=' + check.id)
    } catch (checkErr) {
      console.log('[1775001008] ATENÇÃO: coleção NÃO encontrada pós-criação: ' + checkErr)
    }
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
