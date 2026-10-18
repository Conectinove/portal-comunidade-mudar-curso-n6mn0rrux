// pocketbase/migrations/0159_remove_duplicate_turma1_redacao.js
migrate(
  (app) => {
    const courseId = '6n4wg8xsbbsgb4j'
    const duplicateClassId = 'er74nkiwlas9wx7'
    const oficialClassId = 'rgxz2j1j4mg1rr3'

    console.log('Migração 0159: Iniciando remoção segura da turma duplicada er74nkiwlas9wx7...')

    // 1. Remanejar matrículas (enrollments) se houver alguma vinculada à turma duplicada
    if (app.hasTable('enrollments')) {
      try {
        const enrollments = app.findRecordsByFilter(
          'enrollments',
          'class = {:cid}',
          'created',
          200,
          0,
          { cid: duplicateClassId },
        )
        if (enrollments && enrollments.length > 0) {
          console.log(
            `Migração 0159: Encontrada(s) ${enrollments.length} matrícula(s) para remanejar para a turma oficial ${oficialClassId}.`,
          )
          for (const enr of enrollments) {
            try {
              enr.set('class', oficialClassId)
              app.save(enr)
              console.log(`Migração 0159: Matrícula ${enr.id} remanejada com sucesso.`)
            } catch (errEnr) {
              console.warn(`Migração 0159: Erro ao remanejar matrícula ${enr.id}:`, errEnr)
            }
          }
        } else {
          console.log('Migração 0159: Nenhuma matrícula vinculada à turma duplicada.')
        }
      } catch (errFindEnr) {
        console.warn('Migração 0159: Aviso na verificação de enrollments:', errFindEnr)
      }
    }

    // 2. Limpar presenças (attendance_records) vinculadas à turma duplicada
    if (app.hasTable('attendance_records')) {
      try {
        const attRecords = app.findRecordsByFilter(
          'attendance_records',
          'class = {:cid}',
          'created',
          200,
          0,
          { cid: duplicateClassId },
        )
        if (attRecords && attRecords.length > 0) {
          console.log(
            `Migração 0159: Removendo ${attRecords.length} registro(s) de presença da turma duplicada.`,
          )
          for (const att of attRecords) {
            try {
              app.delete(att)
            } catch (errAtt) {
              console.warn(`Migração 0159: Erro ao deletar attendance_record ${att.id}:`, errAtt)
            }
          }
        }
      } catch (errFindAtt) {
        console.warn('Migração 0159: Aviso na verificação de attendance_records:', errFindAtt)
      }
    }

    // 3. Limpar mensagens de chat da turma (live_room_messages) vinculadas à turma duplicada
    if (app.hasTable('live_room_messages')) {
      try {
        const chatMsgs = app.findRecordsByFilter(
          'live_room_messages',
          'class = {:cid}',
          'created',
          200,
          0,
          { cid: duplicateClassId },
        )
        if (chatMsgs && chatMsgs.length > 0) {
          console.log(
            `Migração 0159: Removendo ${chatMsgs.length} mensagem(ns) de chat da turma duplicada.`,
          )
          for (const msg of chatMsgs) {
            try {
              app.delete(msg)
            } catch (errMsg) {
              console.warn(`Migração 0159: Erro ao deletar live_room_message ${msg.id}:`, errMsg)
            }
          }
        }
      } catch (errFindMsg) {
        console.warn('Migração 0159: Aviso na verificação de live_room_messages:', errFindMsg)
      }
    }

    // 4. Limpar eventos de sala ao vivo (live_room_events) vinculados à turma duplicada
    if (app.hasTable('live_room_events')) {
      try {
        const events = app.findRecordsByFilter(
          'live_room_events',
          'class = {:cid}',
          'created',
          200,
          0,
          { cid: duplicateClassId },
        )
        if (events && events.length > 0) {
          console.log(
            `Migração 0159: Removendo ${events.length} evento(s) de live_room_events da turma duplicada.`,
          )
          for (const ev of events) {
            try {
              app.delete(ev)
            } catch (errEv) {
              console.warn(`Migração 0159: Erro ao deletar live_room_event ${ev.id}:`, errEv)
            }
          }
        }
      } catch (errFindEv) {
        console.warn('Migração 0159: Aviso na verificação de live_room_events:', errFindEv)
      }
    }

    // 5. Limpar aulas espelhadas (class_lessons) vinculadas exclusivamente à turma duplicada
    if (app.hasTable('class_lessons')) {
      try {
        const classLessons = app.findRecordsByFilter(
          'class_lessons',
          'class = {:cid}',
          'created',
          200,
          0,
          { cid: duplicateClassId },
        )
        if (classLessons && classLessons.length > 0) {
          console.log(
            `Migração 0159: Removendo ${classLessons.length} aula(s) espelhada(s) em class_lessons da turma duplicada.`,
          )
          for (const cl of classLessons) {
            try {
              app.delete(cl)
            } catch (errCl) {
              console.warn(`Migração 0159: Erro ao deletar class_lesson ${cl.id}:`, errCl)
            }
          }
        }
      } catch (errFindCl) {
        console.warn('Migração 0159: Aviso na verificação de class_lessons:', errFindCl)
      }
    }

    // 6. Excluir o registro er74nkiwlas9wx7 de course_classes
    if (app.hasTable('course_classes')) {
      try {
        const targetClass = app.findRecordById('course_classes', duplicateClassId)
        if (targetClass) {
          const classCourse = String(targetClass.get('course') || '')
          // Trava de segurança adicional: confirmar que pertence ao curso de Redação 1000
          if (classCourse === courseId) {
            app.delete(targetClass)
            console.log(
              `Migração 0159: Turma duplicada ${duplicateClassId} ("${targetClass.get('name')}") excluída com sucesso de course_classes.`,
            )
          } else {
            console.warn(
              `Migração 0159: Abortando deleção de ${duplicateClassId}: pertence ao curso ${classCourse}, não a ${courseId}.`,
            )
          }
        } else {
          console.log(
            `Migração 0159: Registro ${duplicateClassId} já não existe em course_classes (operação idempotente).`,
          )
        }
      } catch (errDelClass) {
        console.log(
          `Migração 0159: Registro ${duplicateClassId} não localizado ou já removido:`,
          errDelClass,
        )
      }
    }

    console.log('Migração 0159 finalizada com sucesso.')
  },
  (app) => {
    // Reversão segura / no-op: a deleção pontual da turma duplicada não deve ser recriada automaticamente
  },
)
