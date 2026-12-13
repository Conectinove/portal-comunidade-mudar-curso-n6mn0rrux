/// <reference path="../types.d.ts" />

// Migração 1775000602 — Lab de Digitação: garante as 3 coleções pendentes do
// bloqueio da 0.0.1076 no live:
//   - custom_typing_texts   (textos salvos; com shared_with_class e category)
//   - typing_daily_goals    (meta diária do usuário)
//   - typing_training_plans (plano de treino pessoal)
// As migrações 1775000502–0504 e 1775000600/0601 foram MARCADAS como aplicadas
// sem persistir as coleções, por isso esta é uma migração NOVA e IDEMPOTENTE:
// cada coleção só é criada quando app.findCollectionByNameOrId lança
// ('sql: no rows in result set'); campos existentes não são recriados.
// Regras: dono-only (cada usuário lista/cria/edita/exclui apenas os seus);
// custom_typing_texts também é legível por colegas de turma (texto
// compartilhado com uma turma em que o leitor está matriculado).
// Padrão JSVM: Collection não tem .set() — atribuição direta em cada propriedade.

migrate(
  (app) => {
    const usersCol = app.findCollectionByNameOrId('users')

    // ---------------------------------------------------------------------
    // custom_typing_texts
    // ---------------------------------------------------------------------
    let customTexts = null
    try {
      customTexts = app.findCollectionByNameOrId('custom_typing_texts')
    } catch {
      customTexts = null
    }

    if (!customTexts) {
      try {
        const classesCol = app.findCollectionByNameOrId('course_classes')
        const collection = new Collection({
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
            { name: 'title', type: 'text', required: true, max: 80 },
            { name: 'content', type: 'text', required: true, max: 10000 },
            { name: 'category', type: 'text', required: false, max: 40 },
            {
              name: 'shared_with_class',
              type: 'relation',
              required: false,
              collectionId: classesCol.id,
              cascadeDelete: false,
              maxSelect: 1,
            },
            { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
            { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
          ],
          indexes: ['CREATE INDEX idx_custom_typing_texts_user ON custom_typing_texts (user)'],
        })
        const classReadRule =
          "(shared_with_class != '' && @collection.enrollments.student ?= @request.auth.id && @collection.enrollments.class ?= shared_with_class)"
        const ownerReadRule = 'user = @request.auth.id'
        collection.listRule = `@request.auth.id != '' && (${ownerReadRule} || ${classReadRule})`
        collection.viewRule = `@request.auth.id != '' && (${ownerReadRule} || ${classReadRule})`
        collection.createRule =
          "@request.auth.id != '' && @request.body.user = @request.auth.id && @request.body.content != ''"
        collection.updateRule = "@request.auth.id != '' && user = @request.auth.id"
        collection.deleteRule = "@request.auth.id != '' && user = @request.auth.id"
        app.save(collection)
        customTexts = collection
      } catch (err) {
        console.warn('1775000602: erro ao criar custom_typing_texts:', err)
      }
    } else {
      // Coleção existe: garante os campos das 0503/0504 sem duplicar.
      try {
        const classesCol = app.findCollectionByNameOrId('course_classes')
        if (!customTexts.fields.getByName('shared_with_class')) {
          customTexts.fields.add(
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
        if (!customTexts.fields.getByName('category')) {
          customTexts.fields.add(
            new Field({ type: 'text', name: 'category', required: false, max: 40 }),
          )
        }
        const classReadRule =
          "(shared_with_class != '' && @collection.enrollments.student ?= @request.auth.id && @collection.enrollments.class ?= shared_with_class)"
        const ownerReadRule = 'user = @request.auth.id'
        customTexts.listRule = `@request.auth.id != '' && (${ownerReadRule} || ${classReadRule})`
        customTexts.viewRule = `@request.auth.id != '' && (${ownerReadRule} || ${classReadRule})`
        customTexts.createRule =
          "@request.auth.id != '' && @request.body.user = @request.auth.id && @request.body.content != ''"
        customTexts.updateRule = "@request.auth.id != '' && user = @request.auth.id"
        customTexts.deleteRule = "@request.auth.id != '' && user = @request.auth.id"
        app.save(customTexts)
      } catch (err) {
        console.warn('1775000602: erro ao garantir campos de custom_typing_texts:', err)
      }
    }

    // ---------------------------------------------------------------------
    // typing_daily_goals
    // ---------------------------------------------------------------------
    let goals = null
    try {
      goals = app.findCollectionByNameOrId('typing_daily_goals')
    } catch {
      goals = null
    }
    if (!goals) {
      try {
        const g = new Collection({
          name: 'typing_daily_goals',
          type: 'base',
          listRule: 'user.id = @request.auth.id',
          viewRule: 'user.id = @request.auth.id',
          createRule: 'user.id = @request.auth.id && @request.body.user.id = @request.auth.id',
          updateRule: 'user.id = @request.auth.id',
          deleteRule: 'user.id = @request.auth.id',
          fields: [
            {
              name: 'user',
              type: 'relation',
              required: true,
              collectionId: usersCol.id,
              maxSelect: 1,
            },
            {
              name: 'type',
              type: 'select',
              required: true,
              maxSelect: 1,
              values: ['sessions', 'minutes'],
            },
            { name: 'target', type: 'number', required: true, onlyInt: true, min: 1, max: 500 },
          ],
          indexes: ['CREATE UNIQUE INDEX idx_daily_goals_user ON typing_daily_goals (user)'],
        })
        app.save(g)
      } catch (err) {
        console.warn('1775000602: erro ao criar typing_daily_goals:', err)
      }
    }

    // ---------------------------------------------------------------------
    // typing_training_plans
    // ---------------------------------------------------------------------
    let plans = null
    try {
      plans = app.findCollectionByNameOrId('typing_training_plans')
    } catch {
      plans = null
    }
    if (!plans) {
      try {
        const p = new Collection({
          name: 'typing_training_plans',
          type: 'base',
          listRule: 'user.id = @request.auth.id',
          viewRule: 'user.id = @request.auth.id',
          createRule: 'user.id = @request.auth.id && @request.body.user.id = @request.auth.id',
          updateRule: 'user.id = @request.auth.id',
          deleteRule: 'user.id = @request.auth.id',
          fields: [
            {
              name: 'user',
              type: 'relation',
              required: true,
              collectionId: usersCol.id,
              maxSelect: 1,
            },
            { name: 'name', type: 'text', required: true, max: 80 },
            { name: 'target_wpm', type: 'number', onlyInt: true, min: 0, max: 500 },
            { name: 'target_accuracy', type: 'number', onlyInt: true, min: 0, max: 100 },
            {
              name: 'duration_days',
              type: 'number',
              required: true,
              onlyInt: true,
              min: 1,
              max: 365,
            },
            { name: 'started_at', type: 'date' },
            { name: 'active', type: 'bool' },
            { name: 'completed', type: 'bool' },
          ],
          indexes: ['CREATE INDEX idx_plans_user_active ON typing_training_plans (user, active)'],
        })
        app.save(p)
      } catch (err) {
        console.warn('1775000602: erro ao criar typing_training_plans:', err)
      }
    }
  },
  (app) => {
    // down: remove apenas o que esta migração pode ter criado (best effort).
    try {
      app.delete(app.findCollectionByNameOrId('typing_training_plans'))
    } catch {}
    try {
      app.delete(app.findCollectionByNameOrId('typing_daily_goals'))
    } catch {}
  },
)
