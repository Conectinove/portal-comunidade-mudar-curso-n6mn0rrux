/// <reference path="../types.d.ts" />

// Compartilhamento de textos personalizados do Lab de Digitação com a turma:
// novo campo shared_with_class (relação com course_classes) e regras de
// leitura ampliadas — dono lê tudo; aluno lê os textos compartilhados com uma
// turma em que está matriculado (via @collection.enrollments). Escrita
// (create/update/delete) continua restrita ao dono. Idempotente: se a coleção
// ainda não existir, cria com o campo e as regras novas.

migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const classesCol = app.findCollectionByNameOrId('course_classes')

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

    if (!col.fields.getByName('shared_with_class')) {
      col.fields.add(
        new Field({
          type: 'relation',
          name: 'shared_with_class',
          collectionId: classesCol.id,
          cascadeDelete: false,
          maxSelect: 1,
          required: false,
        }),
      )
    }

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
      if (col.fields.getByName('shared_with_class')) {
        col.fields.removeByName('shared_with_class')
      }
      col.listRule = "@request.auth.id != '' && user = @request.auth.id"
      col.viewRule = "@request.auth.id != '' && user = @request.auth.id"
      app.save(col)
    } catch {}
  },
)
