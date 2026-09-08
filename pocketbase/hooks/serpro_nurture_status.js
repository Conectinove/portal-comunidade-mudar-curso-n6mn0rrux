// Endpoint administrativo para consultar métricas e últimos leads de carrinho abandonado
// e opcionalmente forçar execução da nutrição
routerAdd(
  'GET',
  '/backend/v1/serpro/nurture-status',
  (e) => {
    const authRecord = e.auth
    if (!authRecord || authRecord.getString('role') !== 'admin') {
      return e.forbiddenError('Acesso negado: apenas administradores.')
    }

    try {
      let leadsCol = null
      try {
        leadsCol = $app.findCollectionByNameOrId('checkout_leads')
      } catch (_) {
        return e.json(200, {
          total_leads: 0,
          matriculados: 0,
          abandonados: 0,
          taxa_conversao: 0,
          total_sent_emails: 0,
          recent_leads: [],
        })
      }

      const allLeads = $app.findRecordsByFilter('checkout_leads', "id != ''", '-visited_at', 200, 0)
      let total = allLeads.length
      let matriculados = 0
      let totalSent = 0

      for (const l of allLeads) {
        if (l.getBool('matriculado') === true) {
          matriculados++
        }
        totalSent += l.getInt('sent_count') || 0
      }

      const abandonados = total - matriculados
      const taxa = total > 0 ? Math.round((matriculados / total) * 100) : 0

      const recent = allLeads.slice(0, 10).map((l) => ({
        id: l.id,
        email: l.getString('email'),
        nome: l.getString('nome') || 'Não informado',
        visited_at: l.getString('visited_at'),
        last_reminder_at: l.getString('last_reminder_at'),
        sent_count: l.getInt('sent_count') || 0,
        matriculado: l.getBool('matriculado') === true,
        checkout_token: l.getString('checkout_token'),
      }))

      return e.json(200, {
        total_leads: total,
        matriculados: matriculados,
        abandonados: abandonados,
        taxa_conversao: taxa,
        total_sent_emails: totalSent,
        recent_leads: recent,
      })
    } catch (err) {
      return e.json(500, { error: 'Falha ao buscar status de nutrição: ' + String(err) })
    }
  },
  $apis.requireAuth(),
)
