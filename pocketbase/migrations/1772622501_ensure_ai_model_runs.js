/// <reference path="../types.d.ts" />

// CORRETIVA: garante a coleção ai_model_runs (Laboratório de Modelos IA CtLabs).
// A migração 1772622500 foi marcada como aplicada, mas o erro real de criação foi
// engolido por um try/catch e a coleção NÃO existe no backend. Esta migração cria
// a coleção sem engolir erros (se falhar, o apply reporta a causa real).
// Idempotente: só cria quando a coleção ainda não existe.
migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('ai_model_runs')
    } catch {
      col = null
    }
    if (col) return // já existe — nada a fazer

    const usersCol = app.findCollectionByNameOrId('users')

    const collection = new Collection({
      name: 'ai_model_runs',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != '' && @request.body.user = @request.auth.id",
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
        { name: 'course', type: 'text' },
        { name: 'course_id', type: 'text' },
        { name: 'lesson', type: 'text' },
        { name: 'lesson_id', type: 'text' },
        { name: 'params', type: 'json' },
        { name: 'metrics', type: 'json' },
        { name: 'sections', type: 'json' },
        { name: 'score', type: 'number' },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE INDEX idx_ai_model_runs_user ON ai_model_runs (user)',
        'CREATE INDEX idx_ai_model_runs_course ON ai_model_runs (course_id)',
        'CREATE INDEX idx_ai_model_runs_created ON ai_model_runs (created)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('ai_model_runs')
      if (col) app.delete(col)
    } catch {}
  },
)
