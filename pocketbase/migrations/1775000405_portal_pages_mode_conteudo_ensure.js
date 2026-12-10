/// <reference path="../pb_data/types.d.ts" />
// 1775000405 — Corretiva: adiciona o valor 'conteudo' ao select mode de
// portal_custom_pages e os contadores de interação (likes_count,
// comments_count), garantindo persistência real no live (a 1775000404 tenta
// estender o enum via reflexão, que pode falhar silenciosamente no JSVM).
//
// PocketBase v0.23+: SelectField exige o array `values` (não options.values)
// na criação; para ler os valores atuais, usa-se $security ou a serialização
// via JSON da coleção. Aqui substituímos o campo por instância nova com
// values explícitos — caminho único e provado no projeto.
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

    // --- enum mode: substitui o campo SelectField com values explícitos ---
    try {
      const liveField = pages.fields.getByName('mode')
      const currentValues =
        liveField && typeof liveField.get === 'function' ? liveField.get('values') || [] : []
      const have = {}
      currentValues.forEach((v) => {
        have[v] = true
      })
      const missing = NEW_VALUES.filter((v) => !have[v])
      if (missing.length) {
        pages.fields.removeByName('mode')
        pages.fields.add(
          new SelectField({
            name: 'mode',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: NEW_VALUES,
          }),
        )
        dirty = true
      }
    } catch (err) {
      console.error('[1775000405] replace do campo mode falhou:', err)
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
