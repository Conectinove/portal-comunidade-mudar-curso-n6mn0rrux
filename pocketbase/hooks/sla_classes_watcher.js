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
    const notifCol = $app.findCollectionByNameOrId('notifications')

    // Helper: verificar se aluno pode receber notificação segundo limites da Jornada (Spec §7)
    // - Silêncio: 20h às 8h
    // - Máx 2 notificações no dia
    // - Máx 5 notificações nos últimos 7 dias
    // - Não pausado
    function canNotifyStudent(studentId) {
      if (!studentId) return false
      try {
        const currentHour = new Date().getHours() // 0-23
        let quietStart = 20
        let quietEnd = 8
        let maxDaily = 2
        let pausedUntil = null

        try {
          const prefRecord = $app.findFirstRecordByFilter(
            'notification_preferences',
            'user = "' + studentId + '"',
          )
          if (prefRecord) {
            const rawPrefs = prefRecord.get('preferences') || {}
            if (rawPrefs.quiet_hours_start !== undefined)
              quietStart = Number(rawPrefs.quiet_hours_start)
            if (rawPrefs.quiet_hours_end !== undefined) quietEnd = Number(rawPrefs.quiet_hours_end)
            if (rawPrefs.max_daily_promos !== undefined)
              maxDaily = Number(rawPrefs.max_daily_promos)
            if (rawPrefs.paused_until) pausedUntil = rawPrefs.paused_until
            if (rawPrefs.portal_enabled === false) return false
          }
        } catch (_) {}

        if (pausedUntil && new Date(pausedUntil).getTime() > nowMs) {
          return false
        }

        const isQuietTime =
          quietStart > quietEnd
            ? currentHour >= quietStart || currentHour < quietEnd
            : currentHour >= quietStart && currentHour < quietEnd
        if (isQuietTime) {
          return false
        }

        const todayPrefix = new Date().toISOString().slice(0, 10)
        const sevenDaysAgoIso = new Date(nowMs - 7 * 24 * 60 * 60 * 1000).toISOString()

        let recentNotifs = []
        try {
          recentNotifs = $app.findRecordsByFilter(
            'notifications',
            'user = "' + studentId + '" && created >= "' + sevenDaysAgoIso + '"',
            '-created',
            20,
            0,
          )
        } catch (_) {}

        let sentToday = 0
        for (let i = 0; i < recentNotifs.length; i++) {
          const cStr = recentNotifs[i].getString('created') || ''
          if (cStr.indexOf(todayPrefix) === 0) {
            sentToday++
          }
        }

        if (sentToday >= maxDaily) return false
        if (recentNotifs.length >= 5) return false

        return true
      } catch (checkErr) {
        console.warn(
          '[sla-classes-watcher] Erro ao validar limites de notificação do aluno:',
          checkErr,
        )
        return true
      }
    }

    // Helper: notificar aluno na coleção `notifications` com deduplicação por turma+aula+aluno
    function notifyStudentIfEligible(studentId, dedupSubstr, title, body) {
      if (!studentId || !canNotifyStudent(studentId)) {
        return false
      }
      try {
        // Checar se já existe notificação com o mesmo dedupSubstr no body ou title
        const existing = $app.findRecordsByFilter(
          'notifications',
          'user = "' +
            studentId +
            '" && (body ~ "' +
            dedupSubstr +
            '" || title ~ "' +
            dedupSubstr +
            '")',
          '-created',
          1,
          0,
        )
        if (existing && existing.length > 0) {
          return false
        }

        const notifRecord = new Record(notifCol, {
          user: studentId,
          title: title,
          body: body + ' [ref:' + dedupSubstr + ']',
          read: false,
        })
        $app.save(notifRecord)
        console.log(
          '[sla-classes-watcher] Notificação gravada para aluno ' + studentId + ': ' + title,
        )
        return true
      } catch (err) {
        console.warn('[sla-classes-watcher] Falha ao criar notificação para aluno:', err)
        return false
      }
    }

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

            // 1. Notificar ALUNOS matriculados se a chamada estiver em aberto para eles
            // Buscar alunos matriculados na turma
            let classEnrollments = []
            try {
              classEnrollments = $app.findRecordsByFilter(
                'enrollments',
                'class = "' + classId + '"',
                'created',
                200,
                0,
              )
            } catch (_) {}

            for (let eIdx = 0; eIdx < classEnrollments.length; eIdx++) {
              const enrolledStudentId = classEnrollments[eIdx].getString('student')
              if (!enrolledStudentId) continue

              // Checar se este aluno especificamente tem presença registrada nesta aula/data
              let studentAtt = []
              try {
                studentAtt = $app.findRecordsByFilter(
                  'attendance_records',
                  'class = "' +
                    classId +
                    '" && user = "' +
                    enrolledStudentId +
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

              // Se não achou na data programada, tentar na data de término
              if (studentAtt.length === 0) {
                const endedDateDay = endedAtStr.slice(0, 10)
                if (endedDateDay !== lessonDateStr) {
                  try {
                    studentAtt = $app.findRecordsByFilter(
                      'attendance_records',
                      'class = "' +
                        classId +
                        '" && user = "' +
                        enrolledStudentId +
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

              // Se o aluno ainda não tem registro de presença
              if (studentAtt.length === 0) {
                const dedupStudentKey =
                  'sla_att_' + classId + '_' + lessonId + '_' + enrolledStudentId
                notifyStudentIfEligible(
                  enrolledStudentId,
                  dedupStudentKey,
                  '📋 Chamada em aberto: ' + lessonTitle,
                  'A aula "' +
                    lessonTitle +
                    '" da sua turma "' +
                    className +
                    '" foi finalizada. Registre sua presença na sala de aula ou assista à gravação para manter sua frequência em dia!',
                )
              }
            }

            // 2. Notificação interna em staff_tasks para a equipe (mantido)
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
                const studentId = sub.getString('user')

                // 1. Notificar o ALUNO convidando a enviar atividade/comentário adicional ou acompanhar
                if (studentId) {
                  const dedupStudentFeedbackKey =
                    'sla_feed_' + classId + '_' + subLessonId + '_' + studentId
                  notifyStudentIfEligible(
                    studentId,
                    dedupStudentFeedbackKey,
                    '✍️ Atualização da sua atividade: ' + className,
                    'Sua atividade na turma "' +
                      className +
                      '" (Aula ' +
                      subLessonId +
                      ') está em análise pedagógica. Se desejar, revise seus comentários ou envie detalhes adicionais pela sala de aula!',
                  )
                }

                // 2. Verificar se já existe tarefa com este dedup_key em staff_tasks (mantido para equipe)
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
