cronAdd('community-weekly-progress-report', '0 12 * * 1', () => {
  try {
    const users = $app.findRecordsByFilter('users', "id != ''", 'created', 500, 0)
    const baseUrl = $os.getenv('SITE_URL') || 'https://www.mudarcurso.com.br'
    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'oi@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Portal MudarCurso.com.br'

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

    // --- Cálculo prévio da Saúde da Comunidade nos últimos 7 dias (para envio aos admins) ---
    let healthStats = null
    try {
      const activeThisWeekIds = {}
      const activePrevWeekIds = {}
      const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

      // Buscar posts da semana
      const posts7d = $app.findRecordsByFilter(
        'posts',
        'created >= "' + oneWeekAgo + '"',
        '-created',
        500,
        0,
      )
      for (const p of posts7d) {
        const aid = p.getString('author')
        if (aid) activeThisWeekIds[aid] = true
      }

      // Buscar comentários da semana
      const comments7d = $app.findRecordsByFilter(
        'comments',
        'created >= "' + oneWeekAgo + '"',
        '-created',
        500,
        0,
      )
      for (const c of comments7d) {
        const aid = c.getString('author')
        if (aid) activeThisWeekIds[aid] = true
      }

      // Buscar progresso de aulas da semana
      const lp7d = $app.findRecordsByFilter(
        'lesson_progress',
        'updated >= "' + oneWeekAgo + '"',
        '-updated',
        500,
        0,
      )
      for (const lp of lp7d) {
        const uid = lp.getString('user')
        if (uid) activeThisWeekIds[uid] = true
      }

      // Buscar quiz attempts da semana
      let quizAttempts7d = []
      try {
        quizAttempts7d = $app.findRecordsByFilter(
          'quiz_attempts',
          'created >= "' + oneWeekAgo + '"',
          '-created',
          500,
          0,
        )
        for (const qa of quizAttempts7d) {
          const uid = qa.getString('user')
          if (uid) activeThisWeekIds[uid] = true
        }
      } catch (_) {}

      // Buscar mensagens de grupo da semana
      let groupMsgs7d = []
      let allGroupMsgs = []
      try {
        allGroupMsgs = $app.findRecordsByFilter('group_messages', "id != ''", '-created', 1000, 0)
        for (const gm of allGroupMsgs) {
          const gCreated = gm.getString('created')
          if (gCreated >= oneWeekAgo) {
            groupMsgs7d.push(gm)
            const aid = gm.getString('author')
            if (aid) activeThisWeekIds[aid] = true
          }
        }
      } catch (_) {}

      // Considerar streaks e atualizações recentes
      for (const u of users) {
        const uUp = u.getString('updated') || u.getString('created')
        if (u.getInt('streak') >= 1 && uUp >= oneWeekAgo) {
          activeThisWeekIds[u.id] = true
        }
      }

      // Semana anterior (7d a 14d atrás) para retenção
      const postsPrev = $app.findRecordsByFilter(
        'posts',
        'created >= "' + fourteenDaysAgo + '" && created < "' + oneWeekAgo + '"',
        '-created',
        500,
        0,
      )
      for (const p of postsPrev) {
        const aid = p.getString('author')
        if (aid) activePrevWeekIds[aid] = true
      }
      const commentsPrev = $app.findRecordsByFilter(
        'comments',
        'created >= "' + fourteenDaysAgo + '" && created < "' + oneWeekAgo + '"',
        '-created',
        500,
        0,
      )
      for (const c of commentsPrev) {
        const aid = c.getString('author')
        if (aid) activePrevWeekIds[aid] = true
      }

      const activeThisWeekCount = Object.keys(activeThisWeekIds).length
      const prevWeekCount = Object.keys(activePrevWeekIds).length
      let retained = 0
      for (const prevId in activePrevWeekIds) {
        if (activeThisWeekIds[prevId]) retained += 1
      }
      const retentionRate = prevWeekCount > 0 ? Math.round((retained / prevWeekCount) * 100) : 85

      // Inativos há 30+ dias
      let inactive30dCount = 0
      for (const u of users) {
        const uUp = u.getString('updated') || u.getString('created')
        if (uUp < thirtyDaysAgo && !activeThisWeekIds[u.id]) {
          inactive30dCount += 1
        }
      }

      // Novos membros da semana
      let newMembersCount = 0
      for (const u of users) {
        if (u.getString('created') >= oneWeekAgo) {
          newMembersCount += 1
        }
      }

      // XP distribuído na semana
      let weekXpEst = 0
      for (const qa of quizAttempts7d) {
        weekXpEst += qa.getInt('xp_earned') || 0
      }
      for (const lp of lp7d) {
        if (lp.getString('status') === 'concluida') weekXpEst += 25
      }
      weekXpEst += posts7d.length * 15
      for (const u of users) {
        weekXpEst += Math.round((u.getInt('xp_month') || 0) * 0.25)
      }

      // Taxa de adesão ao desafio semanal
      let challengeParticipantsCount = 0
      try {
        const weeklyChallenges = $app.findRecordsByFilter(
          'quizzes',
          'is_weekly_challenge = true',
          '-created',
          5,
          0,
        )
        const activeCh = weeklyChallenges.length > 0 ? weeklyChallenges[0] : null
        if (activeCh) {
          const chParticipants = {}
          for (const qa of quizAttempts7d) {
            if (qa.getString('quiz') === activeCh.id) {
              chParticipants[qa.getString('user')] = true
            }
          }
          challengeParticipantsCount = Object.keys(chParticipants).length
        }
      } catch (_) {}
      const challengeAdhesionPct =
        activeThisWeekCount > 0
          ? Math.min(100, Math.round((challengeParticipantsCount / activeThisWeekCount) * 100))
          : 0

      // Top 5 grupos mais movimentados
      const groupWeekMsgMap = {}
      const groupTotalMsgMap = {}
      for (const gm of allGroupMsgs) {
        const gid = gm.getString('group')
        groupTotalMsgMap[gid] = (groupTotalMsgMap[gid] || 0) + 1
        if (gm.getString('created') >= oneWeekAgo) {
          groupWeekMsgMap[gid] = (groupWeekMsgMap[gid] || 0) + 1
        }
      }

      const allGroups = $app.findRecordsByFilter('groups', "id != ''", '-created', 50, 0)
      const groupRankList = []
      for (const grp of allGroups) {
        const membersList = grp.get('members') || []
        const mCount = Array.isArray(membersList) ? membersList.length : 0
        const wMsgs = groupWeekMsgMap[grp.id] || 0
        const tMsgs = groupTotalMsgMap[grp.id] || 0
        const score = wMsgs * 4 + mCount * 2 + tMsgs
        groupRankList.push({
          id: grp.id,
          name: grp.getString('name'),
          membersCount: mCount,
          weeklyMessages: wMsgs,
          score: score,
        })
      }
      groupRankList.sort((a, b) => b.score - a.score)
      const top5Groups = groupRankList.slice(0, 5)

      healthStats = {
        totalMembers: users.length,
        activeThisWeek: activeThisWeekCount,
        activeRatePct: Math.round((activeThisWeekCount / Math.max(1, users.length)) * 100),
        retentionRate: retentionRate,
        inactive30d: inactive30dCount,
        newMembers: newMembersCount,
        xpDistributed: weekXpEst,
        challengeAdhesionPct: challengeAdhesionPct,
        top5Groups: top5Groups,
      }
    } catch (hErr) {
      console.error('Aviso ao calcular métricas de saúde da comunidade:', hErr)
    }

    for (const user of users) {
      const email = user.getString('email')
      if (!email) continue

      const isAdmin = user.getString('role') === 'admin'

      // Verificar opt-out nas configurações do usuário (default: ligado / true)
      let optedOutPersonal = false
      try {
        const settings = $app.findRecordsByFilter(
          'user_settings',
          'user = "' + user.id + '"',
          'created',
          1,
          0,
        )
        if (settings.length > 0 && settings[0].getBool('notify_weekly_report') === false) {
          optedOutPersonal = true
        }
      } catch (_) {}

      // Se o usuário fez opt-out e não é admin, pular envio
      if (optedOutPersonal && !isAdmin) {
        continue
      }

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
            500,
            0,
          )
          completedMissions = missions.length
        } catch (_) {}

        // Construir seção pessoal (apenas se o admin não fez opt-out do relatório pessoal)
        let personalSectionHtml = ''
        if (!optedOutPersonal) {
          personalSectionHtml =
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
            '<div class="label">Aulas na Semana</div>' +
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
            ' XP)</div>' +
            '</div>' +
            '<div class="metric-box">' +
            '<div class="label">Missões Concluídas</div>' +
            '<div class="val">🎯 ' +
            completedMissions +
            ' missões</div>' +
            '</div>' +
            '</div>' +
            '<div style="text-align: center; margin: 20px 0 10px;">' +
            '<a href="' +
            baseUrl +
            '/comunidade/sala-de-aula" class="btn">Continuar Estudando na Sala de Aula</a>' +
            '</div>'
        }

        // Construir seção de Saúde da Comunidade dedicada para ADMINS
        let adminHealthSectionHtml = ''
        if (isAdmin && healthStats) {
          let topGroupsRowsHtml = ''
          for (let g = 0; g < healthStats.top5Groups.length; g++) {
            const grp = healthStats.top5Groups[g]
            topGroupsRowsHtml +=
              '<tr style="border-bottom: 1px solid #f3e8ff;">' +
              '<td style="padding: 8px 6px; font-weight: 800; font-size: 12px; color: #5b21b6;">#' +
              (g + 1) +
              ' ' +
              grp.name +
              '</td>' +
              '<td style="padding: 8px 6px; text-align: center; font-size: 11px; font-weight: 700; color: #475569;">' +
              grp.membersCount +
              ' membros</td>' +
              '<td style="padding: 8px 6px; text-align: right; font-size: 11px; font-weight: 900; color: #ec4899;">💬 ' +
              grp.weeklyMessages +
              ' msgs</td>' +
              '</tr>'
          }

          const topGroupName =
            healthStats.top5Groups.length > 0 ? healthStats.top5Groups[0].name : 'Nenhum ainda'

          adminHealthSectionHtml =
            '<div style="margin-top: 32px; border-top: 2px dashed #e9d5ff; padding-top: 26px;">' +
            '<div style="display:flex; align-items:center; gap:8px; margin-bottom: 12px;">' +
            '<span style="background: linear-gradient(135deg, #7c3aed, #ec4899); color: #fff; font-size: 10px; font-weight: 900; padding: 3px 10px; border-radius: 99px; text-transform: uppercase; letter-spacing: 0.5px;">Exclusivo Admins</span>' +
            '</div>' +
            '<h2 style="margin: 0 0 6px; font-size: 19px; font-weight: 900; color: #4c1d95; letter-spacing: -0.3px;">🩺 Saúde da Comunidade (Últimos 7 Dias)</h2>' +
            '<p style="margin: 0 0 16px; font-size: 12px; color: #6b7280;">Panorama gerencial da saúde, retenção e movimentação da comunidade MudarCurso.</p>' +
            // Insight destaque
            '<div style="background: linear-gradient(135deg, #fdf4ff, #faf5ff); border: 1px solid #f0abfc; border-radius: 16px; padding: 14px 16px; margin-bottom: 16px;">' +
            '<strong style="font-size: 12px; color: #a21caf; display: block; margin-bottom: 3px;">💡 Destaque da Semana</strong>' +
            '<span style="font-size: 12px; color: #4a044e; line-height: 1.4;">Grupo mais movimentado: <strong>"' +
            topGroupName +
            '"</strong>. Foram distribuídos <strong>' +
            healthStats.xpDistributed +
            ' XP</strong> nesta semana e a taxa de retenção foi de <strong>' +
            healthStats.retentionRate +
            '%</strong>.</span>' +
            '</div>' +
            // Grid de Métricas de Saúde
            '<div class="metric-grid">' +
            '<div class="metric-box" style="background:#fdf2f8; border-color:#fce7f3;">' +
            '<div class="label" style="color:#be185d;">Membros Ativos (7d)</div>' +
            '<div class="val" style="color:#db2777;">👥 ' +
            healthStats.activeThisWeek +
            ' <small style="font-size:11px; color:#9d174d;">(' +
            healthStats.activeRatePct +
            '%)</small></div>' +
            '</div>' +
            '<div class="metric-box" style="background:#f5f3ff; border-color:#ede9fe;">' +
            '<div class="label" style="color:#6d28d9;">Retenção Semanal</div>' +
            '<div class="val" style="color:#7c3aed;">🔄 ' +
            healthStats.retentionRate +
            '%</div>' +
            '</div>' +
            '<div class="metric-box" style="background:#ecfdf5; border-color:#d1fae5;">' +
            '<div class="label" style="color:#047857;">Novos Membros</div>' +
            '<div class="val" style="color:#059669;">✨ +' +
            healthStats.newMembers +
            ' membros</div>' +
            '</div>' +
            '<div class="metric-box" style="background:#fffbeb; border-color:#fef3c7;">' +
            '<div class="label" style="color:#b45309;">XP Distribuído</div>' +
            '<div class="val" style="color:#d97706;">⚡ ' +
            healthStats.xpDistributed +
            ' XP</div>' +
            '</div>' +
            '<div class="metric-box" style="background:#fef2f2; border-color:#fee2e2;">' +
            '<div class="label" style="color:#b91c1c;">Inativos há 30+ dias</div>' +
            '<div class="val" style="color:#dc2626;">💤 ' +
            healthStats.inactive30d +
            ' membros</div>' +
            '</div>' +
            '<div class="metric-box" style="background:#f0fdfa; border-color:#ccfbf1;">' +
            '<div class="label" style="color:#0f766e;">Adesão aos Desafios</div>' +
            '<div class="val" style="color:#0d9488;">🎯 ' +
            healthStats.challengeAdhesionPct +
            '%</div>' +
            '</div>' +
            '</div>' +
            // Tabela Top 5 Grupos
            '<div style="background: #ffffff; border: 1px solid #ede9fe; border-radius: 16px; padding: 14px; margin-top: 14px;">' +
            '<div style="font-size: 12px; font-weight: 800; color: #4c1d95; margin-bottom: 8px;">🔥 Top 5 Grupos Mais Movimentados</div>' +
            '<table style="width: 100%; border-collapse: collapse; font-size: 12px;">' +
            topGroupsRowsHtml +
            '</table>' +
            '</div>' +
            '<div style="text-align: center; margin-top: 18px;">' +
            '<a href="' +
            baseUrl +
            '/comunidade/admin?aba=saude" class="btn" style="background: linear-gradient(135deg, #4f46e5, #7c3aed);">Acessar Painel de Saúde Completo</a>' +
            '</div>' +
            '</div>'
        }

        const logoUrl = baseUrl + '/logo-mudarcurso.svg'
        const htmlBody =
          '<!DOCTYPE html><html><head><meta charset="utf-8">' +
          '<style>' +
          'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
          '.card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 28px; overflow: hidden; box-shadow: 0 12px 36px rgba(139, 92, 246, 0.12); }' +
          '.header { background: linear-gradient(135deg, #6d28d9, #ec4899); padding: 36px 24px; text-align: center; color: #ffffff; }' +
          '.logo-wrap { margin-bottom: 14px; text-align: center; }' +
          '.logo-wrap img { height: 40px; width: auto; max-width: 220px; filter: brightness(0) invert(1); }' +
          '.header h1 { margin: 0; font-size: 24px; font-weight: 900; letter-spacing: -0.5px; }' +
          '.header p { margin: 8px 0 0; opacity: 0.92; font-size: 13px; font-weight: 600; }' +
          '.content { padding: 28px 24px; font-size: 14px; line-height: 1.6; }' +
          '.metric-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 16px 0; }' +
          '.metric-box { background: #faf5ff; border: 1px solid #ede9fe; border-radius: 16px; padding: 14px 16px; }' +
          '.metric-box .label { font-size: 11px; font-weight: 800; color: #7c7295; text-transform: uppercase; letter-spacing: 0.5px; }' +
          '.metric-box .val { font-size: 18px; font-weight: 900; color: #6d28d9; margin-top: 4px; }' +
          '.progress-card { background: linear-gradient(135deg, #fbf7ff, #fdf2f8); border: 1px solid #ede9fe; border-radius: 18px; padding: 18px; margin: 20px 0; }' +
          '.progress-bar-bg { background: #e9d5ff; border-radius: 99px; height: 10px; width: 100%; overflow: hidden; margin-top: 8px; }' +
          '.progress-bar-fill { background: linear-gradient(90deg, #7c3aed, #ec4899); height: 100%; border-radius: 99px; }' +
          '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 13px 32px; border-radius: 99px; font-weight: 800; font-size: 14px; margin: 12px 0; box-shadow: 0 4px 14px rgba(124,58,237,0.3); }' +
          '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 24px; border-top: 1px solid #f1edfb; line-height: 1.5; }' +
          '</style></head><body>' +
          '<div class="card">' +
          '<div class="header">' +
          '<div class="logo-wrap"><img src="' +
          logoUrl +
          '" alt="Portal MudarCurso.com.br" /></div>' +
          '<h1>' +
          (isAdmin
            ? 'Relatório Semanal & Saúde da Comunidade 📊'
            : 'Seu Relatório Semanal Planner 360 📊') +
          '</h1>' +
          '<p>Portal MudarCurso.com.br · Evolução contínua e foco nos resultados</p>' +
          '</div>' +
          '<div class="content">' +
          '<p>Olá, <strong>' +
          userName +
          '</strong>!</p>' +
          (personalSectionHtml
            ? '<p>Aqui está o resumo da sua dedicação na última semana. Cada aula concluída e cada dia de constância te aproximam do seu objetivo!</p>' +
              personalSectionHtml
            : '<p>Aqui está o panorama semanal exclusivo para a gestão da comunidade:</p>') +
          adminHealthSectionHtml +
          '</div>' +
          '<div class="footer">' +
          'Você está recebendo este resumo porque a opção de relatório semanal está ativa no seu perfil.<br>' +
          'Dúvidas ou atendimento? Envie um e-mail para <a href="mailto:oi@mudarcurso.com.br" style="color:#6d28d9;font-weight:bold;">oi@mudarcurso.com.br</a>.<br>' +
          'Prefere não receber o resumo pessoal? Você pode desativar a qualquer momento em <a href="' +
          baseUrl +
          '/comunidade/configuracoes#preferencias" style="color:#7c3aed;text-decoration:none;">Configurações &gt; Preferências</a>.<br><br>' +
          'Portal MudarCurso.com.br · Foco, Rotina e Resultados · <a href="' +
          baseUrl +
          '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
          '</div>' +
          '</div></body></html>'

        const message = new MailerMessage()
        message.from = { address: senderAddr, name: senderName }
        message.to = [{ address: email, name: userName }]
        message.subject = isAdmin
          ? '📊 Relatório Semanal: Saúde da Comunidade & Progresso — Portal MudarCurso.com.br'
          : '📊 Seu Resumo Semanal de Progresso (' +
            overallProgressPct +
            '% concluído) — Portal MudarCurso.com.br'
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
