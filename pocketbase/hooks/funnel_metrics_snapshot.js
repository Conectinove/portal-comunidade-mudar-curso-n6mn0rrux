// Hook de snapshot diário das métricas do funil (funnel_metrics_snapshots)
// Executa 1x por dia (03:00 UTC) e grava o snapshot das 6 métricas sem duplicar se já existir no dia.
// Também expõe endpoint POST /backend/v1/funnel/snapshot para acionamento manual por Admin Master.

// 1. Cron diário às 03:00 UTC
cronAdd('funnel_metrics_snapshot', '0 3 * * *', () => {
  try {
    const todayStr = new Date().toISOString().slice(0, 10)
    const snapshotsCol = $app.findCollectionByNameOrId('funnel_metrics_snapshots')

    // Verificar idempotência do dia
    try {
      const existing = $app.findFirstRecordByFilter(
        'funnel_metrics_snapshots',
        'snapshot_date = "' + todayStr + '"',
      )
      if (existing) {
        console.log(
          '[funnel-snapshot] Snapshot do dia ' + todayStr + ' já existe. Ignorando duplicação.',
        )
        return
      }
    } catch (_) {}

    // Buscar todos os leads da coleção crm_leads
    let leads = []
    try {
      leads = $app.findRecordsByFilter('crm_leads', '', '-created', 1000, 0)
    } catch (e) {
      console.warn('[funnel-snapshot] Aviso ao carregar crm_leads:', e)
    }

    const totalLeads = leads.length
    let matriculados = 0
    let valorEmNegociacao = 0
    let totalValorMatriculados = 0
    let somaDiasNoFunil = 0
    const porOrigemMap = {}
    const now = Date.now()

    for (let i = 0; i < leads.length; i++) {
      const lead = leads[i]
      const status = (lead.getString('status') || '').toLowerCase()
      const valor = lead.getInt('valor_estimado') || 497

      // Origem
      const orig = (lead.getString('origem_canal') || 'Outro').trim() || 'Outro'
      porOrigemMap[orig] = (porOrigemMap[orig] || 0) + 1

      // Tempo no funil
      const cStr = lead.getString('created')
      const uStr = lead.getString('updated')
      const tCreated = cStr ? new Date(cStr).getTime() : now
      const tEnd = uStr ? new Date(uStr).getTime() : now
      const diffDias = Math.max(0, (tEnd - tCreated) / (1000 * 60 * 60 * 24))
      somaDiasNoFunil += diffDias

      if (status === 'ganho' || status === 'matriculado') {
        matriculados++
        totalValorMatriculados += valor
      } else if (status === 'proposta' || status === 'negociacao') {
        valorEmNegociacao += valor
      }
    }

    const taxaConversao = totalLeads > 0 ? (matriculados / totalLeads) * 100 : 0
    const ticketMedio = matriculados > 0 ? totalValorMatriculados / matriculados : 0
    const tempoMedioDias = totalLeads > 0 ? somaDiasNoFunil / totalLeads : 0

    const leadsPorOrigem = Object.keys(porOrigemMap).map((canal) => ({
      canal: canal,
      count: porOrigemMap[canal],
      percent: totalLeads > 0 ? Math.round((porOrigemMap[canal] / totalLeads) * 100) : 0,
    }))

    const record = new Record(snapshotsCol, {
      snapshot_date: todayStr,
      total_leads: totalLeads,
      taxa_conversao: Math.round(taxaConversao * 10) / 10,
      valor_em_negociacao: Math.round(valorEmNegociacao),
      ticket_medio: Math.round(ticketMedio),
      tempo_medio_dias: Math.round(tempoMedioDias * 10) / 10,
      matriculados: matriculados,
      leads_por_origem: leadsPorOrigem,
      created_by: 'cron_daily',
    })

    $app.save(record)
    console.log('[funnel-snapshot] Snapshot gravado com sucesso para ' + todayStr)
  } catch (err) {
    console.error('[funnel-snapshot] Erro ao gravar snapshot no cron:', err)
  }
})

// 2. Endpoint HTTP POST para disparo manual
routerAdd('POST', '/backend/v1/funnel/snapshot', (e) => {
  const auth = e.auth
  if (!auth) {
    return e.json(401, { error: 'Não autorizado' })
  }
  const role = auth.getString('role')
  if (role !== 'admin_master' && role !== 'admin') {
    return e.json(403, { error: 'Apenas administradores podem gerar o snapshot manual.' })
  }

  try {
    const todayStr = new Date().toISOString().slice(0, 10)
    const snapshotsCol = $app.findCollectionByNameOrId('funnel_metrics_snapshots')

    let existingRecord = null
    try {
      existingRecord = $app.findFirstRecordByFilter(
        'funnel_metrics_snapshots',
        'snapshot_date = "' + todayStr + '"',
      )
    } catch (_) {}

    // Buscar leads
    let leads = []
    try {
      leads = $app.findRecordsByFilter('crm_leads', '', '-created', 1000, 0)
    } catch (errLeads) {
      console.warn('[funnel-snapshot] Erro crm_leads:', errLeads)
    }

    const totalLeads = leads.length
    let matriculados = 0
    let valorEmNegociacao = 0
    let totalValorMatriculados = 0
    let somaDiasNoFunil = 0
    const porOrigemMap = {}
    const now = Date.now()

    for (let i = 0; i < leads.length; i++) {
      const lead = leads[i]
      const status = (lead.getString('status') || '').toLowerCase()
      const valor = lead.getInt('valor_estimado') || 497

      const orig = (lead.getString('origem_canal') || 'Outro').trim() || 'Outro'
      porOrigemMap[orig] = (porOrigemMap[orig] || 0) + 1

      const cStr = lead.getString('created')
      const uStr = lead.getString('updated')
      const tCreated = cStr ? new Date(cStr).getTime() : now
      const tEnd = uStr ? new Date(uStr).getTime() : now
      const diffDias = Math.max(0, (tEnd - tCreated) / (1000 * 60 * 60 * 24))
      somaDiasNoFunil += diffDias

      if (status === 'ganho' || status === 'matriculado') {
        matriculados++
        totalValorMatriculados += valor
      } else if (status === 'proposta' || status === 'negociacao') {
        valorEmNegociacao += valor
      }
    }

    const taxaConversao = totalLeads > 0 ? (matriculados / totalLeads) * 100 : 0
    const ticketMedio = matriculados > 0 ? totalValorMatriculados / matriculados : 0
    const tempoMedioDias = totalLeads > 0 ? somaDiasNoFunil / totalLeads : 0

    const leadsPorOrigem = Object.keys(porOrigemMap).map((canal) => ({
      canal: canal,
      count: porOrigemMap[canal],
      percent: totalLeads > 0 ? Math.round((porOrigemMap[canal] / totalLeads) * 100) : 0,
    }))

    let targetRecord = existingRecord
    if (!targetRecord) {
      targetRecord = new Record(snapshotsCol, {
        snapshot_date: todayStr,
      })
    }

    targetRecord.set('total_leads', totalLeads)
    targetRecord.set('taxa_conversao', Math.round(taxaConversao * 10) / 10)
    targetRecord.set('valor_em_negociacao', Math.round(valorEmNegociacao))
    targetRecord.set('ticket_medio', Math.round(ticketMedio))
    targetRecord.set('tempo_medio_dias', Math.round(tempoMedioDias * 10) / 10)
    targetRecord.set('matriculados', matriculados)
    targetRecord.set('leads_por_origem', leadsPorOrigem)
    targetRecord.set('created_by', 'manual_' + auth.id)

    $app.save(targetRecord)

    return e.json(200, {
      success: true,
      snapshot: targetRecord,
      message: 'Snapshot gerado com sucesso para ' + todayStr,
    })
  } catch (err) {
    console.error('[funnel-snapshot] Erro ao processar snapshot manual:', err)
    return e.json(500, { error: 'Falha ao processar snapshot: ' + err })
  }
})
