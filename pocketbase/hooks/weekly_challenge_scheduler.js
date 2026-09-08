cronAdd('weekly-challenge-scheduler', '0 * * * *', () => {
  try {
    // 1. Buscar agendamentos ativos na coleção 'quiz_schedules'
    const schedules = $app.findRecordsByFilter('quiz_schedules', 'active = true', 'created', 50, 0)
    if (schedules.length === 0) return

    const now = new Date()
    const currentDayOfWeek = now.getUTCDay() // 0 = Domingo, 1 = Segunda-feira, ...
    const currentHourUtc = now.getUTCHours()

    for (const sched of schedules) {
      try {
        const targetDay = sched.getInt('day_of_week') // 1 = Segunda
        if (targetDay !== currentDayOfWeek) {
          // Não é o dia agendado
          continue
        }

        // Horário configurado em UTC (ex: "11:00" = 08:00 BRT)
        const timeUtcStr = sched.getString('time_utc') || '11:00'
        const parts = timeUtcStr.split(':')
        const targetHour = parseInt(parts[0], 10) || 11

        // Dispara durante a janela daquela hora
        if (currentHourUtc !== targetHour) {
          continue
        }

        // Verificar se já foi publicado hoje (evitar duplicação no mesmo dia)
        const lastPubStr = sched.getString('last_published_at')
        if (lastPubStr) {
          const lastPub = new Date(lastPubStr)
          const isSameDay =
            lastPub.getUTCFullYear() === now.getUTCFullYear() &&
            lastPub.getUTCMonth() === now.getUTCMonth() &&
            lastPub.getUTCDate() === now.getUTCDate()
          if (isSameDay) {
            continue
          }
        }

        const quizId = sched.getString('quiz')
        if (!quizId) continue

        let quiz
        try {
          quiz = $app.findRecordById('quizzes', quizId)
        } catch (_) {
          continue
        }

        // Duração em dias (default: 7 dias)
        const durationDays = sched.getInt('duration_days') || 7
        const bonusXp = sched.getInt('bonus_xp') || 50

        // Se o simulado já está com desafio ativo aberto no momento, estender ou renovar de forma consistente
        const startsAt = now.toISOString()
        const endsAt = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000).toISOString()

        quiz.set('published', true)
        quiz.set('is_weekly_challenge', true)
        quiz.set('challenge_starts_at', startsAt)
        quiz.set('challenge_ends_at', endsAt)
        quiz.set('challenge_bonus_xp', bonusXp)
        $app.save(quiz)

        // Atualizar agendamento com os registros da última publicação
        sched.set('last_published_at', startsAt)
        sched.set('last_challenge_ends_at', endsAt)
        $app.save(sched)

        // Enviar notificações in-app e e-mails para membros ativos (reutilizando padrão da MudarCurso)
        const title = quiz.getString('title')
        const track = quiz.getString('track')
        const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
        const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
        const senderName = $os.getenv('MAIL_FROM_NAME') || 'Comunidade MudarCurso'

        let formattedDeadline = ''
        try {
          const d = new Date(endsAt)
          formattedDeadline = d.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: 'long',
            hour: '2-digit',
            minute: '2-digit',
          })
        } catch (_) {}

        const allUsers = $app.findRecordsByFilter('users', "id != ''", 'created', 500, 0)
        const notifCol = $app.findCollectionByNameOrId('notifications')

        for (const u of allUsers) {
          if (u.getBool('disabled') === true) continue

          // 1. Notificação in-app
          try {
            const notif = new Record(notifCol)
            notif.set('user', u.id)
            notif.set('title', '🔥 Novo Desafio Semanal Liberado! +' + bonusXp + ' XP')
            notif.set(
              'body',
              'O desafio agendado "' +
                title +
                '" (' +
                track +
                ') está ativo por tempo limitado' +
                (formattedDeadline ? ' até ' + formattedDeadline : '') +
                '. Participe e dispute o ranking semanal!',
            )
            notif.set('read', false)
            $app.save(notif)
          } catch (notifErr) {
            console.error('Falha ao criar notificação do agendamento:', notifErr)
          }

          // 2. Envio de e-mail informativo
          const email = u.getString('email')
          if (email) {
            try {
              const userName = u.getString('name') || 'Membro'
              const htmlBody =
                '<!DOCTYPE html><html><head><meta charset="utf-8">' +
                '<style>' +
                'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
                '.card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 34px rgba(139, 92, 246, 0.12); }' +
                '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 36px 24px; text-align: center; color: #ffffff; }' +
                '.header h1 { margin: 0; font-size: 24px; font-weight: 900; }' +
                '.content { padding: 30px 24px; font-size: 14px; line-height: 1.6; }' +
                '.box { background: linear-gradient(135deg, #faf5ff, #fdf2f8); border: 1px solid #ede9fe; border-radius: 18px; padding: 22px; margin: 20px 0; }' +
                '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 99px; font-weight: 800; font-size: 14px; margin: 20px 0 10px; }' +
                '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 24px; border-top: 1px solid #f1edfb; }' +
                '</style></head><body>' +
                '<div class="card">' +
                '<div class="header">' +
                '<h1>🔥 Novo Desafio da Semana Publicado!</h1>' +
                '<p style="margin: 6px 0 0; opacity: 0.95;">Comunidade MudarCurso · Simulado Especial de Segunda-feira</p>' +
                '</div>' +
                '<div class="content">' +
                '<p>Olá, <strong>' +
                userName +
                '</strong>!</p>' +
                '<p>Segunda-feira é dia de foco e superação! Um novo <strong>Desafio Semanal</strong> acaba de ser publicado automaticamente no portal:</p>' +
                '<div class="box">' +
                '<span style="display:inline-block; background:#ede9fe; color:#6d28d9; padding:4px 12px; border-radius:99px; font-size:11px; font-weight:800;">Trilha: ' +
                track +
                '</span>' +
                '<h3 style="font-size:18px; font-weight:900; color:#5b21b6; margin:10px 0 6px;">' +
                title +
                '</h3>' +
                '<p style="margin:4px 0; font-size:13px; color:#4c1d95;"><strong>⚡ Bônus Especial:</strong> +' +
                bonusXp +
                ' XP ao concluir!</p>' +
                (formattedDeadline
                  ? '<p style="margin:4px 0; font-size:13px; color:#6b5d84;"><strong>⏳ Disponível até:</strong> ' +
                    formattedDeadline +
                    '</p>'
                  : '') +
                '</div>' +
                '<div style="text-align: center;">' +
                '<a href="' +
                baseUrl +
                '/comunidade/simulado" class="btn">Encarar o Desafio Semanal</a>' +
                '</div>' +
                '</div>' +
                '<div class="footer">' +
                'Comunidade MudarCurso · Foco, Rotina e Resultados.<br>' +
                '<a href="' +
                baseUrl +
                '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
                '</div>' +
                '</div></body></html>'

              const message = new MailerMessage()
              message.from = { address: senderAddr, name: senderName }
              message.to = [{ address: email, name: userName }]
              message.subject = '🔥 Novo Desafio Semanal: ' + title + ' (Comunidade MudarCurso)'
              message.html = htmlBody

              $app.newMailClient().send(message)
            } catch (mailErr) {
              console.error(
                'Falha ao enviar e-mail de desafio semanal para ' + email + ':',
                mailErr,
              )
            }
          }
        }
      } catch (innerErr) {
        console.error('Falha ao processar agendamento de desafio semanal:', innerErr)
      }
    }
  } catch (outerErr) {
    console.error('Erro na execução do cron weekly-challenge-scheduler:', outerErr)
  }
})
