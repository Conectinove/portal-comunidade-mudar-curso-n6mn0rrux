/// <reference path="../types.d.ts" />

// Coleção ai_model_runs — Laboratório de Modelos IA do painel IA Avançada CtLabs.
// Um registro por tentativa de geração (busca de hiperparâmetros): parâmetros usados,
// métricas locais (completude, palavras, estrutura) e pontuação final (0-100).
// Idempotente: se a coleção já existe, não recria nada. Mesmo modelo de regras de
// magic_author_usage_logs (leitura aberta a autenticados, escrita só do próprio usuário).
migrate(
  (app) => {
    try {
      const usersCol = app.findCollectionByNameOrId('users')

      let col = null
      try {
        col = app.findCollectionByNameOrId('ai_model_runs')
      } catch {
        col = null
      }

      if (!col) {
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
            {
              name: 'course',
              type: 'text',
            },
            {
              name: 'course_id',
              type: 'text',
            },
            {
              name: 'lesson',
              type: 'text',
            },
            {
              name: 'lesson_id',
              type: 'text',
            },
            {
              name: 'params',
              type: 'json',
            },
            {
              name: 'metrics',
              type: 'json',
            },
            {
              name: 'score',
              type: 'number',
            },
            {
              name: 'sections',
              type: 'json',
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
            'CREATE INDEX idx_ai_model_runs_user ON ai_model_runs (user)',
            'CREATE INDEX idx_ai_model_runs_course ON ai_model_runs (course_id)',
            'CREATE INDEX idx_ai_model_runs_created ON ai_model_runs (created)',
          ],
        })
        app.save(collection)
      }
    } catch (err) {
      console.warn('Erro ao criar coleção ai_model_runs:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('ai_model_runs')
      if (col) app.delete(col)
    } catch {}
  },
)
