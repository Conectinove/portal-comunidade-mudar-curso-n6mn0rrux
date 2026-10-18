/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    const wordCourseSlug = 'microsoft-word'
    const targetTitle = 'Layout de página (Cópia)'
    const originalTitle = 'Layout de página'

    console.log(
      'Migração 0163: Iniciando verificação e remoção da aula duplicata "' + targetTitle + '"...',
    )

    // Se a tabela classroom_lessons não existir (banco vazio), operação é no-op
    if (!app.hasTable('classroom_lessons')) {
      console.log('Migração 0163: classroom_lessons não existe, no-op.')
      return
    }

    // 1. Identificar o curso Microsoft Word se a tabela courses existir
    let wordCourseId = 'jnoyltjhva549ra'
    if (app.hasTable('courses')) {
      try {
        const wordCourse = app.findFirstRecordByData('courses', 'slug', wordCourseSlug)
        if (wordCourse && wordCourse.id) {
          wordCourseId = wordCourse.id
        }
      } catch (_) {
        // Mantém o id conhecido jnoyltjhva549ra
      }
    }

    // 2. Localizar a aula duplicada estritamente com os critérios do chamado:
    // - Título exatamente "Layout de página (Cópia)"
    // - published = false
    // - curso de Word (course_id = wordCourseId)
    let duplicateRecords = []
    try {
      duplicateRecords = app.findRecordsByFilter(
        'classroom_lessons',
        'title = {:targetTitle} && published = false && course_id = {:courseId}',
        '-created',
        20,
        0,
        {
          targetTitle: targetTitle,
          courseId: wordCourseId,
        },
      )
    } catch (errFind) {
      console.warn('Migração 0163: Erro ao buscar registros duplicados:', errFind)
    }

    if (!duplicateRecords || duplicateRecords.length === 0) {
      console.log(
        'Migração 0163: Nenhuma aula duplicada encontrada para "' +
          targetTitle +
          '". Idempotência garantida.',
      )
      return
    }

    for (const dup of duplicateRecords) {
      const dupId = dup.id
      const dupTitle = String(dup.get('title') || '')
      const isPublished = Boolean(dup.get('published'))
      const dupCourseId = String(dup.get('course_id') || '')

      // Verificação defensiva extra: NUNCA excluir a aula original "Layout de página"
      if (dupTitle === originalTitle || dupTitle !== targetTitle) {
        console.warn(
          'Migração 0163: ALERTA DE SEGURANÇA! Registro ' +
            dupId +
            ' possui título "' +
            dupTitle +
            '". Remoção abortada para este registro.',
        )
        continue
      }
      if (isPublished) {
        console.warn(
          'Migração 0163: ALERTA DE SEGURANÇA! Registro ' +
            dupId +
            ' está publicado. Remoção abortada.',
        )
        continue
      }
      if (dupCourseId !== wordCourseId) {
        console.warn(
          'Migração 0163: ALERTA DE SEGURANÇA! Registro ' +
            dupId +
            ' pertence ao curso ' +
            dupCourseId +
            ', não ao Word. Remoção abortada.',
        )
        continue
      }

      console.log(
        'Migração 0163: Validada aula duplicada para exclusão: id=' +
          dupId +
          ', title="' +
          dupTitle +
          '", created=' +
          dup.get('created'),
      )

      // 3. Checagem de vínculos antes da exclusão
      // a) lesson_progress
      if (app.hasTable('lesson_progress')) {
        try {
          const progressCount = app.countRecords('lesson_progress', 'lesson = {:lessonId}', {
            lessonId: dupId,
          })
          if (progressCount > 0) {
            throw new Error(
              'Migração 0163 ABORTADA: A aula duplicada ' +
                dupId +
                ' possui ' +
                progressCount +
                ' registros em lesson_progress.',
            )
          }
        } catch (errProgress) {
          if (String(errProgress).includes('ABORTADA')) {
            throw errProgress
          }
        }
      }

      // b) lesson_submissions
      if (app.hasTable('lesson_submissions')) {
        try {
          const submissionsCount = app.countRecords(
            'lesson_submissions',
            'lesson_id = {:lessonId}',
            { lessonId: dupId },
          )
          if (submissionsCount > 0) {
            throw new Error(
              'Migração 0163 ABORTADA: A aula duplicada ' +
                dupId +
                ' possui ' +
                submissionsCount +
                ' submissões de alunos vinculadas.',
            )
          }
        } catch (errSubmissions) {
          if (String(errSubmissions).includes('ABORTADA')) {
            throw errSubmissions
          }
        }
      }

      // c) classroom_lab_history (se houver histórico de teste isolado, limpar defensivamente)
      if (app.hasTable('classroom_lab_history')) {
        try {
          const labHistory = app.findRecordsByFilter(
            'classroom_lab_history',
            'lesson = {:lessonId}',
            '-created',
            50,
            0,
            { lessonId: dupId },
          )
          if (labHistory && labHistory.length > 0) {
            console.log(
              'Migração 0163: Removendo ' +
                labHistory.length +
                ' registro(s) de lab_history da duplicata ' +
                dupId,
            )
            for (const h of labHistory) {
              try {
                app.delete(h)
              } catch (_) {}
            }
          }
        } catch (_) {}
      }

      // 4. Excluir a aula duplicada
      try {
        app.delete(dup)
        console.log('Migração 0163: Aula duplicada ' + dupId + ' excluída com sucesso.')
      } catch (errDelete) {
        console.error('Migração 0163: Erro ao excluir aula duplicada ' + dupId + ':', errDelete)
        throw errDelete
      }
    }

    console.log('Migração 0163 concluída com sucesso.')
  },
  (app) => {
    // Reversão no-op: exclusão de cópia pontual não deve ser recriada automaticamente
  },
)
