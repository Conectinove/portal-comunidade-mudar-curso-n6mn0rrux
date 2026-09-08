// Endpoint autenticado para processar e vincular uma indicação após cadastro,
// e conceder automaticamente bônus progressivos de Níveis de Embaixador a cada 5 amigos.
routerAdd(
  'POST',
  '/backend/v1/referrals/claim',
  (e) => {
    const userId = e.auth?.id
    if (!userId) {
      return e.json(401, { error: 'Autenticação necessária' })
    }

    const body = e.requestInfo().body || {}
    const rawCode = (body.referral_code || '').trim().toUpperCase()
    if (!rawCode) {
      return e.json(400, { error: 'Código de indicação é obrigatório' })
    }

    const XP_REFERRER = 30
    const XP_REFERRED = 20
    const senderAddr = $os.getenv('MAIL_FROM_ADDRESS') || 'nao-responda@mudarcurso.com.br'
    const senderName = $os.getenv('MAIL_FROM_NAME') || 'Comunidade MudarCurso'
    const baseUrl = 'https://portal-comunidade-mudar-curso-93990.goskip.app'

    // Definição dos patamares de embaixador (a cada 5 amigos convidados com sucesso)
    const AMBASSADOR_TIERS = [
      {
        key: 'bronze',
        title: 'Embaixador de Bronze',
        count: 5,
        bonusXp: 50,
        badgeColor: '#b45309',
      },
      {
        key: 'prata',
        title: 'Embaixador de Prata',
        count: 10,
        bonusXp: 100,
        badgeColor: '#64748b',
      },
      { key: 'ouro', title: 'Embaixador de Ouro', count: 15, bonusXp: 150, badgeColor: '#eab308' },
      {
        key: 'diamante',
        title: 'Embaixador de Diamante',
        count: 20,
        bonusXp: 200,
        badgeColor: '#06b6d4',
      },
    ]

    let result = null

    try {
      $app.runInTransaction((txApp) => {
        // 1. Obter o usuário convidado (recém-cadastrado)
        const referredUser = txApp.findRecordById('users', userId)
        if (!referredUser) {
          throw new Error('Usuário não encontrado')
        }

        // 2. Verificar se este usuário já foi indicado anteriormente (proteção contra duplicidade)
        const existingReferrals = txApp.findRecordsByFilter(
          'referrals',
          'referred = "' + userId + '"',
          'created',
          1,
          0,
        )
        if (existingReferrals.length > 0) {
          throw new Error('Este usuário já utilizou uma indicação anteriormente.')
        }

        // 3. Localizar o dono do código
        const referrers = txApp.findRecordsByFilter(
          'users',
          'referral_code = "' + rawCode.replace(/"/g, '') + '"',
          'created',
          1,
          0,
        )
        if (referrers.length === 0) {
          throw new Error('Código de indicação inválido ou expirado.')
        }

        const referrerUser = referrers[0]

        // 4. Proteção contra auto-indicação
        if (referrerUser.id === userId) {
          throw new Error('Não é permitido utilizar o próprio código de indicação.')
        }

        // 5. Criar registro na coleção 'referrals'
        const referralsCol = txApp.findCollectionByNameOrId('referrals')
        const referralRecord = new Record(referralsCol)
        referralRecord.set('referrer', referrerUser.id)
        referralRecord.set('referred', referredUser.id)
        referralRecord.set('referral_code', rawCode)
        referralRecord.set('xp_referrer', XP_REFERRER)
        referralRecord.set('xp_referred', XP_REFERRED)
        referralRecord.set('status', 'concluido')
        txApp.save(referralRecord)

        // 6. Conceder XP padrão ao usuário que indicou (+30 XP)
        let refMonthXp = referrerUser.getInt('xp_month') || 0
        let refTotalXp = referrerUser.getInt('xp_total') || 0
        refMonthXp += XP_REFERRER
        refTotalXp += XP_REFERRER

        // 7. Conceder XP bônus de boas-vindas ao indicado (+20 XP)
        const targetMonthXp = referredUser.getInt('xp_month') || 0
        const targetTotalXp = referredUser.getInt('xp_total') || 0
        referredUser.set('xp_month', targetMonthXp + XP_REFERRED)
        referredUser.set('xp_total', targetTotalXp + XP_REFERRED)
        const newTargetLevel = Math.max(1, Math.floor((targetTotalXp + XP_REFERRED) / 350) + 1)
        if (newTargetLevel > referredUser.getInt('level')) {
          referredUser.set('level', newTargetLevel)
        }
        txApp.save(referredUser)

        // 8. In-App Notification para quem indicou (bônus de indicação do sistema de embaixador)
        const notifCol = txApp.findCollectionByNameOrId('notifications')
        const notifReferrer = new Record(notifCol)
        notifReferrer.set('user', referrerUser.id)
        notifReferrer.set('title', 'Amigo Convidado! +' + XP_REFERRER + ' XP 🎁')
        notifReferrer.set(
          'body',
          (referredUser.getString('name') || 'Um amigo') +
            ' acabou de entrar na comunidade com o seu convite. Bônus de indicação creditado: +' +
            XP_REFERRER +
            ' XP!',
        )
        notifReferrer.set('read', false)
        txApp.save(notifReferrer)

        // In-App Notification para o recém-chegado com +20 XP de boas-vindas
        const notifReferred = new Record(notifCol)
        notifReferred.set('user', referredUser.id)
        notifReferred.set('title', '+20 XP de boas-vindas! 🎉')
        notifReferred.set(
          'body',
          'Você entrou através do convite de ' +
            (referrerUser.getString('name') || 'um colega') +
            '! Concedemos +20 XP de boas-vindas no Planner 360.',
        )
        notifReferred.set('read', false)
        txApp.save(notifReferred)

        // 9. Verificar Níveis de Embaixador para quem indicou
        // Total de indicações concluídas pelo referrer agora
        const allCompletedReferrals = txApp.findRecordsByFilter(
          'referrals',
          'referrer = "' + referrerUser.id + '" && status = "concluido"',
          'created',
          500,
          0,
        )
        const totalSuccessfulCount = allCompletedReferrals.length

        // Obter marcos de embaixador já resgatados por este usuário
        const existingMilestones = txApp.findRecordsByFilter(
          'ambassador_milestones',
          'user = "' + referrerUser.id + '"',
          'created',
          100,
          0,
        )
        const redeemedKeys = {}
        for (let i = 0; i < existingMilestones.length; i++) {
          redeemedKeys[existingMilestones[i].getString('level_key')] = true
        }

        const newlyAwardedMilestones = []
        const milestonesCol = txApp.findCollectionByNameOrId('ambassador_milestones')

        for (let i = 0; i < AMBASSADOR_TIERS.length; i++) {
          const tier = AMBASSADOR_TIERS[i]
          if (totalSuccessfulCount >= tier.count && !redeemedKeys[tier.key]) {
            // Conceder marco de embaixador
            const milestoneRec = new Record(milestonesCol)
            milestoneRec.set('user', referrerUser.id)
            milestoneRec.set('level_key', tier.key)
            milestoneRec.set('level_title', tier.title)
            milestoneRec.set('friends_threshold', tier.count)
            milestoneRec.set('bonus_xp', tier.bonusXp)
            milestoneRec.set('awarded_at', new Date().toISOString())
            txApp.save(milestoneRec)

            // Somar bônus de XP do nível
            refMonthXp += tier.bonusXp
            refTotalXp += tier.bonusXp

            // Notificação in-app comemorativa do marco
            const milestoneNotif = new Record(notifCol)
            milestoneNotif.set('user', referrerUser.id)
            milestoneNotif.set(
              'title',
              '👑 Nível ' + tier.title + ' Alcançado! +' + tier.bonusXp + ' XP',
            )
            milestoneNotif.set(
              'body',
              'Parabéns! Você atingiu a incrível marca de ' +
                tier.count +
                ' amigos convidados para a Comunidade MudarCurso e desbloqueou o título de ' +
                tier.title +
                ' com bônus especial de +' +
                tier.bonusXp +
                ' XP!',
            )
            milestoneNotif.set('read', false)
            txApp.save(milestoneNotif)

            newlyAwardedMilestones.push(tier)
          }
        }

        // Atualizar XP e nível do referrer com bônus padrão + bônus de embaixador
        referrerUser.set('xp_month', refMonthXp)
        referrerUser.set('xp_total', refTotalXp)
        const newRefLevel = Math.max(1, Math.floor(refTotalXp / 350) + 1)
        if (newRefLevel > referrerUser.getInt('level')) {
          referrerUser.set('level', newRefLevel)
        }
        txApp.save(referrerUser)

        // 10. Disparar e-mail(s)
        try {
          const referrerEmail = referrerUser.getString('email')
          if (referrerEmail && !referrerUser.getBool('disabled')) {
            // E-mail padrão de indicação
            const htmlEmail =
              '<!DOCTYPE html><html><head><meta charset="utf-8">' +
              '<style>' +
              'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
              '.card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 34px rgba(139, 92, 246, 0.12); }' +
              '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 36px 24px; text-align: center; color: #ffffff; }' +
              '.header h1 { margin: 0; font-size: 24px; font-weight: 900; }' +
              '.header p { margin: 8px 0 0; opacity: 0.95; font-size: 13px; font-weight: 600; }' +
              '.content { padding: 30px 24px; font-size: 14px; line-height: 1.6; }' +
              '.bonus-badge { display: inline-block; background: #ede9fe; color: #6d28d9; padding: 6px 16px; border-radius: 99px; font-size: 13px; font-weight: 900; margin-bottom: 16px; }' +
              '.info-box { background: linear-gradient(135deg, #faf5ff, #fdf2f8); border: 1px solid #ede9fe; border-radius: 18px; padding: 20px; margin: 20px 0; }' +
              '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 14px 32px; border-radius: 99px; font-weight: 800; font-size: 14px; margin-top: 10px; }' +
              '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 24px; border-top: 1px solid #f1edfb; }' +
              '</style></head><body>' +
              '<div class="card">' +
              '<div class="header">' +
              '<h1>Seu Amigo Chegou! +' +
              XP_REFERRER +
              ' XP 🎁</h1>' +
              '<p>Programa de Indicação · Comunidade MudarCurso</p>' +
              '</div>' +
              '<div class="content">' +
              '<div style="text-align:center;"><span class="bonus-badge">🚀 Parabéns, ' +
              (referrerUser.getString('name') || 'Membro') +
              '!</span></div>' +
              '<p>Seu amigo <strong>' +
              (referredUser.getString('name') || 'um novo estudante') +
              '</strong> acabou de se cadastrar na Comunidade MudarCurso através do seu link exclusivo!</p>' +
              '<div class="info-box">' +
              '<p style="margin: 0; font-size: 14px; color: #4c1d95; font-weight: 800;">XP Creditado em sua Conta: +' +
              XP_REFERRER +
              ' XP</p>' +
              '<p style="margin: 6px 0 0; font-size: 12px; color: #6b5d84;">Agora vocês podem estudar juntos, trocar resumos e disputar o Duelo Semanal de XP no ranking!</p>' +
              '</div>' +
              '<p>Continue compartilhando seu link para conquistar novos crachás e subir de nível mais rápido:</p>' +
              '<div style="text-align: center;">' +
              '<a href="' +
              baseUrl +
              '/comunidade/indicacoes" class="btn">Ver Minhas Indicações</a>' +
              '</div>' +
              '</div>' +
              '<div class="footer">' +
              'Comunidade MudarCurso · Foco, Rotina e Resultados · <a href="' +
              baseUrl +
              '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
              '</div>' +
              '</div></body></html>'

            const mailMsg = new MailerMessage()
            mailMsg.from = { address: senderAddr, name: senderName }
            mailMsg.to = [{ address: referrerEmail, name: referrerUser.getString('name') }]
            mailMsg.subject =
              '🎉 Seu amigo entrou na Comunidade MudarCurso! (+' + XP_REFERRER + ' XP para você)'
            mailMsg.html = htmlEmail
            $app.newMailClient().send(mailMsg)
          }

          // Envio de e-mail de boas-vindas para o NOVO usuário indicado, com a mensagem de convite do embaixador
          const referredEmail = referredUser.getString('email')
          if (referredEmail && !referredUser.getBool('disabled')) {
            const referrerName = referrerUser.getString('name') || 'Um colega da comunidade'
            const customMsg = (referrerUser.getString('custom_invite_message') || '').trim()
            const defaultMsg =
              'Estou muito feliz por ter você aqui com a gente! Vamos estudar juntos no Planner 360, manter a ofensiva e conquistar nossos objetivos acadêmicos.'
            const displayedMsg = customMsg || defaultMsg

            const welcomeInviteEmailHtml =
              '<!DOCTYPE html><html><head><meta charset="utf-8">' +
              '<style>' +
              'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
              '.card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 34px rgba(139, 92, 246, 0.14); }' +
              '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 36px 24px; text-align: center; color: #ffffff; }' +
              '.header h1 { margin: 0; font-size: 24px; font-weight: 900; }' +
              '.header p { margin: 8px 0 0; opacity: 0.95; font-size: 13px; font-weight: 600; }' +
              '.content { padding: 30px 24px; font-size: 14px; line-height: 1.6; }' +
              '.bonus-tag { display: inline-block; background: #dcfce7; color: #15803d; padding: 6px 16px; border-radius: 99px; font-size: 13px; font-weight: 900; margin-bottom: 16px; }' +
              '.invite-quote { background: linear-gradient(135deg, #faf5ff, #fdf2f8); border-left: 4px solid #a855f7; border-radius: 14px; padding: 18px 20px; margin: 20px 0; }' +
              '.invite-quote small { display: block; font-size: 11px; font-weight: 800; color: #7c3aed; text-transform: uppercase; margin-bottom: 6px; letter-spacing: 0.5px; }' +
              '.invite-quote p { margin: 0; font-style: italic; color: #4c1d95; font-size: 14px; line-height: 1.5; }' +
              '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 99px; font-weight: 800; font-size: 14px; margin-top: 12px; box-shadow: 0 4px 16px rgba(124,58,237,0.3); }' +
              '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 24px; border-top: 1px solid #f1edfb; line-height: 1.6; }' +
              '</style></head><body>' +
              '<div class="card">' +
              '<div class="header">' +
              '<h1>Bem-vindo(a) à Comunidade MudarCurso! 💜</h1>' +
              '<p>Convite exclusivo aceito com sucesso</p>' +
              '</div>' +
              '<div class="content">' +
              '<div style="text-align:center;"><span class="bonus-tag">🎉 Bônus Inicial: +' +
              XP_REFERRED +
              ' XP Creditados!</span></div>' +
              '<p>Olá, <strong>' +
              (referredUser.getString('name') || 'Estudante') +
              '</strong>!</p>' +
              '<p>Você acabou de se juntar ao <strong>Planner 360</strong> através do convite de <strong>' +
              referrerName +
              '</strong>.</p>' +
              '<div class="invite-quote">' +
              '<small>Mensagem de ' +
              referrerName +
              ':</small>' +
              '<p>“' +
              displayedMsg +
              '”</p>' +
              '</div>' +
              '<p>Aproveite nossa Sala de Aula, biblioteca de materiais em PDF, simulados rápidos por disciplina e grupos de estudo colaborativos.</p>' +
              '<div style="text-align: center;">' +
              '<a href="' +
              baseUrl +
              '/comunidade" class="btn">Começar Meus Estudos Agora</a>' +
              '</div>' +
              '</div>' +
              '<div class="footer">' +
              'Comunidade MudarCurso · Foco, Rotina e Resultados · <a href="' +
              baseUrl +
              '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
              '</div>' +
              '</div></body></html>'

            const welcomeMsg = new MailerMessage()
            welcomeMsg.from = { address: senderAddr, name: senderName }
            welcomeMsg.to = [{ address: referredEmail, name: referredUser.getString('name') }]
            welcomeMsg.subject =
              '💌 Convite de ' +
              referrerName +
              ' aceito! Bem-vindo(a) à Comunidade MudarCurso (+' +
              XP_REFERRED +
              ' XP)'
            welcomeMsg.html = welcomeInviteEmailHtml
            $app.newMailClient().send(welcomeMsg)
            // Se subiu de nível de embaixador, envia e-mail oficial comemorativo do marco
            for (let j = 0; j < newlyAwardedMilestones.length; j++) {
              const awarded = newlyAwardedMilestones[j]
              const ambassadorEmailHtml =
                '<!DOCTYPE html><html><head><meta charset="utf-8">' +
                '<style>' +
                'body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #f6f3fb; margin: 0; padding: 24px; color: #2d264b; }' +
                '.card { max-width: 580px; margin: 0 auto; background: #ffffff; border-radius: 24px; overflow: hidden; box-shadow: 0 10px 34px rgba(139, 92, 246, 0.15); }' +
                '.header { background: linear-gradient(135deg, #7c3aed, #ec4899); padding: 40px 24px; text-align: center; color: #ffffff; }' +
                '.header h1 { margin: 0; font-size: 26px; font-weight: 900; }' +
                '.header p { margin: 8px 0 0; opacity: 0.95; font-size: 14px; font-weight: 600; }' +
                '.content { padding: 32px 24px; font-size: 14px; line-height: 1.6; }' +
                '.badge { display: inline-block; background: ' +
                awarded.badgeColor +
                '; color: #ffffff; padding: 8px 22px; border-radius: 99px; font-size: 14px; font-weight: 900; margin-bottom: 18px; text-transform: uppercase; letter-spacing: 0.5px; }' +
                '.info-box { background: linear-gradient(135deg, #faf5ff, #fdf2f8); border: 2px solid #ede9fe; border-radius: 20px; padding: 24px; margin: 24px 0; text-align: center; }' +
                '.btn { display: inline-block; background: linear-gradient(135deg, #7c3aed, #ec4899); color: #ffffff !important; text-decoration: none; padding: 14px 34px; border-radius: 99px; font-weight: 800; font-size: 14px; margin-top: 12px; }' +
                '.footer { text-align: center; font-size: 11px; color: #8c829e; padding: 22px 24px; border-top: 1px solid #f1edfb; }' +
                '</style></head><body>' +
                '<div class="card">' +
                '<div class="header">' +
                '<h1>👑 Novo Nível de Embaixador!</h1>' +
                '<p>Programa de Indicação · Comunidade MudarCurso</p>' +
                '</div>' +
                '<div class="content">' +
                '<div style="text-align:center;"><span class="badge">' +
                awarded.title +
                '</span></div>' +
                '<p style="font-size: 16px; font-weight: 800; text-align: center; color: #4c1d95;">Parabéns, ' +
                (referrerUser.getString('name') || 'Embaixador') +
                '!</p>' +
                '<p>Você atingiu a marca de <strong>' +
                awarded.count +
                ' amigos</strong> cadastrados na Comunidade MudarCurso e acaba de ser promovido a <strong>' +
                awarded.title +
                '</strong>!</p>' +
                '<div class="info-box">' +
                '<p style="margin: 0; font-size: 20px; color: #7c3aed; font-weight: 900;">+' +
                awarded.bonusXp +
                ' XP de Bônus Concedido</p>' +
                '<p style="margin: 8px 0 0; font-size: 13px; color: #6b5d84;">Sua dedicação fortalece nossa comunidade de estudantes e concurseiros. Seu novo selo já está ativo no seu perfil!</p>' +
                '</div>' +
                '<div style="text-align: center;">' +
                '<a href="' +
                baseUrl +
                '/comunidade/indicacoes" class="btn">Acessar Painel de Embaixador</a>' +
                '</div>' +
                '</div>' +
                '<div class="footer">' +
                'Comunidade MudarCurso · Foco, Rotina e Resultados · <a href="' +
                baseUrl +
                '" style="color:#7c3aed;text-decoration:none;">www.mudarcurso.com.br</a>' +
                '</div>' +
                '</div></body></html>'

              const ambMsg = new MailerMessage()
              ambMsg.from = { address: senderAddr, name: senderName }
              ambMsg.to = [{ address: referrerEmail, name: referrerUser.getString('name') }]
              ambMsg.subject =
                '👑 Você se tornou ' + awarded.title + '! (+' + awarded.bonusXp + ' XP Bônus)'
              ambMsg.html = ambassadorEmailHtml
              $app.newMailClient().send(ambMsg)
            }
          }
        } catch (mailErr) {
          console.warn('Aviso: falha ao enviar e-mail de indicação/embaixador:', mailErr)
        }

        result = {
          success: true,
          referral_id: referralRecord.id,
          referrer_id: referrerUser.id,
          referrer_name: referrerUser.getString('name'),
          referral_code: rawCode,
          xp_referrer: XP_REFERRER,
          xp_referred: XP_REFERRED,
          new_ambassador_tiers: newlyAwardedMilestones,
        }
      })
    } catch (err) {
      console.error('Erro ao reivindicar indicação:', err)
      return e.json(400, { error: err.message || 'Falha ao processar código de indicação' })
    }

    return e.json(200, result)
  },
  $apis.requireAuth(),
)
