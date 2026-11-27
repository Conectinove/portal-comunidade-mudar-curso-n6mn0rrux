/**
 * Hook Servidor: Alertas de Prazo do Playbook do Aluno (PocketBase JSVM)
 * FRENTE 2:
 *   - Ao gravar/atualizar um registro em student_playbooks, varre os itens
 *     (micro_habitos, plano_acao_60_dias, custom_sections) procurando prazos
 *     nos próximos 3 dias (ou já vencidos) em itens ainda não concluídos.
 *   - Cria notificação na coleção `notifications` (a mesma usada pelo
 *     NotificationCenter do sino e pelo hook de notícias).
 *   - Deduplicação: a notificação leva o marcador 'playbook_deadline:<itemId>:<prazo>'
 *     no campo `type` — se já existe notificação com o mesmo type estendido,
 *     não cria outra.
 *
 * Regras PocketBase v0.23 JSVM: TODA a lógica vive DENTRO dos callbacks
 * (o JSVM roda callbacks em pool separado — declarações top-level não são
 * visíveis dentro deles, causando ReferenceError). Gatilhos usam
 * onRecordAfterCreateSuccess / onRecordAfterUpdateSuccess (v0.23+).
 */

onRecordAfterCreateSuccess('student_playbooks', (e) => {
  try {
    const playbookRec = e.record
    const jsonFields = ['micro_habitos', 'plano_acao_60_dias', 'custom_sections']

    for (const f of jsonFields) {
      let arr = null
      try {
        const raw = playbookRec.getString(f)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) arr = parsed
          else if (parsed && typeof parsed === 'object') {
            // custom_sections: objeto com seções -> usar array de itens, se houver
            if (Array.isArray(parsed.items)) arr = parsed.items
          }
        }
      } catch (_) {
        arr = null
      }
      if (!arr) continue

      for (const it of arr) {
        try {
          if (!it || typeof it !== 'object') continue
          const prazo = it.prazo || it.deadline || it.due_date || it.dueDate || it.data_prazo || ''
          if (!prazo) continue
          const itemId = String(it.id || it.item_id || it.itemId || f + '_' + Math.random())
          const done = !!(
            it.concluido ||
            it.concluído ||
            it.done ||
            it.completed ||
            it.is_done ||
            it.isDone
          )
          if (done) continue
          const titulo = String(
            it.titulo || it.title || it.nome || it.texto || it.description || 'Item do playbook',
          ).slice(0, 120)

          const userId = playbookRec.getString('user')
          if (!userId) continue

          const now = new Date()
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          const prazoDate = new Date(String(prazo).slice(0, 10) + 'T00:00:00')
          if (isNaN(prazoDate.getTime())) continue

          const diffDays = Math.floor((prazoDate.getTime() - startOfToday.getTime()) / 86400000)
          // janela: vencido (diff < 0) ou nos próximos 3 dias (0 <= diff <= 3)
          if (diffDays > 3) continue

          const dedupType = 'playbook_deadline:' + itemId + ':' + String(prazo).slice(0, 10)

          // Deduplicação: já existe notificação com este marcador?
          const existing = $app.findRecordsByFilter(
            'notifications',
            'user = "' + userId + '" && type = "' + dedupType + '"',
            '-created',
            1,
            0,
          )
          if (existing && existing.length > 0) continue

          const notifCol = $app.findCollectionByNameOrId('notifications')
          if (!notifCol) continue
          const notif = new Record(notifCol)
          notif.set('user', userId)
          notif.set(
            'title',
            diffDays < 0 ? '⏰ Prazo vencido no seu Playbook' : '⏰ Prazo chegando no seu Playbook',
          )
          notif.set(
            'body',
            diffDays < 0
              ? 'O item "' +
                  titulo +
                  '" tinha prazo para ' +
                  String(prazo).slice(0, 10) +
                  ' e ainda não foi concluído. Acesse /aluno/playbook para atualizar.'
              : 'O item "' +
                  titulo +
                  '" vence em ' +
                  diffDays +
                  ' dia(s) (' +
                  String(prazo).slice(0, 10) +
                  '). Acesse /aluno/playbook para adiantar.',
          )
          notif.set('read', false)
          notif.set('type', dedupType)
          notif.set('link', '/aluno/playbook')
          $app.save(notif)
        } catch (itemErr) {
          console.warn('[playbook_deadline_alerts] Erro em item do playbook:', itemErr)
        }
      }
    }
  } catch (err) {
    console.warn('[playbook_deadline_alerts] Erro no afterCreateSuccess:', err)
  }
})

onRecordAfterUpdateSuccess('student_playbooks', (e) => {
  try {
    const playbookRec = e.record
    const jsonFields = ['micro_habitos', 'plano_acao_60_dias', 'custom_sections']

    for (const f of jsonFields) {
      let arr = null
      try {
        const raw = playbookRec.getString(f)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) arr = parsed
          else if (parsed && typeof parsed === 'object') {
            if (Array.isArray(parsed.items)) arr = parsed.items
          }
        }
      } catch (_) {
        arr = null
      }
      if (!arr) continue

      for (const it of arr) {
        try {
          if (!it || typeof it !== 'object') continue
          const prazo = it.prazo || it.deadline || it.due_date || it.dueDate || it.data_prazo || ''
          if (!prazo) continue
          const itemId = String(it.id || it.item_id || it.itemId || f + '_' + Math.random())
          const done = !!(
            it.concluido ||
            it.concluído ||
            it.done ||
            it.completed ||
            it.is_done ||
            it.isDone
          )
          if (done) continue
          const titulo = String(
            it.titulo || it.title || it.nome || it.texto || it.description || 'Item do playbook',
          ).slice(0, 120)

          const userId = playbookRec.getString('user')
          if (!userId) continue

          const now = new Date()
          const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
          const prazoDate = new Date(String(prazo).slice(0, 10) + 'T00:00:00')
          if (isNaN(prazoDate.getTime())) continue

          const diffDays = Math.floor((prazoDate.getTime() - startOfToday.getTime()) / 86400000)
          if (diffDays > 3) continue

          const dedupType = 'playbook_deadline:' + itemId + ':' + String(prazo).slice(0, 10)

          const existing = $app.findRecordsByFilter(
            'notifications',
            'user = "' + userId + '" && type = "' + dedupType + '"',
            '-created',
            1,
            0,
          )
          if (existing && existing.length > 0) continue

          const notifCol = $app.findCollectionByNameOrId('notifications')
          if (!notifCol) continue
          const notif = new Record(notifCol)
          notif.set('user', userId)
          notif.set(
            'title',
            diffDays < 0 ? '⏰ Prazo vencido no seu Playbook' : '⏰ Prazo chegando no seu Playbook',
          )
          notif.set(
            'body',
            diffDays < 0
              ? 'O item "' +
                  titulo +
                  '" tinha prazo para ' +
                  String(prazo).slice(0, 10) +
                  ' e ainda não foi concluído. Acesse /aluno/playbook para atualizar.'
              : 'O item "' +
                  titulo +
                  '" vence em ' +
                  diffDays +
                  ' dia(s) (' +
                  String(prazo).slice(0, 10) +
                  '). Acesse /aluno/playbook para adiantar.',
          )
          notif.set('read', false)
          notif.set('type', dedupType)
          notif.set('link', '/aluno/playbook')
          $app.save(notif)
        } catch (itemErr) {
          console.warn('[playbook_deadline_alerts] Erro em item do playbook:', itemErr)
        }
      }
    }
  } catch (err) {
    console.warn('[playbook_deadline_alerts] Erro no afterUpdateSuccess:', err)
  }
})
