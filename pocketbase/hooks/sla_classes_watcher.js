// Hook agendado para monitoramento de SLA das turmas (course_classes)
// Executa a cada 15 minutos:
// 1. SLA de Chamada: aula de class_lessons com status 'concluida' há mais de sla_attendance_hours sem presença em attendance_records.
// 2. SLA de Feedback: submissões em lesson_submissions pendentes (sem feedback preenchido) há mais de sla_feedback_hours.
// 3. Cria tarefa em staff_tasks com queue_name='sla_turmas', priority='P2', dedup_key no metadata. Idempotente.

cronAdd('sla-classes-watcher', '*/15 * * * *', () => {
  try {
    // 1. Buscar todas as turmas com SLA ativado
    let activeClasses = []
    try {
      activeClasses = $app.findRecordsByFilter(
        'course_classes',
        'sla_enabled = true',
        'created',
        200,
        0,
      )
    } catch (e) {
      console.warn('[sla-classes-watcher] Erro ao buscar course_classes:', e)
      return
    }

    if (!activeClasses || activeClasses.length === 0) {
      return
    }

    const nowMs = Date.now()
    const staffTasksCol = $app.findCollectionByNameOrId('staff_tasks')

    for (let c = 0; c < activeClasses.length; c++) {
      const cls = activeClasses[c]
      const classId = cls.id
      const className = cls.getString('name') || 'Turma Sem Nome'
      const teacherId = cls.getString('teacher') || ''

      const slaAttendanceHours = cls.getInt('sla_attendance_hours') || 24
      const slaFeedbackHours = cls.getInt('sla_feedback_hours') || 48

      // ==========================================
      // A) SLA DE CHAMADA
      // ==========================================
      try {
        const finishedLessons = $app.findRecordsByFilter(
          'class_lessons',
          'class = "' + classId + '" && status = "concluida"',
          '-ended_at,-updated',
          100,
          0,
        )

        for (let l = 0; l < finishedLessons.length; l++) {
          const lesson = finishedLessons[l]
          const lessonId = lesson.id
          const lessonTitle = lesson.getString('title') || 'Aula sem título'

          // Determinar marco temporal da conclusão da aula
          const endedAtStr =
            lesson.getString('ended_at') ||
            lesson.getString('updated') ||
            lesson.getString('created')

          if (!endedAtStr) continue

          const endedAtMs = new Date(endedAtStr).getTime()
          if (isNaN(endedAtMs)) continue

          const hoursElapsed = (nowMs - endedAtMs) / (1000 * 60 * 60)

          // Só alerta se tiver estourado as slaAttendanceHours
          if (hoursElapsed > slaAttendanceHours) {
            // Verificar se há registros em attendance_records para esta turma e aula
            // Nota: attendance_records tem campos (class, user, date, status).
            // A data da chamada deve corresponder à data da aula ou deve haver chamadas registradas na turma.
            // Para ser preciso: checar se há attendance_records com class=classId
            // Se a aula possui scheduled_date ou endedAtStr, verificamos na data correspondente (dia).
            const lessonDateStr = (lesson.getString('scheduled_date') || endedAtStr).slice(0, 10)
            let records = []
            try {
              records = $app.findRecordsByFilter(
                'attendance_records',
                'class = "' +
                  classId +
                  '" && date >= "' +
                  lessonDateStr +
                  ' 00:00:00.000Z" && date <= "' +
                  lessonDateStr +
                  ' 23:59:59.999Z"',
                'created',
                1,
                0,
              )
            } catch (_) {}

            // Se não encontrou por data exata, checar se há algum registro geral da turma no dia da conclusão
            if (records.length === 0) {
              const endedDateDay = endedAtStr.slice(0, 10)
              if (endedDateDay !== lessonDateStr) {
                try {
                  records = $app.findRecordsByFilter(
                    'attendance_records',
                    'class = "' +
                      classId +
                      '" && date >= "' +
                      endedDateDay +
                      ' 00:00:00.000Z" && date <= "' +
                      endedDateDay +
                      ' 23:59:59.999Z"',
                    'created',
                    1,
                    0,
                  )
                } catch (_) {}
              }
            }

            // Se ainda assim não houver registro nenhum de chamada para essa aula/data
            if (records.length === 0) {
              const dedupKey = classId + '_' + lessonId + '_chamada'

              // Verificar idempotência: não duplicar em staff_tasks
              let existingTasks = []
              try {
                existingTasks = $app.findRecordsByFilter(
                  'staff_tasks',
                  'queue_name = "sla_turmas" && metadata ~ "' + dedupKey + '"',
                  'created',
                  1,
                  0,
                )
              } catch (checkErr) {
                console.warn('[sla-classes-watcher] Erro ao checar dedup_key de chamada:', checkErr)
              }

              if (existingTasks.length === 0) {
                const dueDateIso = new Date(nowMs + 24 * 60 * 60 * 1000).toISOString()
                const task = new Record(staffTasksCol, {
                  title: 'SLA de Chamada estourado: ' + className + ' — ' + lessonTitle,
                  description:
                    'A aula "' +
                    lessonTitle +
                    '" da turma "' +
                    className +
                    '" foi concluída há mais de ' +
                    slaAttendanceHours +
                    'h (' +
                    Math.round(hoursElapsed) +
                    'h decorridas) e não possui chamada registrada em attendance_records.',
                  priority: 'P2',
                  queue_name: 'sla_turmas',
                  trigger_reason: 'sla_chamada_estourado',
                  sla_hours: slaAttendanceHours,
                  due_date: dueDateIso,
                  status: 'aberta',
                  assigned_to: teacherId || '',
                  attempts_count: 0,
                  metadata: {
                    dedup_key: dedupKey,
                    class_id: classId,
                    class_name: className,
                    lesson_id: lessonId,
                    lesson_title: lessonTitle,
                    tipo: 'chamada',
                    hours_elapsed: Math.round(hoursElapsed * 10) / 10,
                    sla_limit_hours: slaAttendanceHours,
                  },
                })
                $app.save(task)
                console.log(
                  '[sla-classes-watcher] Tarefa de SLA de Chamada criada para turma ' +
                    className +
                    ' (aula: ' +
                    lessonTitle +
                    ')',
                )
              }
            }
          }
        }
      } catch (attErr) {
        console.warn(
          '[sla-classes-watcher] Erro no SLA de Chamada da turma ' + classId + ':',
          attErr,
        )
      }

      // ==========================================
      // B) SLA DE FEEDBACK
      // ==========================================
      try {
        // Alunos matriculados na turma
        let enrollments = []
        try {
          enrollments = $app.findRecordsByFilter(
            'enrollments',
            'class = "' + classId + '"',
            'created',
            200,
            0,
          )
        } catch (_) {}

        if (enrollments && enrollments.length > 0) {
          const studentIds = []
          for (let eIdx = 0; eIdx < enrollments.length; eIdx++) {
            const sid = enrollments[eIdx].getString('student')
            if (sid && studentIds.indexOf(sid) === -1) {
              studentIds.push(sid)
            }
          }

          if (studentIds.length > 0) {
            // Montar filtro de submissões pendentes desses alunos
            // Submissões pendentes: feedback vazio/nulo e status != 'avaliado'
            const userFilterParts = []
            for (let u = 0; u < Math.min(studentIds.length, 50); u++) {
              userFilterParts.push('user = "' + studentIds[u] + '"')
            }
            const userFilterSql = '(' + userFilterParts.join(' || ') + ')'

            let submissions = []
            try {
              submissions = $app.findRecordsByFilter(
                'lesson_submissions',
                userFilterSql + ' && status != "avaliado" && feedback = ""',
                '-created',
                100,
                0,
              )
            } catch (_) {}

            for (let sIdx = 0; sIdx < submissions.length; sIdx++) {
              const sub = submissions[sIdx]
              const subId = sub.id
              const subLessonId =
                sub.getString('lesson_id') || sub.getString('assignment_id') || 'geral'
              const subCreatedStr = sub.getString('created')

              if (!subCreatedStr) continue
              const subCreatedMs = new Date(subCreatedStr).getTime()
              if (isNaN(subCreatedMs)) continue

              const subHoursElapsed = (nowMs - subCreatedMs) / (1000 * 60 * 60)

              if (subHoursElapsed > slaFeedbackHours) {
                const dedupKey = classId + '_' + subLessonId + '_feedback'

                // Verificar se já existe tarefa com este dedup_key em staff_tasks
                let existingTasks = []
                try {
                  existingTasks = $app.findRecordsByFilter(
                    'staff_tasks',
                    'queue_name = "sla_turmas" && metadata ~ "' + dedupKey + '"',
                    'created',
                    1,
                    0,
                  )
                } catch (checkErr) {
                  console.warn(
                    '[sla-classes-watcher] Erro ao checar dedup_key de feedback:',
                    checkErr,
                  )
                }

                if (existingTasks.length === 0) {
                  const dueDateIso = new Date(nowMs + 24 * 60 * 60 * 1000).toISOString()
                  const studentId = sub.getString('user')

                  const task = new Record(staffTasksCol, {
                    title: 'SLA de Feedback estourado: ' + className + ' — Aula ' + subLessonId,
                    description:
                      'A submissão do aluno na turma "' +
                      className +
                      '" está pendente de feedback há mais de ' +
                      slaFeedbackHours +
                      'h (' +
                      Math.round(subHoursElapsed) +
                      'h decorridas).',
                    priority: 'P2',
                    queue_name: 'sla_turmas',
                    trigger_reason: 'sla_feedback_estourado',
                    sla_hours: slaFeedbackHours,
                    due_date: dueDateIso,
                    status: 'aberta',
                    student: studentId || '',
                    assigned_to: teacherId || '',
                    attempts_count: 0,
                    metadata: {
                      dedup_key: dedupKey,
                      class_id: classId,
                      class_name: className,
                      lesson_id: subLessonId,
                      submission_id: subId,
                      student_id: studentId,
                      tipo: 'feedback',
                      hours_elapsed: Math.round(subHoursElapsed * 10) / 10,
                      sla_limit_hours: slaFeedbackHours,
                    },
                  })
                  $app.save(task)
                  console.log(
                    '[sla-classes-watcher] Tarefa de SLA de Feedback criada para turma ' +
                      className +
                      ' (submissão: ' +
                      subId +
                      ')',
                  )
                }
              }
            }
          }
        }
      } catch (feedErr) {
        console.warn(
          '[sla-classes-watcher] Erro no SLA de Feedback da turma ' + classId + ':',
          feedErr,
        )
      }
    }
  } catch (err) {
    console.error('[sla-classes-watcher] Erro geral no cron:', err)
  }
})
