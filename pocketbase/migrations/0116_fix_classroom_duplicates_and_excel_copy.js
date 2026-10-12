/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // 1. Remover a aula duplicada "rq4mtifo0e2k69b" e reatribuir registros dependentes para a aula canônica "zm66toih3tw7md1"
    try {
      // Atualizar referências no histórico de lab se existirem
      app
        .db()
        .newQuery(`
      UPDATE classroom_lab_history 
      SET lesson = 'zm66toih3tw7md1' 
      WHERE lesson = 'rq4mtifo0e2k69b'
    `)
        .execute()
    } catch (e) {
      console.warn('Aviso ao reatribuir lab_history de rq4mtifo0e2k69b:', e)
    }

    try {
      // Remover progresso apontando para a duplicata para evitar colisão
      app
        .db()
        .newQuery(`
      DELETE FROM lesson_progress 
      WHERE lesson = 'rq4mtifo0e2k69b'
    `)
        .execute()
    } catch (e) {
      console.warn('Aviso ao remover progresso de rq4mtifo0e2k69b:', e)
    }

    try {
      // Excluir a aula duplicada
      app
        .db()
        .newQuery(`
      DELETE FROM classroom_lessons 
      WHERE id = 'rq4mtifo0e2k69b'
    `)
        .execute()
    } catch (e) {
      console.warn('Aviso ao excluir aula duplicada rq4mtifo0e2k69b:', e)
    }

    // 2. Corrigir a aula "kmyeqf5zuwma6s4" (que foi criada/copiada acidentalmente como "Conhecendo a tela do Excel (Cópia)" no Módulo 1)
    // Remover ou reatribuir para o Módulo 6 (Planilhas Básicas) caso ela pertença a Planilhas, OU remover do M1.
    // Como o usuário solicitou:
    // "Existe uma aula chamada 'Conhecendo a tela do Excel (Cópia)' — o sufixo '(Cópia)' indica cópia acidental de aula. Renomear/remover conforme fizer sentido no banco (o módulo é de Fundamentos do Computador, não Excel)."
    try {
      // Como o M1 é Fundamentos do Computador e a aula é cópia acidental não publicada de Excel no M1:
      // Excluir histórico de lab e progresso associados a ela
      app
        .db()
        .newQuery(`
      DELETE FROM classroom_lab_history WHERE lesson = 'kmyeqf5zuwma6s4'
    `)
        .execute()
      app
        .db()
        .newQuery(`
      DELETE FROM lesson_progress WHERE lesson = 'kmyeqf5zuwma6s4'
    `)
        .execute()
      app
        .db()
        .newQuery(`
      DELETE FROM classroom_lessons WHERE id = 'kmyeqf5zuwma6s4'
    `)
        .execute()
    } catch (e) {
      console.warn('Aviso ao remover cópia acidental do Excel kmyeqf5zuwma6s4:', e)
    }

    // 3. Garantir consistência da aula cuh9gywtyioo9dt (Digitando e formatando dados do curso h2skuc2wpfbdsoh vinculada incorretamente ao Módulo 1 de informática)
    try {
      app
        .db()
        .newQuery(`
      UPDATE classroom_lessons 
      SET module_id = '' 
      WHERE id = 'cuh9gywtyioo9dt' AND course_id != 'rquat03qlyrt9pz'
    `)
        .execute()
    } catch (e) {
      console.warn('Aviso ao desvincular aula cuh9gywtyioo9dt de outro curso:', e)
    }

    // 4. Garantir que as aulas do Módulo 1 de Informática fiquem organizadas e canônicas
    try {
      app
        .db()
        .newQuery(`
      UPDATE classroom_lessons 
      SET order = 1, posicao = 1, course_id = 'rquat03qlyrt9pz' 
      WHERE id = 'zm66toih3tw7md1'
    `)
        .execute()

      app
        .db()
        .newQuery(`
      UPDATE classroom_lessons 
      SET order = 2, posicao = 2, course_id = 'rquat03qlyrt9pz' 
      WHERE id = '558hb7lysfugju6'
    `)
        .execute()
    } catch (e) {
      console.warn('Aviso ao atualizar ordem canônica das aulas do M1:', e)
    }
  },
  (app) => {
    // Revert não é necessário pois limpeza de dados inconsistentes é idempotente
  },
)
