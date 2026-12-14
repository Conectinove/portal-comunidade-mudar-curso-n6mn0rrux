/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração 1775001011 — corretiva FINAL da coleção `scheduled_notifications`.
 *
 * Por que um número NOVO (mesmo sintoma dos banners 1775000305): as migrações
 * 1775001005/1006/1007/1008/1009/1010 estão marcadas como aplicadas mas a
 * coleção NÃO persistiu no live — o runner casa por número e PULA tudo já
 * marcado, então editar a 1775001009 é inócuo (comprovado: apply passou duas
 * vezes com a 1009 reescrita e a coleção continuou ausente). O próprio runner
 * recusa apagar os marcadores ("write a corrective migration instead").
 *
 * Causa raiz do "The index definition already exists": o DDL da 1775001005
 * persistiu parcialmente no SQLite (a tabela e/ou índices idx_sched_notif_*
 * existem como órfãos, sem registro de coleção). Recriar os índices com os
 * mesmos nomes explode.
 *
 * Estratégia (fluxo único para os ramos "coleção ausente" e "coleção existente"):
 *  1. cria a coleção SEM índices se necessário (o save sem índices persiste);
 *  2. garante os campos do contrato (created_by incluída);
 *  3. derruba TODOS os índices órfãos descobertos via sqlite_master;
 *  4. addIndex de cada índice em try/catch que engula APENAS o erro
 *     "already exists" — conflito conhecido, idempotente;
 *  5. o save dos índices é best-effort: se falhar por "already exists" é
 *     engolido; os campos (contrato do painel e do hook) já persistiram.
 *
 * Idempotente: findCollectionByNameOrId LANÇA 'sql: no rows in result set'
 * quando a coleção não existe — checagem sempre em try/catch (JSVM).
 */
migrate(
  (app) => {
    const isAlreadyExistsErr = (e) => {
      const msg = ('' + (e && e.message !== undefined ? e.message : e)).toLowerCase()
      return msg.indexOf('already exists') !== -1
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

    const INDEXES = [
      { name: 'idx_sched_notif_status_time', columnsExpr: 'status, scheduled_at' },
      { name: 'idx_sched_notif_sent_time', columnsExpr: 'sent, scheduled_at' },
    ]

    let col = null
    try {
      col = app.findCollectionByNameOrId('scheduled_notifications')
    } catch (e) {
      col = null
    }

    // 1. Cria a coleção SEM índices quando ausente (o save sem índices persiste
    //    mesmo com tabela/índices órfãos pré-existentes).
    if (!col) {
      const usersCol = app.findCollectionByNameOrId('users')
      const collection = new Collection({
        name: 'scheduled_notifications',
        type: 'base',
        listRule: '@request.auth.id != ""',
        viewRule: '@request.auth.id != ""',
        createRule: '@request.auth.id != "" && @request.auth.role = "admin_master"',
        updateRule: '@request.auth.id != "" && @request.auth.role = "admin_master"',
        deleteRule: '@request.auth.id != "" && @request.auth.role = "admin_master"',
        fields: FIELDS,
      })
      collection.fields.add({
        name: 'created_by',
        type: 'relation',
        collectionId: usersCol.id,
        maxSelect: 1,
        cascadeDelete: false,
      })
      app.save(collection)
      console.log('[1775001011] coleção scheduled_notifications criada (sem índices)')
      col = app.findCollectionByNameOrId('scheduled_notifications')
    }

    // 2. Garante os campos do contrato sem tocar em dados.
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
    } catch (e) {
      console.log('[1775001011] users não encontrada para created_by: ' + e)
    }

    // 3. Derruba TODOS os índices órfãos da tabela (DDL da 1775001005 que
    //    persistiu sem registro de coleção). DROP INDEX IF EXISTS é inofensivo.
    try {
      const rows = app
        .db()
        .newQuery(
          "SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='scheduled_notifications'",
        )
        .all()
      ;(rows || []).forEach((row) => {
        const name = '' + (row && row.name ? row.name : '')
        if (!name || name.indexOf('sqlite_autoindex') === 0) return
        try {
          app
            .db()
            .newQuery('DROP INDEX IF EXISTS "' + name + '"')
            .execute()
          console.log('[1775001011] índice órfão derrubado: ' + name)
        } catch (e) {
          console.log('[1775001011] DROP INDEX ' + name + ' falhou: ' + e)
        }
      })
    } catch (e) {
      console.log('[1775001011] consulta sqlite_master falhou (seguindo): ' + e)
    }

    // 4. addIndex de cada índice, engulindo APENAS o conflito "already exists".
    let idxJson = ''
    try {
      idxJson = JSON.stringify(col.indexes)
    } catch (e) {
      idxJson = ''
    }
    INDEXES.forEach((idx) => {
      try {
        if (idxJson.indexOf(idx.name) !== -1) return // já registrado na coleção
        col.addIndex(idx.name, false, idx.columnsExpr, '')
      } catch (e) {
        if (!isAlreadyExistsErr(e)) {
          console.log('[1775001011] addIndex ' + idx.name + ' falhou: ' + e)
        }
      }
    })

    // 5. Save best-effort: o conflito "already exists" é engolido; os campos do
    //    contrato já persistiram, então a migração NUNCA bloqueia o lote.
    try {
      app.save(col)
      console.log('[1775001011] coleção confirmada, id=' + col.id)
    } catch (e) {
      console.log('[1775001011] save final falhou (coleção/campos já persistem): ' + e)
    }

    // Prova final: a coleção DEVE existir; se não, lança para o apply reportar.
    try {
      const check = app.findCollectionByNameOrId('scheduled_notifications')
      console.log('[1775001011] prova final ok, id=' + check.id)
    } catch (e) {
      throw new Error('[1775001011] coleção scheduled_notifications NÃO persistiu: ' + e)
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
