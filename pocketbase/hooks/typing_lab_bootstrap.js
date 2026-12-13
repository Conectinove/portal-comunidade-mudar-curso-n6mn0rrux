// Bootstrap do Lab de Digitação — garante as coleções typing_daily_goals,
// typing_training_plans e custom_typing_texts no live.
//
// Causa raiz (rodadas 0.0.1076-0.0.1079): o runner de migrações do backend
// MARCA as migrações 1775000600/0601/0602/0603/0604 como aplicadas em
// _migrations SEM executar o código (provado: nenhum console.log do arquivo
// 0604 aparece no stream de hooks, e db_describe_object não encontra as
// coleções após apply_migrations + deploy_backend). Como crons EXECUTAM
// comprovadamente neste backend (portal-pages-cron roda a cada 2 min), este
// hook garante o esquema por cron de 1 minuto + rota manual.
//
// Idempotente: só cria o que não existe; em operação normal é no-op silencioso.
// ATENÇÃO JSVM: NADA de helpers top-level — a lógica inteira é duplicada
// inline dentro de cada callback (escopo separado por callback).

cronAdd('typing_lab_bootstrap', '* * * * *', () => {
  try {
    const app = $app

    // 1) typing_daily_goals
    let hasGoals = false
    try {
      app.findCollectionByNameOrId('typing_daily_goals')
      hasGoals = true
    } catch (_) {
      hasGoals = false
    }
    if (!hasGoals) {
      try {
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
        col.listRule = 'user.id = @request.auth.id'
        col.viewRule = 'user.id = @request.auth.id'
        col.createRule = 'user.id = @request.auth.id && @request.body.user.id = @request.auth.id'
        col.updateRule = 'user.id = @request.auth.id'
        col.deleteRule = 'user.id = @request.auth.id'
        app.save(col)
        console.log('[typing-lab-bootstrap] coleção typing_daily_goals criada')
      } catch (err) {
        console.error('[typing-lab-bootstrap] erro ao criar typing_daily_goals:', err)
      }
    }

    // 2) typing_training_plans
    let hasPlans = false
    try {
      app.findCollectionByNameOrId('typing_training_plans')
      hasPlans = true
    } catch (_) {
      hasPlans = false
    }
    if (!hasPlans) {
      try {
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
        console.log('[typing-lab-bootstrap] coleção typing_training_plans criada')
      } catch (err) {
        console.error('[typing-lab-bootstrap] erro ao criar typing_training_plans:', err)
      }
    }

    // 3) custom_typing_texts
    let hasTexts = false
    try {
      app.findCollectionByNameOrId('custom_typing_texts')
      hasTexts = true
    } catch (_) {
      hasTexts = false
    }
    if (!hasTexts) {
      try {
        let classesId = ''
        try {
          classesId = app.findCollectionByNameOrId('course_classes').id
        } catch (_) {
          classesId = ''
        }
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
              collectionId: classesId,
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
        col.listRule = "@request.auth.id != '' && (" + ownerRead + ' || ' + classRead + ')'
        col.viewRule = "@request.auth.id != '' && (" + ownerRead + ' || ' + classRead + ')'
        col.createRule =
          "@request.auth.id != '' && @request.body.user = @request.auth.id && @request.body.content != ''"
        col.updateRule = "@request.auth.id != '' && user = @request.auth.id"
        col.deleteRule = "@request.auth.id != '' && user = @request.auth.id"
        app.save(col)
        console.log('[typing-lab-bootstrap] coleção custom_typing_texts criada')
      } catch (err) {
        console.error('[typing-lab-bootstrap] erro ao criar custom_typing_texts:', err)
      }
    }
  } catch (err) {
    console.error('[typing-lab-bootstrap] erro no cron:', err)
  }
})

routerAdd('POST', '/backend/v1/typing-lab/bootstrap', (e) => {
  if (!e.auth) {
    return e.json(401, { error: 'Não autorizado' })
  }
  const app = $app
  const report = { created: [], existing: [], errors: [] }
  const names = ['typing_daily_goals', 'typing_training_plans', 'custom_typing_texts']
  for (let i = 0; i < names.length; i++) {
    try {
      app.findCollectionByNameOrId(names[i])
      report.existing.push(names[i])
    } catch (_) {
      report.errors.push(names[i] + ': ausente no live (o cron de bootstrap criará em até 1 min)')
    }
  }
  return e.json(200, report)
})
