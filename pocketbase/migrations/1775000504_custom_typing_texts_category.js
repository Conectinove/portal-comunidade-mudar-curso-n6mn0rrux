/// <reference path="../types.d.ts" />

// Categorias para organizar os textos salvos do Lab de Digitação: novo campo
// `category` (texto, opcional, até 40 chars) na coleção custom_typing_texts.
// Backfill-safe: textos existentes ficam com categoria vazia (exibidos como
// "Sem categoria" apenas no cliente). Idempotente: se a coleção ainda não
// existir, cria com o campo desde o início.

migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')

    let col
    try {
      col = app.findCollectionByNameOrId('custom_typing_texts')
    } catch {
      col = null
    }

    if (!col) {
      col = new Collection({
        name: 'custom_typing_texts',
        type: 'base',
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: usersCol.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          {
            name: 'title',
            type: 'text',
            required: true,
            max: 80,
          },
          {
            name: 'content',
            type: 'text',
            required: true,
            max: 10000,
          },
          {
            name: 'created',
            type: 'autodate',
            onCreate: true,
            onUpdate: false,
          },
          {
            name: 'updated',
            type: 'autodate',
            onCreate: true,
            onUpdate: true,
          },
        ],
        indexes: ['CREATE INDEX idx_custom_typing_texts_user ON custom_typing_texts (user)'],
      })
    }

    if (!col.fields.getByName('category')) {
      col.fields.add(
        new Field({
          type: 'text',
          name: 'category',
          required: false,
          max: 40,
        }),
      )
    }

    // Regras permanecem as da 1775000503 (dono escreve; leitura dono ou turma)
    const classReadRule =
      "(shared_with_class != '' && @collection.enrollments.student ?= @request.auth.id && @collection.enrollments.class ?= shared_with_class)"
    const ownerReadRule = 'user = @request.auth.id'
    col.listRule = `@request.auth.id != '' && (${ownerReadRule} || ${classReadRule})`
    col.viewRule = `@request.auth.id != '' && (${ownerReadRule} || ${classReadRule})`
    col.createRule =
      "@request.auth.id != '' && @request.body.user = @request.auth.id && @request.body.content != ''"
    col.updateRule = "@request.auth.id != '' && user = @request.auth.id"
    col.deleteRule = "@request.auth.id != '' && user = @request.auth.id"

    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('custom_typing_texts')
      if (col.fields.getByName('category')) {
        col.fields.removeByName('category')
      }
      app.save(col)
    } catch {}
  },
)
