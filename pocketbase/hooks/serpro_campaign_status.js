// Endpoint para consultar status e histórico da campanha de e-mail SERPRÓ
routerAdd('GET', '/backend/v1/campaigns/serpro-launch/status', (e) => {
  const authRecord = e.auth
  if (!authRecord || authRecord.getString('role') !== 'admin') {
    return e.forbiddenError('Acesso negado: apenas administradores podem consultar a campanha.')
  }

  const campaignKey = 'serpro_launch_2026'

  let totalMembers = 0
  let activeMembers = 0
  let enrolledCount = 0
  let campaignSentCount = 0
  let campaignFailCount = 0
  let campaignSkippedCount = 0
  let lastDispatchedAt = null
  const logs = []

  try {
    const allUsers = $app.findRecordsByFilter('users', "id != ''", '-created', 500, 0)
    totalMembers = allUsers.length
    for (const u of allUsers) {
      if (!u.getBool('disabled')) {
        activeMembers++
      }
    }
  } catch (_) {}

  try {
    const paidEnrollments = $app.findRecordsByFilter(
      'enrollments',
      'payment_status = "paga"',
      '-created',
      500,
      0,
    )
    enrolledCount = paidEnrollments.length
  } catch (_) {}

  try {
    const records = $app.findRecordsByFilter(
      'email_campaigns',
      'campaign_key = "' + campaignKey + '"',
      '-sent_at',
      100,
      0,
    )

    for (const rec of records) {
      const st = rec.getString('status')
      if (st === 'enviado') campaignSentCount++
      else if (st === 'falha') campaignFailCount++
      else if (st === 'ignorado') campaignSkippedCount++

      if (!lastDispatchedAt) {
        lastDispatchedAt = rec.getString('sent_at')
      }

      if (logs.length < 20) {
        logs.push({
          id: rec.id,
          recipient: rec.getString('recipient_email'),
          status: st,
          sent_at: rec.getString('sent_at'),
          error_message: rec.getString('error_message') || null,
        })
      }
    }
  } catch (_) {}

  return e.json(200, {
    campaign_key: campaignKey,
    campaign_name: '🚀 Lançamento: Curso SERPRÓ — vagas abertas na MudarCurso!',
    dispatched: campaignSentCount > 0,
    total_sent: campaignSentCount,
    total_failures: campaignFailCount,
    total_skipped: campaignSkippedCount,
    last_dispatched_at: lastDispatchedAt,
    target_community_active_members: activeMembers,
    current_enrolled_count: enrolledCount,
    recent_logs: logs,
  })
})
