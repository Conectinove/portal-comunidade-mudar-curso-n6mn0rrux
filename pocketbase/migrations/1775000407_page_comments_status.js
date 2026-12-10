/// <reference path="../pb_data/types.d.ts" />
// 1775000407 — status de moderação em page_comments ('aprovado' | 'oculto').
// Padrão do projeto: objeto plain em fields.add com values EXPLÍCITOS (o
// validador rejeita SelectField sem values); idempotente (ensure por campo);
// down no-op. Comentários existentes (status vazio) viram 'aprovado'.
migrate(
  (app) => {
    let comments = null
    try {
      comments = app.findCollectionByNameOrId('page_comments')
    } catch {
      comments = null
    }
    if (!comments) {
      console.error('[1775000407] page_comments não existe — rode a 1775000404 antes')
      return
    }

    let dirty = false
    try {
      comments.fields.getByName('status')
    } catch {
      comments.fields.add({
        name: 'status',
        type: 'select',
        maxSelect: 1,
        values: ['aprovado', 'oculto'],
      })
      dirty = true
    }
    if (dirty) {
      try {
        app.save(comments)
        console.log('[1775000407] campo status adicionado a page_comments')
      } catch (err) {
        console.error('[1775000407] falha ao salvar page_comments:', err)
        return
      }
    }

    // Backfill idempotente: comentários sem status são tratados como aprovados.
    try {
      const pendentes = app.findRecordsByFilter('page_comments', "status = ''", '', 500, 0)
      let fixed = 0
      pendentes.forEach((rec) => {
        try {
          rec.set('status', 'aprovado')
          app.save(rec)
          fixed++
        } catch (err) {
          console.error('[1775000407] backfill falhou p/ ' + rec.get('id'), err)
        }
      })
      if (fixed) {
        console.log('[1775000407] backfill: ' + fixed + ' comentários marcados como aprovados')
      }
    } catch (err) {
      console.error('[1775000407] backfill falhou:', err)
    }
  },
  (app) => {
    // down: no-op — remover 'oculto' traria de volta comentários moderados.
  },
)
