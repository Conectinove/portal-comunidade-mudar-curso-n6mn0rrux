/// <reference path="../types.d.ts" />

// Coleção custom_typing_texts: textos próprios que o aluno salva no Lab de
// Digitação para reutilizar (não confundir com typing_texts, biblioteca do
// admin). Regras: cada usuário lista/cria/edita/exclui APENAS os seus textos.

migrate(
  (app) => {
    try {
      const usersCol = app.findCollectionByNameOrId('users')

      let customTextsCol
      try {
        customTextsCol = app.findCollectionByNameOrId('custom_typing_texts')
      } catch {
        customTextsCol = null
      }

      if (!customTextsCol) {
        const collection = new Collection({
          name: 'custom_typing_texts',
          type: 'base',
          listRule: "@request.auth.id != '' && user = @request.auth.id",
          viewRule: "@request.auth.id != '' && user = @request.auth.id",
          createRule:
            "@request.auth.id != '' && @request.body.user = @request.auth.id && @request.body.content != ''",
          updateRule: "@request.auth.id != '' && user = @request.auth.id",
          deleteRule: "@request.auth.id != '' && user = @request.auth.id",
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
        app.save(collection)
      }
    } catch (err) {
      console.warn('Erro ao criar coleção custom_typing_texts:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('custom_typing_texts')
      if (col) app.delete(col)
    } catch {}
  },
)
