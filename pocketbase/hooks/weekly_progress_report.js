cronAdd('community-weekly-progress-report', '0 12 * * 1', () => {
  try {
    const users = $app.findRecordsByFilter('users', "id != ''", 'created', 500, 0)
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Comunidade MudarCurso'

    // Total de aulas publicadas na plataforma
    const allLessons = $app.findRecordsByFilter(
      'classroom_lessons',
      'published = true',
      'order',
      500,
      0,
    )
    const totalLessons = allLessons.length

    // Ranking ordenado por XP do mês (para calcular posição de cada usuário)
    const rankedUsers = $app.findRecordsByFilter('users', "id != ''", '-xp_month,-xp_total', 500, 0)
    const rankMap = {}
    for (let i = 0; i < rankedUsers.length; i++) {
      rankMap[rankedUsers[i].id] = i + 1
    }

    // Janela de 7 dias atrás
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

    for (const user of users) {
      const email = user.getString('email')
      if (!email) continue

      // Verificar opt-out nas configurações do usuário (default: ligado / true)
      try {
        const settings = $app.findRecordsByFilter(
          'user_settings',
          'user = "' + user.id + '"',
          'created',
          1,
          0,
        )
        if (settings.length > 0 && settings[0].getBool('notify_weekly_report') === false) {
          continue
        }
      } catch (_) {}

      try {
        const userName = user.getString('name') || 'Estudante'
        const currentStreak = user.getInt('streak') || 0
        const currentLevel = user.getInt('level') || 1
        const xpMonth = user.getInt('xp_month') || 0
        const xpTotal = user.getInt('xp_total') || 0
        const rankPosition = rankMap[user.id] || 1

        // Progresso total na Sala de Aula do usuário
        const allProgress = $app.findRecordsByFilter(
          'lesson_progress',
          'user = "' + user.id + '" && status = "concluida"',
          'created',
          500,
          0,
        )
        const completedTotal = allProgress.length
        const overallProgressPct =
          totalLessons > 0 ? Math.round((completedTotal / totalLessons) * 100) : 0

        // Aulas concluídas nos últimos 7 dias
        let weeklyCompletedLessons = 0
        for (const p of allProgress) {
          const completedAt = p.getString('completed_at') || p.getString('created')
          if (completedAt >= oneWeekAgo) {
            weeklyCompletedLessons += 1
          }
        }

        // Missões concluídas no total
        let completedMissions = 0
        try {
          const missions = $app.findRecordsByFilter(
            'missions',
            'user = "' + user.id + '" && done = true',
            'created',
            50,
            0,
          )
          completedMissions = missions.length
        } catch (_) {}

        // Estimativa de XP semanal (aulas concluídas na semana * 20 + XP de base)
        const estimatedWeeklyXp = weeklyCompletedLessons * 20

        const htmlBody =
          '<!DOCTYPE html><html><head><meta charset="utf-8">' +
          '<style>' +
          'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
          '.card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 34px rgba(139, 92, 246, 0.12); }' +
          '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 36px 24px; text-align: center; color: #ffffff; }' +
          '.header h1 { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; }' +
          '.header p { margin: 8px 0 0; opacity: 0.92; font-size: 13px; font-weight: 600; }' +
          '.content { padding: 28px 24px; font-size: 14px; line-height: 1.6; }' +
          '.metric-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 20px 0; }' +
          '.metric-box { background: #faf5ff; border: 1px solid #ede9fe; border-radius: 16px; padding: 14px 16px; }' +
          '.metric-box .label { font-size: 11px; font-weight: 800; color: #7c7295; text-transform: uppercase; letter-spacing: 0.5px; }' +
          '.metric-box .val { font-size: 20px; font-weight: 900; color: #6d28d9; margin-top: 4px; }' +
          '.progress-card { background: linear-gradient(135deg, #fbf7ff, #fdf2f8); border: 1px solid #ede9fe; border-radius: 18px; padding: 18px; margin: 20px 0; }' +
          '.progress-bar-bg { background: #e9d5ff; border-radius: 99px; height: 10px; width: 100%; overflow: hidden; margin-top: 8px; }' +
          '.progress-bar-fill { background: linear-gradient(90deg, #7c3aed, #ec4899); height: 100%; border-radius: 99px; }' +
          '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 13px 32px; border-radius: 99px; font-weight: 800; font-size: 14px; margin: 16px 0 8px; box-shadow: 0 4px 14px rgba(124,58,237,0.3); }' +
          '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 24px; border-top: 1px solid #f1edfb; line-height: 1.5; }' +
          '</style></head><body>' +
          '<div class="card">' +
          '<div class="header">' +
          '<h1>Seu Relatório Semanal Planner 360 📊</h1>' +
          '<p>Comunidade MudarCurso · Evolução contínua e foco nos resultados</p>' +
          '</div>' +
          '<div class="content">' +
          '<p>Olá, <strong>' +
          userName +
          '</strong>!</p>' +
          '<p>Aqui está o resumo da sua dedicação na última semana. Cada aula concluída e cada dia de constância te aproximam do seu objetivo!</p>' +
          '<div class="progress-card">' +
          '<div style="display:flex; justify-content:space-between; align-items:center;">' +
          '<strong style="font-size:13px; color:#4c1d95;">Progresso na Sala de Aula</strong>' +
          '<span style="font-size:14px; font-weight:900; color:#7c3aed;">' +
          completedTotal +
          ' de ' +
          totalLessons +
          ' aulas (' +
          overallProgressPct +
          '%)</span>' +
          '</div>' +
          '<div class="progress-bar-bg">' +
          '<div class="progress-bar-fill" style="width:' +
          overallProgressPct +
          '%;"></div>' +
          '</div>' +
          '</div>' +
          '<div class="metric-grid">' +
          '<div class="metric-box">' +
          '<div class="label">Aulas Concluídas na Semana</div>' +
          '<div class="val">🎓 ' +
          weeklyCompletedLessons +
          ' aulas</div>' +
          '</div>' +
          '<div class="metric-box">' +
          '<div class="label">Ofensiva Atual</div>' +
          '<div class="val">🔥 ' +
          currentStreak +
          ' dias seguidos</div>' +
          '</div>' +
          '<div class="metric-box">' +
          '<div class="label">Posição no Ranking</div>' +
          '<div class="val">🏆 ' +
          rankPosition +
          'º lugar (' +
          xpMonth +
          ' XP mês)</div>' +
          '</div>' +
          '<div class="metric-box">' +
          '<div class="label">Missões Concluídas</div>' +
          '<div class="val">🎯 ' +
          completedMissions +
          ' missões</div>' +
          '</div>' +
          '</div>' +
          '<div style="text-align: center; margin-top: 24px;">' +
          '<a href="' +
          baseUrl +
          '/comunidade/sala-de-aula" class="btn">Continuar Estudando na Sala de Aula</a>' +
          '</div>' +
          '</div>' +
          '<div class="footer">' +
          'Você está recebendo este resumo porque a opção de relatório semanal está ativa no seu perfil.<br>' +
          'Prefere não receber? Você pode desativar a qualquer momento em <a href="' +
          baseUrl +
          '/comunidade/configuracoes#preferencias" style="color:#7c3aed;text-decoration:none;">Configurações &gt; Preferências</a>.<br><br>' +
          'Comunidade MudarCurso · Foco, Rotina e Resultados · <a href="' +
          baseUrl +
          '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
          '</div>' +
          '</div></body></html>'

        const message = new MailerMessage()
        message.from = { address: senderAddr, name: senderName }
        message.to = [{ address: email, name: userName }]
        message.subject =
          '📊 Seu Resumo Semanal de Progresso (' +
          overallProgressPct +
          '% concluído) — Comunidade MudarCurso'
        message.html = htmlBody

        $app.newMailClient().send(message)
      } catch (userErr) {
        console.error('Falha ao enviar relatório semanal para ' + email + ':', userErr)
      }
    }
  } catch (err) {
    console.error('Erro na execução do cron community-weekly-progress-report:', err)
  }
})
