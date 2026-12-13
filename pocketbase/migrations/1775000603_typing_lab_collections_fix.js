/// <reference path="../types.d.ts" />

// Migração 1775000603 — CORRETIVA do Lab de Digitação (Lab de Digitação v2).
//
// Causa raiz confirmada: a 1775000602 (e 0600/0601 antes dela) envolvia cada
// criação de coleção em try/catch com console.warn. Qualquer erro de validação
// da API do JSVM no momento de app.save() era ENGOLIDO: a migração terminava
// "com sucesso", o runner marcava como aplicada e a coleção nunca existia.
// Esta migração NÃO silencia erros: se a criação falhar, a migração falha
// visivelmente no apply_migrations (o comportamento correto).
//
// Cria (se não existirem; idempotente):
//   - typing_daily_goals    — meta diária (1 linha por usuário, unique)
//   - typing_training_plans — plano de treino pessoal (um ativo por vez)
//   - custom_typing_texts   — textos salvos (shared_with_class + category)
// Padrão JSVM: Collection não tem .set() — atribuição direta das regras.
// Reuso do padrão comprovado da migração 0272 (lesson_media_progress), que
// persistiu de verdade no live.

function findColOrNull(app, name) {
  try {
    return app.findCollectionByNameOrId(name)
  } catch {
    // 'sql: no rows in result set' quando a coleção não existe — caminho
    // esperado: segue para a criação.
    return null
  }
}

migrate(
  (app) => {
    // -------------------------------------------------------------------
    // 1) typing_daily_goals — meta diária de treino (uma por usuário)
    // -------------------------------------------------------------------
    if (!findColOrNull(app, 'typing_daily_goals')) {
      const col = new Collection({
        name: 'typing_daily_goals',
        type: 'base',
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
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
      // dono-only, via atribuição direta (Collection não tem .set())
      col.listRule = 'user.id = @request.auth.id'
      col.viewRule = 'user.id = @request.auth.id'
      col.createRule = 'user.id = @request.auth.id && @request.body.user.id = @request.auth.id'
      col.updateRule = 'user.id = @request.auth.id'
      col.deleteRule = 'user.id = @request.auth.id'
      app.save(col)
    }

    // -------------------------------------------------------------------
    // 2) typing_training_plans — plano de treino pessoal (um ativo por vez)
    // -------------------------------------------------------------------
    if (!findColOrNull(app, 'typing_training_plans')) {
      const col = new Collection({
        name: 'typing_training_plans',
        type: 'base',
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
            cascadeDelete: true,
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
      col.listRule = 'user.id = @request.auth.id'
      col.viewRule = 'user.id = @request.auth.id'
      col.createRule = 'user.id = @request.auth.id && @request.body.user.id = @request.auth.id'
      col.updateRule = 'user.id = @request.auth.id'
      col.deleteRule = 'user.id = @request.auth.id'
      app.save(col)
    }

    // -------------------------------------------------------------------
    // 3) custom_typing_texts — textos salvos (dono + colegas de turma)
    // -------------------------------------------------------------------
    const customTexts = findColOrNull(app, 'custom_typing_texts')
    if (!customTexts) {
      const col = new Collection({
        name: 'custom_typing_texts',
        type: 'base',
        fields: [
          {
            name: 'user',
            type: 'relation',
            required: true,
            collectionId: '_pb_users_auth_',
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
            collectionId: app.findCollectionByNameOrId('course_classes').id,
            cascadeDelete: false,
            maxSelect: 1,
          },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE INDEX idx_custom_typing_texts_user ON custom_typing_texts (user)',
          'CREATE INDEX idx_custom_typing_texts_class ON custom_typing_texts (shared_with_class)',
        ],
      })
      const ownerRead = 'user = @request.auth.id'
      const classRead =
        "(shared_with_class != '' && @collection.enrollments.student ?= @request.auth.id && @collection.enrollments.class ?= shared_with_class)"
      col.listRule = `@request.auth.id != '' && (${ownerRead} || ${classRead})`
      col.viewRule = `@request.auth.id != '' && (${ownerRead} || ${classRead})`
      col.createRule =
        "@request.auth.id != '' && @request.body.user = @request.auth.id && @request.body.content != ''"
      col.updateRule = "@request.auth.id != '' && user = @request.auth.id"
      col.deleteRule = "@request.auth.id != '' && user = @request.auth.id"
      app.save(col)
    } else {
      // Coleção existe (não deveria, mas garante): completa campos e regras.
      if (!customTexts.fields.getByName('shared_with_class')) {
        customTexts.fields.add(
          new Field({
            type: 'relation',
            name: 'shared_with_class',
            collectionId: app.findCollectionByNameOrId('course_classes').id,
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
      const ownerRead = 'user = @request.auth.id'
      const classRead =
        "(shared_with_class != '' && @collection.enrollments.student ?= @request.auth.id && @collection.enrollments.class ?= shared_with_class)"
      customTexts.listRule = `@request.auth.id != '' && (${ownerRead} || ${classRead})`
      customTexts.viewRule = `@request.auth.id != '' && (${ownerRead} || ${classRead})`
      customTexts.createRule =
        "@request.auth.id != '' && @request.body.user = @request.auth.id && @request.body.content != ''"
      customTexts.updateRule = "@request.auth.id != '' && user = @request.auth.id"
      customTexts.deleteRule = "@request.auth.id != '' && user = @request.auth.id"
      app.save(customTexts)
    }
  },
  (app) => {
    // down: best effort, sem apagar dados reais de usuários além do próprio
    // esquema criado aqui.
    try {
      app.delete(app.findCollectionByNameOrId('typing_training_plans'))
    } catch {}
    try {
      app.delete(app.findCollectionByNameOrId('typing_daily_goals'))
    } catch {}
  },
)
