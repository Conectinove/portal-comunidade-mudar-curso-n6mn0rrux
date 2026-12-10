/// <reference path="../pb_data/types.d.ts" />
// 1775000405 — Corretiva: garante o valor 'conteudo' no select mode de
// portal_custom_pages e os contadores de interação (rich_content, likes_count,
// comments_count), persistindo no live (a 1775000404 estende o enum via
// reflexão, que o validador de migrações do PocketBase rejeita).
//
// Padrão provado no projeto (1775000102): o validador aceita `field.values`
// como propriedade do SelectField; usar `new SelectField({...})` sem values
// explícitos é o que bloqueava o commit da rodada anterior. Idempotente.
migrate(
  (app) => {
    const NEW_VALUES = ['embed', 'external', 'html_iframe', 'blocks', 'conteudo']

    let pages = null
    try {
      pages = app.findCollectionByNameOrId('portal_custom_pages')
    } catch {
      pages = null
    }
    if (!pages) {
      console.error('[1775000405] portal_custom_pages não existe — rode a 1775000403/0404 antes')
      return
    }

    let dirty = false

    const ensureField = (name, factory) => {
      try {
        pages.fields.getByName(name)
      } catch {
        pages.fields.add(factory())
        dirty = true
      }
    }
    ensureField('rich_content', () => new EditorField({ name: 'rich_content' }))
    ensureField(
      'likes_count',
      () => new NumberField({ name: 'likes_count', min: 0, onlyInt: true }),
    )
    ensureField(
      'comments_count',
      () => new NumberField({ name: 'comments_count', min: 0, onlyInt: true }),
    )

    // --- enum mode: estende via field.values (mesmo caminho da 1775000102) ---
    try {
      const modeField = pages.fields.getByName('mode')
      let current = []
      for (const v of modeField.values) {
        current.push(String(v))
      }
      let changed = false
      for (const v of NEW_VALUES) {
        if (!current.includes(v)) {
          current.push(v)
          changed = true
        }
      }
      if (changed) {
        modeField.values = current
        dirty = true
      }
    } catch (err) {
      console.error('[1775000405] extensão do campo mode falhou:', err)
    }

    if (dirty) {
      try {
        app.save(pages)
        console.log('[1775000405] portal_custom_pages atualizado (enum mode + contadores)')
      } catch (err) {
        console.error('[1775000405] falha ao salvar portal_custom_pages:', err)
      }
    }
  },
  (app) => {
    // down: no-op — remover 'conteudo' quebraria páginas existentes.
  },
)
