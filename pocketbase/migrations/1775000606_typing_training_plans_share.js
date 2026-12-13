/// <reference path="../types.d.ts" />

// Compartilhamento de PLANOS DE TREINO do Lab de Digitação com a turma:
// novo campo shared_with_class (relação com course_classes) na coleção
// typing_training_plans e regras de leitura ampliadas — dono lê tudo; aluno lê
// os planos compartilhados com uma turma em que está matriculado (via
// @collection.enrollments). Escrita (create/update/delete) continua dono-only.
// Mesmo padrão da migração 1775000503 (custom_typing_texts). Idempotente: se a
// coleção ainda não existir, cria com o campo e as regras novas.

migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')
    const classesCol = app.findCollectionByNameOrId('course_classes')

    let col
    try {
      col = app.findCollectionByNameOrId('typing_training_plans')
    } catch {
      col = null
    }

    if (!col) {
      col = new Collection({
        name: 'typing_training_plans',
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
          { name: 'name', type: 'text', required: true, max: 80 },
          { name: 'target_wpm', type: 'number', onlyInt: true },
          { name: 'target_accuracy', type: 'number', onlyInt: true },
          { name: 'duration_days', type: 'number', onlyInt: true },
          { name: 'started_at', type: 'date' },
          { name: 'active', type: 'bool' },
          { name: 'completed', type: 'bool' },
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
        indexes: ['CREATE INDEX idx_typing_training_plans_user ON typing_training_plans (user)'],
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

    const ownerReadRule = 'user = @request.auth.id'
    const classReadRule =
      "(shared_with_class != '' && @collection.enrollments.student ?= @request.auth.id && @collection.enrollments.class ?= shared_with_class)"
    col.listRule = `@request.auth.id != '' && (${ownerReadRule} || ${classReadRule})`
    col.viewRule = `@request.auth.id != '' && (${ownerReadRule} || ${classReadRule})`
    col.createRule = '@request.auth.id != "" && @request.body.user = @request.auth.id'
    col.updateRule = "@request.auth.id != '' && user = @request.auth.id"
    col.deleteRule = "@request.auth.id != '' && user = @request.auth.id"

    app.save(col)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('typing_training_plans')
      if (col.fields.getByName('shared_with_class')) {
        col.fields.removeByName('shared_with_class')
      }
      col.listRule = "@request.auth.id != '' && user = @request.auth.id"
      col.viewRule = "@request.auth.id != '' && user = @request.auth.id"
      app.save(col)
    } catch {}
  },
)
