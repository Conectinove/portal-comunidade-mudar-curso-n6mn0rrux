cronAdd('community-inactive-reengagement', '0 13 * * *', () => {
  try {
    const users = $app.findRecordsByFilter('users', "id != ''", 'created', 500, 0)
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Portal MudarCurso.com.br'

    const now = Date.now()
    const fourteenDaysAgo = new Date(now - 14 * 24 * 60 * 60 * 1000).toISOString()

    // 1. Coletar IDs de usuários ativos nos últimos 14 dias
    // (posts, comentários, curtidas, aulas assistidas, simulados, mensagens de grupo)
    const active14dIds = {}

    // Posts nos últimos 14 dias
    try {
      const posts = $app.findRecordsByFilter(
        'posts',
        'created >= "' + fourteenDaysAgo + '"',
        '-created',
        500,
        0,
      )
      for (const p of posts) {
        const aid = p.getString('author')
        if (aid) active14dIds[aid] = true
      }
    } catch (_) {}

    // Comentários nos últimos 14 dias
    try {
      const comments = $app.findRecordsByFilter(
        'comments',
        'created >= "' + fourteenDaysAgo + '"',
        '-created',
        500,
        0,
      )
      for (const c of comments) {
        const aid = c.getString('author')
        if (aid) active14dIds[aid] = true
      }
    } catch (_) {}

    // Curtidas nos últimos 14 dias
    try {
      const likes = $app.findRecordsByFilter(
        'post_likes',
        'created >= "' + fourteenDaysAgo + '"',
        '-created',
        500,
        0,
      )
      for (const l of likes) {
        const uid = l.getString('user')
        if (uid) active14dIds[uid] = true
      }
    } catch (_) {}

    // Progresso em aulas (lesson_progress) atualizado nos últimos 14 dias
    try {
      const lessonProg = $app.findRecordsByFilter(
        'lesson_progress',
        'updated >= "' + fourteenDaysAgo + '"',
        '-updated',
        500,
        0,
      )
      for (const lp of lessonProg) {
        const uid = lp.getString('user')
        if (uid) active14dIds[uid] = true
      }
    } catch (_) {}

    // Tentativas de simulado nos últimos 14 dias
    try {
      const quizAttempts = $app.findRecordsByFilter(
        'quiz_attempts',
        'created >= "' + fourteenDaysAgo + '"',
        '-created',
        500,
        0,
      )
      for (const qa of quizAttempts) {
        const uid = qa.getString('user')
        if (uid) active14dIds[uid] = true
      }
    } catch (_) {}

    // Mensagens em grupos de estudo nos últimos 14 dias
    try {
      const groupMsgs = $app.findRecordsByFilter(
        'group_messages',
        'created >= "' + fourteenDaysAgo + '"',
        '-created',
        500,
        0,
      )
      for (const gm of groupMsgs) {
        const aid = gm.getString('author')
        if (aid) active14dIds[aid] = true
      }
    } catch (_) {}

    // Buscar desafio semanal ativo se houver
    let activeChallengeTitle = 'Simulado Especial da Semana'
    let activeChallengeBonus = 50
    try {
      const weeklyChallenges = $app.findRecordsByFilter(
        'quizzes',
        'is_weekly_challenge = true',
        '-created',
        1,
        0,
      )
      if (weeklyChallenges.length > 0) {
        activeChallengeTitle = weeklyChallenges[0].getString('title')
        activeChallengeBonus = weeklyChallenges[0].getInt('challenge_bonus_xp') || 50
      }
    } catch (_) {}

    // Buscar próximos eventos
    let upcomingEventsCount = 0
    try {
      const nowIso = new Date().toISOString()
      const futureEvents = $app.findRecordsByFilter(
        'events',
        'date >= "' + nowIso + '"',
        'date',
        10,
        0,
      )
      upcomingEventsCount = futureEvents.length
    } catch (_) {}

    // 2. Iterar sobre os usuários e checar quem está inativo há 14+ dias
    for (const u of users) {
      // Ignorar usuários desativados
      if (u.getBool('disabled')) continue

      const email = u.getString('email')
      if (!email) continue

      // Não enviar para quem esteve ativo em qualquer interação nos últimos 14 dias
      if (active14dIds[u.id]) continue

      // Também checar se o usuário foi criado há menos de 14 dias (recém-cadastrado ainda está em período inicial)
      const userCreated = u.getString('created')
      if (userCreated >= fourteenDaysAgo) continue

      // Checar se a última atualização geral do perfil foi recente
      const userUpdated = u.getString('updated')
      if (userUpdated && userUpdated >= fourteenDaysAgo) continue

      // Verificar configurações do usuário (opt-out e throttle de reenvio de 14 dias)
      let userSettingsRecord = null
      let optedOut = false
      let lastSentIso = null

      try {
        const settingsList = $app.findRecordsByFilter(
          'user_settings',
          'user = "' + u.id + '"',
          'created',
          1,
          0,
        )
        if (settingsList.length > 0) {
          userSettingsRecord = settingsList[0]
          // Respeitar preferência: quem desativou notify_weekly_report
          if (userSettingsRecord.getBool('notify_weekly_report') === false) {
            optedOut = true
          }
          lastSentIso = userSettingsRecord.getString('last_reengagement_email_at')
        }
      } catch (_) {}

      if (optedOut) continue

      // Throttle: se já recebeu um e-mail de reengajamento nos últimos 14 dias, pular para não ser invasivo
      if (lastSentIso && lastSentIso >= fourteenDaysAgo) {
        continue
      }

      // Preparar dados do usuário para o e-mail
      const userName = u.getString('name') || 'Colega de Estudos'
      const currentStreak = u.getInt('streak') || 0
      const xpTotal = u.getInt('xp_total') || 0
      const xpMonth = u.getInt('xp_month') || 0
      const level = u.getInt('level') || 1

      const logoUrl = baseUrl + '/logo-mudarcurso.svg'
      const htmlBody =
        '<!DOCTYPE html><html><head><meta charset="utf-8">' +
        '<style>' +
        'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
        '.card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 28px; overflow: hidden; box-shadow: 0 12px 38px rgba(139, 92, 246, 0.14); }' +
        '.header { background: linear-gradient(135deg, #6d28d9, #ec4899); padding: 36px 24px; text-align: center; color: #ffffff; }' +
        '.logo-wrap { margin-bottom: 14px; text-align: center; }' +
        '.logo-wrap img { height: 40px; width: auto; max-width: 220px; filter: brightness(0) invert(1); }' +
        '.header-emoji { font-size: 32px; display: block; margin-bottom: 8px; }' +
        '.header h1 { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; }' +
        '.header p { margin: 8px 0 0; opacity: 0.95; font-size: 13px; font-weight: 600; }' +
        '.content { padding: 30px 24px; font-size: 14px; line-height: 1.6; }' +
        '.miss-box { background: linear-gradient(135deg, #fdf2f8, #faf5ff); border: 1px solid #f0abfc; border-radius: 20px; padding: 18px 20px; margin: 20px 0; }' +
        '.metric-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 20px 0; }' +
        '.metric-box { background: #faf5ff; border: 1px solid #ede9fe; border-radius: 16px; padding: 14px 16px; text-align: center; }' +
        '.metric-box .label { font-size: 10px; font-weight: 800; color: #7c7295; text-transform: uppercase; letter-spacing: 0.5px; }' +
        '.metric-box .val { font-size: 17px; font-weight: 900; color: #6d28d9; margin-top: 4px; }' +
        '.news-list { background: #ffffff; border: 1px solid #ede9fe; border-radius: 18px; padding: 16px; margin: 20px 0; }' +
        '.news-item { display: flex; align-items: flex-start; gap: 10px; padding: 8px 0; border-bottom: 1px solid #f5f3ff; font-size: 13px; }' +
        '.news-item:last-child { border-bottom: none; }' +
        '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 99px; font-weight: 900; font-size: 14px; margin: 16px 0; box-shadow: 0 6px 18px rgba(124,58,237,0.35); }' +
        '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 24px; border-top: 1px solid #f1edfb; line-height: 1.5; }' +
        '</style></head><body>' +
        '<div class="card">' +
        '<div class="header">' +
        '<div class="logo-wrap"><img src="' +
        logoUrl +
        '" alt="Portal MudarCurso.com.br" /></div>' +
        '<span class="header-emoji">👋💜</span>' +
        '<h1>Você esqueceu da gente?</h1>' +
        '<p>Sentimos sua falta no Portal MudarCurso.com.br!</p>' +
        '</div>' +
        '<div class="content">' +
        '<p>Olá, <strong>' +
        userName +
        '</strong>!</p>' +
        '<p>Percebemos que faz mais de 14 dias que você não passa por aqui. Sabemos que a rotina pode ficar corrida, mas um pequeno passo hoje faz toda a diferença para os seus objetivos educacionais e profissionais.</p>' +
        '<div class="miss-box">' +
        '<strong style="font-size:13px; color:#be185d; display:block; margin-bottom:4px;">✨ O seu lugar continua reservado:</strong>' +
        '<span style="font-size:13px; color:#4a044e; line-height:1.5;">Você já conquistou <strong>' +
        xpTotal +
        ' XP</strong> e está no <strong>Nível ' +
        level +
        '</strong>! Volte agora para recuperar o ritmo de estudos e não deixar sua evolução esfriar.</span>' +
        '</div>' +
        '<div class="metric-grid">' +
        '<div class="metric-box">' +
        '<div class="label">Nível Atual</div>' +
        '<div class="val">🏆 Nível ' +
        level +
        '</div>' +
        '</div>' +
        '<div class="metric-box">' +
        '<div class="label">XP Acumulado</div>' +
        '<div class="val">⚡ ' +
        xpTotal +
        ' XP</div>' +
        '</div>' +
        '<div class="metric-box">' +
        '<div class="label">Ofensiva</div>' +
        '<div class="val">🔥 ' +
        currentStreak +
        ' dias</div>' +
        '</div>' +
        '<div class="metric-box">' +
        '<div class="label">Próximos Eventos</div>' +
        '<div class="val">📅 ' +
        (upcomingEventsCount > 0 ? upcomingEventsCount + ' ao vivo' : 'Novidades') +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="news-list">' +
        '<div style="font-size:12px; font-weight:800; color:#5b21b6; margin-bottom:6px;">🚀 O que está rolando na comunidade agora:</div>' +
        '<div class="news-item"><span>🎯</span><div><strong>Desafio Semanal:</strong> ' +
        activeChallengeTitle +
        ' com bônus de <strong>+' +
        activeChallengeBonus +
        ' XP</strong>.</div></div>' +
        '<div class="news-item"><span>🎓</span><div><strong>Sala de Aula:</strong> Novas aulas e simulados rápidos de 5 a 10 minutos para você estudar sem sobrecarregar sua rotina.</div></div>' +
        '<div class="news-item"><span>👥</span><div><strong>Grupos de Estudo & Duelos:</strong> Colegas trocando resumos e desafiando uns aos outros no ranking.</div></div>' +
        '</div>' +
        '<div style="text-align: center; margin: 24px 0 12px;">' +
        '<a href="' +
        baseUrl +
        '/comunidade" class="btn">Voltar para a Comunidade MudarCurso 🚀</a>' +
        '</div>' +
        '<p style="text-align:center; font-size:12px; color:#6b7280; margin-top:10px;">Basta 1 aula ou 1 simulado hoje para reacender sua constância!</p>' +
        '</div>' +
        '<div class="footer">' +
        'Enviamos este lembrete carinhoso porque queremos ver você alcançar seus objetivos acadêmicos.<br>' +
        'Dúvidas ou suporte: <a href="mailto:oi@mudarcurso.com.br" style="color:#6d28d9;font-weight:bold;">oi@mudarcurso.com.br</a>.<br>' +
        'Caso prefira não receber estes lembretes de reengajamento, você pode desativar em <a href="' +
        baseUrl +
        '/comunidade/configuracoes#preferencias" style="color:#7c3aed;text-decoration:none;">Configurações &gt; Preferências</a>.<br><br>' +
        'Portal MudarCurso.com.br · Foco, Rotina e Resultados · <a href="' +
        baseUrl +
        '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
        '</div>' +
        '</div></body></html>'

      try {
        const message = new MailerMessage()
        message.from = { address: senderAddr, name: senderName }
        message.to = [{ address: email, name: userName }]
        message.subject =
          '💜 ' + userName + ', você esqueceu da gente? O Portal MudarCurso.com.br te espera!'
        message.html = htmlBody

        $app.newMailClient().send(message)

        // Atualizar data de envio no user_settings para evitar reenvio nos próximos 14 dias
        const nowIsoString = new Date().toISOString()
        if (userSettingsRecord) {
          userSettingsRecord.set('last_reengagement_email_at', nowIsoString)
          $app.save(userSettingsRecord)
        } else {
          // Criar registro em user_settings se não existia
          const userSettingsCol = $app.findCollectionByNameOrId('user_settings')
          const newSettings = new Record(userSettingsCol)
          newSettings.set('user', u.id)
          newSettings.set('notify_feed', true)
          newSettings.set('notify_events', true)
          newSettings.set('notify_weekly_report', true)
          newSettings.set('accent', 'violeta')
          newSettings.set('last_reengagement_email_at', nowIsoString)
          $app.save(newSettings)
        }

        // Também registrar notificação in-app de boas-vindas de volta
        try {
          const notificationsCol = $app.findCollectionByNameOrId('notifications')
          const notif = new Record(notificationsCol)
          notif.set('user', u.id)
          notif.set('title', 'Sentimos sua falta! 💜')
          notif.set(
            'body',
            'Que bom ter você aqui de volta. Confira o novo desafio semanal e as aulas da Sala de Aula!',
          )
          notif.set('read', false)
          $app.save(notif)
        } catch (_) {}
      } catch (sendErr) {
        console.error('Falha ao enviar e-mail de reengajamento para ' + email + ':', sendErr)
      }
    }
  } catch (err) {
    console.error('Erro na execução do cron community-inactive-reengagement:', err)
  }
})
