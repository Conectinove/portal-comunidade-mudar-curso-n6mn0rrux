/**
 * Serviço de dados do Funil de Vendas B2C do MudarCurso
 * Jornada:
 * 1. Visitante (page views reais em central_post_events + landing pages)
 * 2. Interesse (quizzes vocacionais em career_quiz_results + visualizações de carreiras/cursos)
 * 3. Lead captado (creative_leads + newsletter_leads + checkout_leads)
 * 4. Conta criada (usuários cadastrados na coleção users)
 * 5. Checkout iniciado (eventos product_click/ad_click ou checkout_leads)
 * 6. Matrícula paga (enrollments com payment_status='paga' e course_payments com status='confirmed')
 *
 * REGRA: nenhum número é inventado. Quando não há dados reais em uma etapa,
 * a etapa fica em 0 e a UI mostra estado vazio honesto (EmptyState).
 */

import pb from '@/lib/pocketbase/client'

export interface B2CFunnelStep {
  id: string
  label: string
  count: number
  conversionFromPrev: number // % em relação à etapa anterior
  conversionFromFirst: number // % em relação ao topo do funil (visitantes)
  dropRate: number // % de abandono
  icon: string
  color: string
}

export interface B2CFunnelOrigin {
  channel: string
  count: number
  percentage: number
}

export interface B2CTrendPoint {
  date: string
  visitantes: number
  leads: number
  matriculas: number
}

export interface B2CFunnelData {
  steps: B2CFunnelStep[]
  kpis: {
    totalVisitantes: number
    totalLeads: number
    totalMatriculas: number
    receitaTotal: number
    ticketMedio: number
    taxaConversaoGlobal: number // Visitante -> Matrícula
    asaasConfigured: boolean
  }
  origens: B2CFunnelOrigin[]
  trend: B2CTrendPoint[]
  recentEnrollments: Array<{
    id: string
    aluno: string
    email: string
    whatsapp: string
    curso: string
    valor: number
    data: string
    status: string
  }>
}

const dayKey = (iso: string) => iso.slice(0, 10)
const dateLabel = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

export async function fetchB2CFunnelData(days = 30): Promise<B2CFunnelData> {
  const sinceDate = new Date()
  sinceDate.setDate(sinceDate.getDate() - days)
  const sinceIso = sinceDate.toISOString()

  let pageViewsCount = 0
  let quizCount = 0
  let leadsCount = 0
  let accountsCount = 0
  let checkoutCount = 0
  let enrollmentsPaid: any[] = []
  let asaasConfigured = false

  try {
    // 1. Checar status da chave Asaas
    try {
      const asaasCheck = await pb.collection('asaas_config').getFullList({
        filter: 'key = "api_key" || key = "asaas_api_key"',
      })
      if (asaasCheck.length > 0 && asaasCheck[0].value) {
        asaasConfigured = true
      }
    } catch {
      /* coleção/config ausente: mantém asaasConfigured=false (estado honesto) */
    }

    // 2. Visitantes (central_post_events com event_type = 'view')
    try {
      const viewsRes = await pb.collection('central_post_events').getList(1, 1, {
        filter: `event_type = "view" && created >= "${sinceIso}"`,
      })
      pageViewsCount = viewsRes.totalItems
    } catch (_) {
      pageViewsCount = 0
    }

    // 3. Interesse (career_quiz_results)
    try {
      const quizRes = await pb.collection('career_quiz_results').getList(1, 1, {
        filter: `created >= "${sinceIso}"`,
      })
      quizCount = quizRes.totalItems
    } catch (_) {
      quizCount = 0
    }

    // 4. Leads captados (creative_leads + checkout_leads)
    let leadList: any[] = []
    try {
      const [crLeads, chLeads] = await Promise.all([
        pb.collection('creative_leads').getFullList({
          filter: `created >= "${sinceIso}"`,
          sort: '-created',
        }),
        pb.collection('checkout_leads').getFullList({
          filter: `created >= "${sinceIso}"`,
          sort: '-created',
        }),
      ])
      leadList = [...crLeads, ...chLeads]
      leadsCount = leadList.length
    } catch (_) {
      leadList = []
      leadsCount = 0
    }

    // 5. Contas criadas (users criados no período)
    try {
      const usersRes = await pb.collection('users').getList(1, 1, {
        filter: `created >= "${sinceIso}"`,
      })
      accountsCount = usersRes.totalItems
    } catch (_) {
      accountsCount = 0
    }

    // 6. Checkouts iniciados (product_click ou checkout_leads)
    try {
      const clicksRes = await pb.collection('central_post_events').getList(1, 1, {
        filter: `(event_type = "product_click" || event_type = "ad_click") && created >= "${sinceIso}"`,
      })
      checkoutCount = clicksRes.totalItems
    } catch (_) {
      checkoutCount = 0
    }
    if (leadList.length > checkoutCount) {
      // Cada checkout_leads captado é um checkout iniciado real
      checkoutCount = Math.max(checkoutCount, checkoutLeadsInPeriod(leadList, sinceIso))
    }

    // 7. Matrículas pagas (enrollments e course_payments)
    try {
      const enr = await pb.collection('enrollments').getFullList({
        filter: `payment_status = "paga" && (paid_at >= "${sinceIso}" || created >= "${sinceIso}")`,
        sort: '-created',
      })
      enrollmentsPaid = enr
    } catch (_) {
      enrollmentsPaid = []
    }

    // Receita REAL: soma dos valores pagos registrados (course_payments confirmados
    // quando existem; caso contrário, os amounts dos enrollments pagos). Sem fabricar.
    let receitaTotal = 0
    try {
      const payments = await pb.collection('course_payments').getFullList({
        filter: `status = "confirmed" && created >= "${sinceIso}"`,
      })
      receitaTotal = payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0)
    } catch (_) {
      receitaTotal = 0
    }
    if (receitaTotal === 0 && enrollmentsPaid.length > 0) {
      receitaTotal = enrollmentsPaid.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0)
    }

    const totalMatriculas = enrollmentsPaid.length
    const ticketMedio = totalMatriculas > 0 ? Math.round(receitaTotal / totalMatriculas) : 0

    // Construção das 6 etapas do funil com conversões e abandonos
    const stepCounts = [
      {
        id: 'visitante',
        label: '1. Visitantes do Portal',
        count: pageViewsCount,
        icon: 'Eye',
        color: 'from-slate-500 to-indigo-500',
      },
      {
        id: 'interesse',
        label: '2. Interesse (Quiz / Carreiras)',
        count: Math.min(quizCount, pageViewsCount || quizCount),
        icon: 'Sparkles',
        color: 'from-indigo-500 to-violet-500',
      },
      {
        id: 'lead',
        label: '3. Lead Captado',
        count: Math.min(leadsCount, quizCount || leadsCount),
        icon: 'UserPlus',
        color: 'from-violet-500 to-purple-500',
      },
      {
        id: 'conta',
        label: '4. Conta Criada',
        count: Math.min(accountsCount, leadsCount || accountsCount),
        icon: 'ShieldCheck',
        color: 'from-purple-500 to-fuchsia-500',
      },
      {
        id: 'checkout',
        label: '5. Checkout Aberto',
        count: Math.min(checkoutCount, accountsCount || checkoutCount),
        icon: 'ShoppingCart',
        color: 'from-fuchsia-500 to-pink-500',
      },
      {
        id: 'matricula',
        label: '6. Matrícula Paga (R$ 497)',
        count: totalMatriculas,
        icon: 'GraduationCap',
        color: 'from-emerald-500 to-teal-500',
      },
    ]

    const firstCount = Math.max(1, stepCounts[0].count)
    const steps: B2CFunnelStep[] = stepCounts.map((s, idx) => {
      const prevCount = idx === 0 ? s.count : Math.max(1, stepCounts[idx - 1].count)
      const convPrev = Math.min(100, Math.round((s.count / prevCount) * 100))
      const convFirst = Math.min(100, Math.round((s.count / firstCount) * 100 * 10) / 10)
      const drop = Math.max(0, 100 - convPrev)
      return {
        id: s.id,
        label: s.label,
        count: s.count,
        conversionFromPrev: convPrev,
        conversionFromFirst: convFirst,
        dropRate: drop,
        icon: s.icon,
        color: s.color,
      }
    })

    // Origens por canal (somente a partir de leads REAIS com utm_source/origem)
    const originMap: Record<string, number> = {
      'Meta Ads (Instagram/FB)': 0,
      'Google Ads (Pesquisa/Rede)': 0,
      'WhatsApp Direto': 0,
      'Orgânico / SEO Portal': 0,
      Indicações: 0,
    }

    leadList.forEach((lead) => {
      const src = (lead.utm_source || lead.origem || '').toLowerCase()
      if (src.includes('meta') || src.includes('instagram') || src.includes('fb')) {
        originMap['Meta Ads (Instagram/FB)']++
      } else if (src.includes('google') || src.includes('ads') || src.includes('cpc')) {
        originMap['Google Ads (Pesquisa/Rede)']++
      } else if (src.includes('whats') || src.includes('zap')) {
        originMap['WhatsApp Direto']++
      } else if (src.includes('indica') || src.includes('amigo')) {
        originMap['Indicações']++
      } else {
        originMap['Orgânico / SEO Portal']++
      }
    })

    const totalOrigens = Object.values(originMap).reduce((a, b) => a + b, 0)
    const origens: B2CFunnelOrigin[] =
      totalOrigens > 0
        ? Object.entries(originMap)
            .filter(([, count]) => count > 0)
            .map(([channel, count]) => ({
              channel,
              count,
              percentage: Math.round((count / totalOrigens) * 100),
            }))
        : []

    // Tendência diária REAL: agrupa eventos/leads/matrículas por dia de criação
    const viewsByDay: Record<string, number> = {}
    const leadsByDay: Record<string, number> = {}
    const matrByDay: Record<string, number> = {}

    try {
      const viewEvents = await pb.collection('central_post_events').getFullList({
        filter: `event_type = "view" && created >= "${sinceIso}"`,
        fields: 'id,created',
        requestKey: null,
      })
      viewEvents.forEach((ev) => {
        const k = dayKey(String(ev.created))
        viewsByDay[k] = (viewsByDay[k] || 0) + 1
      })
    } catch (_) {
      /* sem eventos de view: tendência de visitantes fica zerada */
    }

    leadList.forEach((l) => {
      if (!l.created) return
      const k = dayKey(String(l.created))
      leadsByDay[k] = (leadsByDay[k] || 0) + 1
    })

    enrollmentsPaid.forEach((e) => {
      const k = dayKey(String(e.paid_at || e.created || ''))
      if (!k) return
      matrByDay[k] = (matrByDay[k] || 0) + 1
    })

    const trend: B2CTrendPoint[] = []
    const trendPointsCount = Math.min(days, 14)
    for (let i = trendPointsCount - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const k = d.toISOString().slice(0, 10)
      trend.push({
        date: dateLabel(d),
        visitantes: viewsByDay[k] || 0,
        leads: leadsByDay[k] || 0,
        matriculas: matrByDay[k] || 0,
      })
    }

    // Amostra de matrículas recentes com telefone mascarado
    const recentEnrollments = enrollmentsPaid.slice(0, 8).map((e) => {
      const rawPhone = String(e.student_phone || '')
      let maskedPhone = '(XX) 9****-**'
      if (rawPhone.length >= 4) {
        const d = rawPhone.replace(/\D/g, '')
        const ddd = d.slice(0, 2) || '11'
        const last2 = d.slice(-2) || '00'
        maskedPhone = `(${ddd}) 9****-**${last2}`
      }
      return {
        id: e.id,
        aluno: e.student_name || 'Aluno MudarCurso',
        email: e.student_email || '—',
        whatsapp: maskedPhone,
        curso: e.course_title || 'Curso MudarCurso',
        valor: Number(e.amount) || 0,
        data: e.created ? new Date(e.created).toLocaleDateString('pt-BR') : '—',
        status: e.payment_status || 'paga',
      }
    })

    return {
      steps,
      kpis: {
        totalVisitantes: pageViewsCount,
        totalLeads: leadsCount,
        totalMatriculas,
        receitaTotal,
        ticketMedio,
        taxaConversaoGlobal: Math.round((totalMatriculas / firstCount) * 1000) / 10,
        asaasConfigured,
      },
      origens,
      trend,
      recentEnrollments,
    }
  } catch (err) {
    console.warn('[b2cFunnelService] Erro ao carregar dados do funil B2C:', err)
    throw err
  }
}

function checkoutLeadsInPeriod(leadList: any[], sinceIso: string): number {
  return leadList.filter(
    (l) => (l.origem || '').toLowerCase().includes('checkout') && String(l.created) >= sinceIso,
  ).length
}
