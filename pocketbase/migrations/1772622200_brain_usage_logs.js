/// <reference path="../types.d.ts" />

// Coleção de métricas de uso da busca do Segundo Cérebro (MagicAuthor).
// Um registro por execução de busca com debounce concluído (termo não vazio).
// Idempotente: se a coleção já existe, não recria nada. Também relaxa as
// regras de LEITURA de brain_saved_searches para qualquer usuário autenticado
// (criação/edição/exclusão continuam restritas ao dono), permitindo o painel
// de Métricas de Busca agregar o total de buscas salvas.
migrate(
  (app) => {
    try {
      const usersCol = app.findCollectionByNameOrId('users')

      let usageCol
      try {
        usageCol = app.findCollectionByNameOrId('brain_usage_logs')
      } catch {
        usageCol = null
      }

      if (!usageCol) {
        const collection = new Collection({
          name: 'brain_usage_logs',
          type: 'base',
          // Leitura aberta a usuários autenticados (agregação no painel admin);
          // escrita apenas do próprio usuário logado.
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
              name: 'term',
              type: 'text',
              required: true,
            },
            {
              name: 'sources',
              type: 'text',
            },
            {
              name: 'period',
              type: 'text',
            },
            {
              name: 'sort',
              type: 'text',
            },
            {
              name: 'results_count',
              type: 'number',
              onlyInt: true,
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
            'CREATE INDEX idx_brain_usage_logs_user ON brain_usage_logs (user)',
            'CREATE INDEX idx_brain_usage_logs_created ON brain_usage_logs (created)',
            'CREATE INDEX idx_brain_usage_logs_term ON brain_usage_logs (term)',
          ],
        })
        app.save(collection)
      }

      // Relaxa SOMENTE as regras de leitura das buscas salvas (idempotente):
      // o painel de Métricas de Busca precisa do total e da distribuição por
      // usuário; o dono continua sendo o único a criar/editar/excluir.
      try {
        const savedCol = app.findCollectionByNameOrId('brain_saved_searches')
        if (savedCol) {
          savedCol.listRule = "@request.auth.id != ''"
          savedCol.viewRule = "@request.auth.id != ''"
          app.save(savedCol)
        }
      } catch {
        // coleção ainda não existe nesta cópia: nada a fazer
      }
    } catch (err) {
      console.warn('Erro ao criar coleção brain_usage_logs:', err)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('brain_usage_logs')
      if (col) app.delete(col)
    } catch {}
    try {
      const savedCol = app.findCollectionByNameOrId('brain_saved_searches')
      if (savedCol) {
        savedCol.listRule = "@request.auth.id != '' && user = @request.auth.id"
        savedCol.viewRule = "@request.auth.id != '' && user = @request.auth.id"
        app.save(savedCol)
      }
    } catch {}
  },
)
