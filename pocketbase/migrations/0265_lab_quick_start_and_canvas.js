// pocketbase/migrations/0265_lab_quick_start_and_canvas.js
// Reescrita no MESMO padrão da migração 0211 (try/catch + app.save, verificando
// existência antes de criar) — a versão anterior falhava com "sql: no rows in result set".
// Cria:
//   1) lab_quick_start_progress — progresso do Início Rápido por usuário+curso+lição
//   2) lab_canvas_states        — estado do Canvas do CtLabs Studio por usuário+curso
migrate(
  (app) => {
    // 1. Coleção lab_quick_start_progress (1 registro por usuário + curso + lição)
    try {
      const existing = app.findCollectionByNameOrId('lab_quick_start_progress')
      if (!existing) throw new Error('not found')
    } catch (_) {
      const progressCol = new Collection({
        name: 'lab_quick_start_progress',
        type: 'base',
        listRule: 'user = @request.auth.id',
        viewRule: 'user = @request.auth.id',
        createRule: "@request.auth.id != ''",
        updateRule: 'user = @request.auth.id',
        deleteRule: 'user = @request.auth.id',
        fields: [
          {
            name: 'user',
            type: 'text',
            required: true,
          },
          {
            name: 'course_id',
            type: 'text',
            required: true,
          },
          {
            name: 'lesson_id',
            type: 'text',
            required: true,
          },
          {
            name: 'completed',
            type: 'bool',
          },
          {
            name: 'score',
            type: 'number',
          },
          {
            name: 'attempts',
            type: 'number',
          },
          {
            name: 'answers',
            type: 'json',
            maxSize: 2000000,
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
          'CREATE UNIQUE INDEX idx_lab_qs_progress_unique ON lab_quick_start_progress (user, course_id, lesson_id)',
          'CREATE INDEX idx_lab_qs_progress_user ON lab_quick_start_progress (user)',
        ],
      })
      app.save(progressCol)
    }

    // 2. Coleção lab_canvas_states (1 registro por usuário + curso)
    try {
      const existingCanvas = app.findCollectionByNameOrId('lab_canvas_states')
      if (!existingCanvas) throw new Error('not found')
    } catch (_) {
      const canvasCol = new Collection({
        name: 'lab_canvas_states',
        type: 'base',
        listRule: 'user = @request.auth.id',
        viewRule: 'user = @request.auth.id',
        createRule: "@request.auth.id != ''",
        updateRule: 'user = @request.auth.id',
        deleteRule: 'user = @request.auth.id',
        fields: [
          {
            name: 'user',
            type: 'text',
            required: true,
          },
          {
            name: 'course_id',
            type: 'text',
            required: true,
          },
          {
            name: 'name',
            type: 'text',
          },
          {
            name: 'state_json',
            type: 'json',
            maxSize: 4000000,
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
          'CREATE UNIQUE INDEX idx_lab_canvas_states_unique ON lab_canvas_states (user, course_id)',
          'CREATE INDEX idx_lab_canvas_states_user ON lab_canvas_states (user)',
        ],
      })
      app.save(canvasCol)
    }
  },
  (app) => {
    try {
      const canvasCol = app.findCollectionByNameOrId('lab_canvas_states')
      if (canvasCol) app.delete(canvasCol)
    } catch (_) {}
    try {
      const progressCol = app.findCollectionByNameOrId('lab_quick_start_progress')
      if (progressCol) app.delete(progressCol)
    } catch (_) {}
  },
)
