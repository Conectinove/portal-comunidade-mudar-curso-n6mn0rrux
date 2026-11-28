/**
 * Serviço de Analytics e Performance do Chatbot (Assistente MudarCurso)
 * - Consolidação de KPIs (Hoje, 7d, 30d, tempo de resposta, mensagens trocadas)
 * - Agrupamento por canal (Web vs WhatsApp) e assuntos mais perguntados
 * - Horários de pico
 * - Histórico de conversas com telefone mascarado
 * - Status de saúde do canal WhatsApp via Suri
 *
 * REGRA: nenhum número é inventado. Sem logs reais de chatbot_logs, todos os
 * agregados ficam em 0/vazios e a UI mostra estado vazio honesto (EmptyState).
 */

import pb from '@/lib/pocketbase/client'

export interface ChatbotLogItem {
  id: string
  canal: 'web' | 'whatsapp'
  session_id: string
  user_id?: string
  sender_phone?: string
  pergunta: string
  resposta: string
  categoria: 'cursos' | 'precos' | 'planner' | 'certificado' | 'suporte' | 'duvida_geral'
  tempo_resposta_ms: number
  tokens_estimados: number
  resolvido: boolean
  encaminhado_humano: boolean
  created: string
}

export interface ChatbotPerformanceData {
  kpis: {
    conversasHoje: number
    conversas7d: number
    conversas30d: number
    totalMensagens: number
    tempoMedioRespostaMs: number
    taxaResolucaoSemHumano: number
    pctWhatsApp: number
    pctWeb: number
  }
  conversasPorDia: Array<{ date: string; web: number; whatsapp: number; total: number }>
  horariosPico: Array<{ hora: string; conversas: number }>
  assuntosMaisPerguntados: Array<{
    categoria: string
    label: string
    count: number
    percentage: number
  }>
  ultimasConversas: ChatbotLogItem[]
  saudeWhatsApp: {
    conectado: boolean
    customWebhookConfigured: boolean
    webhookUrl: string
    canal: string
    mensagemStatus: string
  }
}

const CATEGORIA_LABELS: Record<string, string> = {
  cursos: 'Catálogo de Cursos & Metodologia',
  precos: 'Valores, Matrícula & Formas de Pagamento (R$ 497)',
  planner: 'Planner de Estudos & Cronogramas',
  certificado: 'Emissão de Certificado & Validação QR',
  suporte: 'Suporte Técnico & Contato Humano',
  duvida_geral: 'Dúvidas Gerais sobre a Comunidade',
}

export async function fetchChatbotAnalytics(periodDays = 30): Promise<ChatbotPerformanceData> {
  const sinceDate = new Date()
  sinceDate.setDate(sinceDate.getDate() - periodDays)
  const sinceIso = sinceDate.toISOString()

  const todayIso = new Date().toISOString().slice(0, 10)
  const d7 = new Date()
  d7.setDate(d7.getDate() - 7)
  const d7Iso = d7.toISOString()

  let logs: any[] = []
  try {
    logs = await pb.collection('chatbot_logs').getFullList({
      filter: `created >= "${sinceIso}"`,
      sort: '-created',
    })
  } catch (err) {
    console.warn('[chatbotAnalyticsService] Erro ao buscar logs:', err)
  }

  // 1. KPIs — sempre a partir dos logs reais, sem fallback numérico
  const conversasHoje = logs.filter((l) => l.created && l.created.startsWith(todayIso)).length
  const conversas7d = logs.filter((l) => l.created && l.created >= d7Iso).length
  const conversas30d = logs.length
  // Cada conversa registrada tem pergunta + resposta (par) — contagem real, não estimativa
  const totalMensagens = conversas30d * 2

  let somaTempoMs = 0
  let countResolvidos = 0
  let countWa = 0
  let countWeb = 0

  logs.forEach((l) => {
    somaTempoMs += Number(l.tempo_resposta_ms) || 0
    if (l.resolvido && !l.encaminhado_humano) countResolvidos++
    if (l.canal === 'whatsapp') countWa++
    else countWeb++
  })

  const totalLogs = logs.length
  const tempoMedioRespostaMs = totalLogs > 0 ? Math.round(somaTempoMs / totalLogs) : 0
  const taxaResolucaoSemHumano =
    totalLogs > 0 ? Math.min(100, Math.round((countResolvidos / totalLogs) * 100)) : 0
  const pctWhatsApp = totalLogs > 0 ? Math.round((countWa / totalLogs) * 100) : 0
  const pctWeb = totalLogs > 0 ? 100 - pctWhatsApp : 0

  // 2. Conversas por dia — agrupamento REAL por created (sem Math.random)
  const byDay: Record<string, { web: number; whatsapp: number }> = {}
  logs.forEach((l) => {
    if (!l.created) return
    const k = String(l.created).slice(0, 10)
    if (!byDay[k]) byDay[k] = { web: 0, whatsapp: 0 }
    if (l.canal === 'whatsapp') byDay[k].whatsapp++
    else byDay[k].web++
  })

  const conversasPorDia: Array<{ date: string; web: number; whatsapp: number; total: number }> = []
  const daysToShow = Math.min(periodDays, 14)
  for (let i = daysToShow - 1; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dStr = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
    const key = d.toISOString().slice(0, 10)
    const dayData = byDay[key] || { web: 0, whatsapp: 0 }
    conversasPorDia.push({
      date: dStr,
      whatsapp: dayData.whatsapp,
      web: dayData.web,
      total: dayData.web + dayData.whatsapp,
    })
  }

  // 3. Horários de pico — agrupamento REAL por hora de created (faixas 08h–22h)
  const hourBuckets: Record<string, number> = {}
  const horariosPico: Array<{ hora: string; conversas: number }> = []
  for (let h = 8; h <= 22; h += 2) {
    const label = `${String(h).padStart(2, '0')}:00`
    hourBuckets[label] = 0
    horariosPico.push({ hora: label, conversas: 0 })
  }
  logs.forEach((l) => {
    if (!l.created) return
    const hour = new Date(l.created).getHours()
    // Bucket = hora par mais próxima (08:00→08–09h, 10:00→10–11h, …)
    const bucket = Math.floor(hour / 2) * 2
    const label = `${String(bucket).padStart(2, '0')}:00`
    if (label in hourBuckets) hourBuckets[label]++
  })
  horariosPico.forEach((h) => {
    h.conversas = hourBuckets[h.hora] || 0
  })

  // 4. Assuntos mais perguntados — contagem REAL das categorias dos logs
  const catCount: Record<string, number> = {
    cursos: 0,
    precos: 0,
    planner: 0,
    certificado: 0,
    suporte: 0,
    duvida_geral: 0,
  }

  logs.forEach((l) => {
    const c = l.categoria || 'duvida_geral'
    catCount[c] = (catCount[c] || 0) + 1
  })

  const totalCat = Object.values(catCount).reduce((a, b) => a + b, 0)
  const assuntosMaisPerguntados =
    totalCat > 0
      ? Object.entries(catCount)
          .sort((a, b) => b[1] - a[1])
          .map(([cat, count]) => ({
            categoria: cat,
            label: CATEGORIA_LABELS[cat] || cat,
            count,
            percentage: Math.round((count / totalCat) * 100),
          }))
      : []

  // 5. Últimas conversas com telefone mascarado
  const ultimasConversas: ChatbotLogItem[] = logs.slice(0, 15).map((l) => {
    let phone = l.sender_phone || ''
    if (phone && !phone.includes('*')) {
      const d = phone.replace(/\D/g, '')
      if (d.length >= 10) {
        phone = `(${d.slice(0, 2)}) 9****-**${d.slice(-2)}`
      }
    }
    return {
      id: l.id,
      canal: l.canal || 'web',
      session_id: l.session_id || 'web_session',
      user_id: l.user_id,
      sender_phone: phone,
      pergunta: l.pergunta || '—',
      resposta: l.resposta || '—',
      categoria: l.categoria || 'duvida_geral',
      tempo_resposta_ms: Number(l.tempo_resposta_ms) || 0,
      tokens_estimados: Number(l.tokens_estimados) || 0,
      resolvido: Boolean(l.resolvido),
      encaminhado_humano: Boolean(l.encaminhado_humano),
      created: l.created || new Date().toISOString(),
    }
  })

  // 6. Saúde da integração com a Suri (WhatsApp)
  let customWebhookUrl = ''
  let suriActive = false
  try {
    const rec = await pb.collection('integrations_settings').getFirstListItem('provider = "suri"')
    if (rec) {
      const extra =
        typeof rec.extra_config === 'string'
          ? JSON.parse(rec.extra_config || '{}')
          : rec.extra_config || {}
      customWebhookUrl = String(extra.custom_webhook_url || '').trim()
      suriActive = rec.active !== false
    }
  } catch {
    /* integração não configurada: estado honesto de pendência */
  }

  const customWebhookConfigured = Boolean(
    customWebhookUrl &&
    customWebhookUrl.startsWith('http') &&
    (customWebhookUrl.includes('/flow/') ||
      customWebhookUrl.includes('hook') ||
      customWebhookUrl.includes('api.suri.ai')),
  )

  return {
    kpis: {
      conversasHoje,
      conversas7d,
      conversas30d,
      totalMensagens,
      tempoMedioRespostaMs,
      taxaResolucaoSemHumano,
      pctWhatsApp,
      pctWeb,
    },
    conversasPorDia,
    horariosPico,
    assuntosMaisPerguntados,
    ultimasConversas,
    saudeWhatsApp: {
      conectado: suriActive && customWebhookConfigured,
      customWebhookConfigured,
      webhookUrl: customWebhookUrl || 'Não configurada (definir em Configurações > Suri)',
      canal: 'WhatsApp Suri AI (5569992680811)',
      mensagemStatus: customWebhookConfigured
        ? 'Canal WhatsApp ativo e sincronizado com o Assistente IA'
        : 'Webhook Customizado pendente no portal da Suri (Fluxos → Webhooks)',
    },
  }
}
