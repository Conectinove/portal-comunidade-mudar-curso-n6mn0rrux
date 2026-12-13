/// <reference path="../pb_data/types.d.ts" />

// Migração 1775000604 — probe/correção final das coleções do Lab de Digitação.
// Estilo deliberadamente igual ao da 1775000320 (course_wishlist), que compro-
// vadamente persistiu no live: objeto literal, regras inline, sem helpers.
// console.log antes/depois de cada save para aparecer nos logs do runner.

migrate(
  (app) => {
    console.log('[0604] up: iniciando criação das coleções do typing lab')

    let goals = null
    try {
      goals = app.findCollectionByNameOrId('typing_daily_goals')
    } catch (_) {
      goals = null
    }
    if (!goals) {
      console.log('[0604] criando typing_daily_goals')
      const collection = new Collection({
        name: 'typing_daily_goals',
        type: 'base',
        listRule: '@request.auth.id != "" && user = @request.auth.id',
        viewRule: '@request.auth.id != "" && user = @request.auth.id',
        createRule: '@request.auth.id != "" && @request.body.user = @request.auth.id',
        updateRule: '@request.auth.id != "" && user = @request.auth.id',
        deleteRule: '@request.auth.id != "" && user = @request.auth.id',
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            maxSelect: 1,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
          },
          {
            name: 'type',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: ['sessions', 'minutes'],
          },
          {
            name: 'target',
            type: 'number',
            required: true,
            onlyInt: true,
            min: 1,
            max: 500,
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
        indexes: ['CREATE UNIQUE INDEX idx_daily_goals_user ON typing_daily_goals (user)'],
      })
      app.save(collection)
      console.log('[0604] typing_daily_goals salva')
    }

    let plans = null
    try {
      plans = app.findCollectionByNameOrId('typing_training_plans')
    } catch (_) {
      plans = null
    }
    if (!plans) {
      console.log('[0604] criando typing_training_plans')
      const collection = new Collection({
        name: 'typing_training_plans',
        type: 'base',
        listRule: '@request.auth.id != "" && user = @request.auth.id',
        viewRule: '@request.auth.id != "" && user = @request.auth.id',
        createRule: '@request.auth.id != "" && @request.body.user = @request.auth.id',
        updateRule: '@request.auth.id != "" && user = @request.auth.id',
        deleteRule: '@request.auth.id != "" && user = @request.auth.id',
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            maxSelect: 1,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
          },
          {
            name: 'name',
            type: 'text',
            required: true,
            max: 80,
          },
          {
            name: 'target_wpm',
            type: 'number',
            onlyInt: true,
            min: 0,
            max: 500,
          },
          {
            name: 'target_accuracy',
            type: 'number',
            onlyInt: true,
            min: 0,
            max: 100,
          },
          {
            name: 'duration_days',
            type: 'number',
            required: true,
            onlyInt: true,
            min: 1,
            max: 365,
          },
          {
            name: 'started_at',
            type: 'date',
          },
          {
            name: 'active',
            type: 'bool',
          },
          {
            name: 'completed',
            type: 'bool',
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
        indexes: ['CREATE INDEX idx_plans_user_active ON typing_training_plans (user, active)'],
      })
      app.save(collection)
      console.log('[0604] typing_training_plans salva')
    }

    let texts = null
    try {
      texts = app.findCollectionByNameOrId('custom_typing_texts')
    } catch (_) {
      texts = null
    }
    if (!texts) {
      console.log('[0604] criando custom_typing_texts')
      const collection = new Collection({
        name: 'custom_typing_texts',
        type: 'base',
        listRule:
          '@request.auth.id != "" && (user = @request.auth.id || (shared_with_class != "" && @collection.enrollments.student ?= @request.auth.id && @collection.enrollments.class ?= shared_with_class))',
        viewRule:
          '@request.auth.id != "" && (user = @request.auth.id || (shared_with_class != "" && @collection.enrollments.student ?= @request.auth.id && @collection.enrollments.class ?= shared_with_class))',
        createRule:
          '@request.auth.id != "" && @request.body.user = @request.auth.id && @request.body.content != ""',
        updateRule: '@request.auth.id != "" && user = @request.auth.id',
        deleteRule: '@request.auth.id != "" && user = @request.auth.id',
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            maxSelect: 1,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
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
            name: 'category',
            type: 'text',
            required: false,
            max: 40,
          },
          {
            name: 'shared_with_class',
            type: 'relation',
            required: false,
            maxSelect: 1,
            collectionId: app.findCollectionByNameOrId('course_classes').id,
            cascadeDelete: false,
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
        indexes: [
          'CREATE INDEX idx_custom_typing_texts_user ON custom_typing_texts (user)',
          'CREATE INDEX idx_custom_typing_texts_class ON custom_typing_texts (shared_with_class)',
        ],
      })
      app.save(collection)
      console.log('[0604] custom_typing_texts salva')
    }

    console.log('[0604] up: concluído')
  },
  (app) => {
    try {
      const plans = app.findCollectionByNameOrId('typing_training_plans')
      app.delete(plans)
    } catch (_) {}
    try {
      const goals = app.findCollectionByNameOrId('typing_daily_goals')
      app.delete(goals)
    } catch (_) {}
  },
)
