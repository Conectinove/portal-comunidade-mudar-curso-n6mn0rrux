// pocketbase/migrations/0184_reset_classroom_lesson_progress.js
// Zera todos os registros de progresso dos alunos em aulas/módulos (lesson_progress)
// Mantém usuários, cursos, módulos, turmas e matrículas 100% intactos.
// Idempotente: se já estiver vazio ou não houver registros, executa sem erros (no-op).

migrate(
  (app) => {
    let deletedCount = 0
    try {
      const records = app.findRecordsByFilter('lesson_progress', 'id != ""', '-created', 5000, 0)
      for (const rec of records) {
        try {
          app.delete(rec)
          deletedCount++
        } catch (err) {
          console.warn('[0184_reset_progress] Falha ao deletar registro ' + rec.id + ':', err)
        }
      }
      console.log(
        '[0184_reset_progress] Sucesso: ' +
          deletedCount +
          ' registros de progresso de aulas zerados.',
      )
    } catch (err) {
      console.log('[0184_reset_progress] Coleção lesson_progress vazia ou erro ao consultar:', err)
    }
  },
  (_app) => {
    // Reversão não necessária para limpeza de progresso
  },
)
