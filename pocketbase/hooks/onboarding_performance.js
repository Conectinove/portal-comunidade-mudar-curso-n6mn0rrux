// Hook de estatísticas e recálculo de status de onboarding
// Atualiza status dinamicamente ("no_prazo", "atrasado" se > 7 dias, "em_risco" se > 14 dias sem avançar)
// e retorna dados consolidados para a aba Desempenho
routerAdd(
  'GET',
  '/backend/v1/onboarding/performance',
  (e) => {
    const authRecord = e.auth
    if (!authRecord || authRecord.getString('role') !== 'admin') {
      return e.forbiddenError('Acesso restrito a administradores.')
    }

    // 1. Recalcular status de contas ativas com base no tempo sem avanço
    const now = new Date().getTime()
    let accounts = []
    try {
      accounts = $app.findRecordsByFilter('onboarding_accounts', "id != ''", '-created', 500, 0)
    } catch (_) {
      accounts = []
    }

    let totalAccounts = accounts.length
    let countNoPrazo = 0
    let countAtrasado = 0
    let countEmRisco = 0
    let countConcluido = 0
    let countAtivas = 0
    let countInativas = 0

    for (const acc of accounts) {
      const isActive = acc.getBool('is_active')
      const curStatus = acc.getString('progress_status')

      if (isActive) countAtivas++
      else countInativas++

      if (curStatus === 'concluido') {
        countConcluido++
        continue
      }

      const createdStr = acc.getString('created')
      const lastAdvancedStr = acc.getString('last_step_advanced_at') || createdStr
      const refDate = lastAdvancedStr ? new Date(lastAdvancedStr).getTime() : now
      const daysSinceAdvance = Math.floor((now - refDate) / (1000 * 60 * 60 * 24))

      // Dias ativos totais
      const createdDate = createdStr ? new Date(createdStr).getTime() : now
      const totalDaysActive = Math.max(1, Math.floor((now - createdDate) / (1000 * 60 * 60 * 24)))
      if (acc.getInt('days_active') !== totalDaysActive) {
        acc.set('days_active', totalDaysActive)
      }

      let nextStatus = 'no_prazo'
      if (daysSinceAdvance >= 14) {
        nextStatus = 'em_risco'
      } else if (daysSinceAdvance >= 7) {
        nextStatus = 'atrasado'
      }

      if (curStatus !== nextStatus) {
        acc.set('progress_status', nextStatus)
        try {
          $app.save(acc)
        } catch (_) {}
      }

      if (nextStatus === 'no_prazo') countNoPrazo++
      else if (nextStatus === 'atrasado') countAtrasado++
      else if (nextStatus === 'em_risco') countEmRisco++
    }

    // 2. Agregação de eventos
    let events = []
    try {
      events = $app.findRecordsByFilter('onboarding_events', "id != ''", '-created', 1000, 0)
    } catch (_) {
      events = []
    }

    let channelStats = {
      whatsapp: { total: 0, enviado: 0, falhou: 0 },
      email: { total: 0, enviado: 0, falhou: 0 },
      site: { total: 0, enviado: 0, falhou: 0 },
    }

    const stepStuckCounts = {}
    for (let i = 1; i <= 8; i++) {
      stepStuckCounts[i] = 0
    }

    for (const acc of accounts) {
      if (acc.getString('progress_status') !== 'concluido' && acc.getBool('is_active')) {
        const step = acc.getInt('current_step') || 1
        stepStuckCounts[step] = (stepStuckCounts[step] || 0) + 1
      }
    }

    for (const ev of events) {
      const ch = ev.getString('channel')
      const st = ev.getString('status')
      if (channelStats[ch]) {
        channelStats[ch].total++
        if (st === 'enviado' || st === 'lido') channelStats[ch].enviado++
        else if (st === 'falhou') channelStats[ch].falhou++
      }
    }

    const completionRate =
      totalAccounts > 0 ? Math.round((countConcluido / totalAccounts) * 100) : 0

    return e.json(200, {
      summary: {
        total_accounts: totalAccounts,
        active_accounts: countAtivas,
        inactive_accounts: countInativas,
        no_prazo: countNoPrazo,
        atrasado: countAtrasado,
        em_risco: countEmRisco,
        concluido: countConcluido,
        completion_rate: completionRate,
      },
      channels: channelStats,
      step_distribution: stepStuckCounts,
      recent_events_count: events.length,
    })
  },
  $apis.requireAuth(),
)
