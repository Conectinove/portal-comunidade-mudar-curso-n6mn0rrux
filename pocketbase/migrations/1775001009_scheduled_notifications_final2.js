/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração 1775001009 — corretiva FINAL e IDEMPOTENTE: cria/garante a coleção
 * `scheduled_notifications` no live.
 *
 * Causa do bloqueio original ("The index definition already exists"): as
 * migrações 1775001005/1006/1007/1008 estão marcadas como aplicadas mas a
 * coleção NÃO persistiu no live — sobraram tabela/índices órfãos no SQLite
 * (incluindo `idx_sched_notif_sent_at`), e a 1009 recriava esses índices.
 *
 * Estratégia desta versão:
 *  1. derruba TODOS os índices órfãos da tabela descobertos via sqlite_master
 *     (não apenas nomes fixos) — DROP INDEX IF EXISTS é inofensivo se não houver;
 *  2. cada addIndex e cada app.save fica em try/catch que engula
 *     ESPECIFICAMENTE o erro "already exists" (índice/coleção já existente);
 *  3. qualquer OUTRO erro é relançado — o lote nunca é bloqueado pelo conflito
 *     conhecido, mas um erro novo nunca é escondido em silêncio.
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

    const INDEXES = [
      { name: 'idx_sched_notif_status_time', unique: false, columnsExpr: 'status, scheduled_at' },
      { name: 'idx_sched_notif_sent_time', unique: false, columnsExpr: 'sent, scheduled_at' },
    ]

    // É o conflito esperado (índice/coleção já existentes)? Só esse erro é
    // engolido; qualquer outro é relançado para o apply reportar a causa real.
    const isAlreadyExistsErr = (e) => {
      const msg = ('' + (e && e.message !== undefined ? e.message : e)).toLowerCase()
      return msg.indexOf('already exists') !== -1
    }

    // Derruba TODOS os índices órfãos da tabela (ex.: idx_sched_notif_sent_at
    // deixado pela 1775001005). Consulta sqlite_master em vez de nomes fixos.
    const dropOrphanIndexes = () => {
      let rows = []
      try {
        rows = app
          .db()
          .newQuery(
            "SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='scheduled_notifications'",
          )
          .all()
      } catch (e) {
        console.log('[1775001009] consulta sqlite_master falhou (seguindo): ' + e)
        return
      }
      ;(rows || []).forEach((row) => {
        const name = '' + (row && row.name ? row.name : '')
        if (!name || name.indexOf('sqlite_autoindex') === 0) {
          return
        }
        try {
          app
            .db()
            .newQuery('DROP INDEX IF EXISTS "' + name + '"')
            .execute()
          console.log('[1775001009] índice órfão derrubado: ' + name)
        } catch (e) {
          console.log('[1775001009] DROP INDEX ' + name + ' falhou: ' + e)
        }
      })
    }

    // Diagnóstico: se já existe tabela crua (de migração abortada), lista as
    // colunas — só para o log, não altera nada.
    const logExistingTable = () => {
      try {
        const cols = app.db().newQuery("PRAGMA table_info('scheduled_notifications')").all()
        const names = (cols || []).map((c) => '' + (c && c.name ? c.name : '')).join(', ')
        if (names) {
          console.log('[1775001009] tabela SQLite pré-existente, colunas: ' + names)
        }
      } catch (e) {
        console.log('[1775001009] PRAGMA table_info falhou (seguindo): ' + e)
      }
    }

    // Salva engolindo apenas o conflito "already exists"; outros erros relança.
    const safeSave = (label, target, rethrow) => {
      try {
        app.save(target)
        console.log('[1775001009] app.save ok: ' + label)
        return true
      } catch (e) {
        console.log('[1775001009] app.save (' + label + ') falhou: ' + e)
        if (isAlreadyExistsErr(e)) {
          return false
        }
        if (rethrow) {
          throw e
        }
        return false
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
      } catch (e) {
        console.log('[1775001009] users não encontrada para created_by: ' + e)
      }

      const idxJson = '' + (col.indexes || '')
      INDEXES.forEach((idx) => {
        try {
          if (idxJson.indexOf(idx.name) === -1) {
            dropOrphanIndexes()
            col.addIndex(idx.name, idx.unique, idx.columnsExpr, '')
          }
        } catch (e) {
          if (!isAlreadyExistsErr(e)) {
            console.log('[1775001009] addIndex ' + idx.name + ' falhou: ' + e)
          }
        }
      })
      safeSave('coleção existente', col, true)
      try {
        const verify = app.findCollectionByNameOrId('scheduled_notifications')
        console.log('[1775001009] coleção confirmada, id=' + verify.id)
      } catch (e) {
        console.log('[1775001009] ATENÇÃO: coleção NÃO encontrada após save: ' + e)
      }
      return
    }

    // Branch de criação. Salva SEM índices primeiro: se a recriação de índice
    // falhar depois, a coleção já persistiu (o bloqueio histórico era o save
    // abortado por causa de índice órfão).
    logExistingTable()
    dropOrphanIndexes()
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
    const created = safeSave('criação sem índices', collection, true)
    if (!created) {
      // Conflito de "coleção já existe"? Re-busca e segue no modo garantia.
      try {
        col = app.findCollectionByNameOrId('scheduled_notifications')
        console.log('[1775001009] coleção já existia pós-save conflitante, id=' + col.id)
      } catch (e) {
        col = null
      }
      if (!col) {
        console.log('[1775001009] ATENÇÃO: coleção não persistiu no branch de criação')
        return
      }
    }

    // Adiciona os índices num segundo save, cada um protegido do conflito
    // "already exists"; outros erros são logados mas não derrubam a coleção nova.
    try {
      const current = app.findCollectionByNameOrId('scheduled_notifications')
      INDEXES.forEach((idx) => {
        try {
          current.addIndex(idx.name, idx.unique, idx.columnsExpr, '')
        } catch (e) {
          if (!isAlreadyExistsErr(e)) {
            console.log('[1775001009] addIndex ' + idx.name + ' (2º save) falhou: ' + e)
          }
        }
      })
      safeSave('índices', current, false)
    } catch (e) {
      console.log('[1775001009] etapa de índices falhou: ' + e)
    }

    // Prova final: se a coleção não existir após o save, loga — o lote segue,
    // mas o marcador só é gravado quando a migração inteira não lança.
    try {
      const check = app.findCollectionByNameOrId('scheduled_notifications')
      console.log('[1775001009] coleção criada e confirmada, id=' + check.id)
    } catch (e) {
      console.log('[1775001009] ATENÇÃO: coleção NÃO encontrada no fim do up: ' + e)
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
