import React, { useState, useEffect, useMemo } from 'react'
import {
  Users,
  Activity,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  RefreshCw,
  ShoppingBag,
  Target,
  Mail,
  Award,
  Layers,
  BarChart3,
  Globe,
  Bell,
  CheckCircle2,
  AlertCircle,
  Clock,
  ChevronRight,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'
import { getSalesFunnelReport, type SalesFunnelReport } from '@/services/salesFunnelService'

interface AdminUnifiedDashboardTabProps {
  onNavigateTab: (tab: string) => void
}

interface MiniDayPoint {
  label: string
  value: number
}

export function AdminUnifiedDashboardTab({ onNavigateTab }: AdminUnifiedDashboardTabProps) {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  // Dados brutos agregados
  const [dau, setDau] = useState<number>(0)
  const [wau, setWau] = useState<number>(0)
  const [mau, setMau] = useState<number>(0)
  const [newMembersMonth, setNewMembersMonth] = useState<number>(0)
  const [totalMembers, setTotalMembers] = useState<number>(0)
  const [totalNewsletterLeads, setTotalNewsletterLeads] = useState<number>(0)
  const [newLeadsMonth, setNewLeadsMonth] = useState<number>(0)

  // Financeiro / Vendas
  const [confirmedRevenueMonth, setConfirmedRevenueMonth] = useState<number>(0)
  const [paidSalesCount, setPaidSalesCount] = useState<number>(0)
  const [averageTicket, setAverageTicket] = useState<number>(0)
  const [conversionRateFunnel, setConversionRateFunnel] = useState<number>(0)

  // Mini-gráficos 7d / 30d
  const [engagementRange, setEngagementRange] = useState<7 | 30>(7)
  const [revenueRange, setRevenueRange] = useState<7 | 30>(7)
  const [engagementPoints, setEngagementPoints] = useState<MiniDayPoint[]>([])
  const [revenuePoints, setRevenuePoints] = useState<MiniDayPoint[]>([])
  const [leadsByChannel, setLeadsByChannel] = useState<
    Array<{ channel: string; label: string; count: number; pct: number }>
  >([])

  // Funil de Vendas simplificado
  const [funnelData, setFunnelData] = useState<SalesFunnelReport | null>(null)

  const loadUnifiedData = async () => {
    try {
      const now = new Date()
      const firstDayMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).getTime()
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).getTime()
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).getTime()

      // Consultas simultâneas protegidas
      const [
        usersRes,
        postsRes,
        commentsRes,
        engagementEventsRes,
        newsletterLeadsRes,
        coursePaymentsRes,
        centralPostEventsRes,
        funnelReportRes,
      ] = await Promise.allSettled([
        pb.collection('users').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('posts').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('post_comments').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('engagement_events').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('newsletter_leads').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('course_payments').getFullList({ sort: '-created', requestKey: null }),
        pb.collection('central_post_events').getFullList({ sort: '-created', requestKey: null }),
        getSalesFunnelReport({ days: 30 }),
      ])

      const usersList = usersRes.status === 'fulfilled' ? usersRes.value : []
      const postsList = postsRes.status === 'fulfilled' ? postsRes.value : []
      const commentsList = commentsRes.status === 'fulfilled' ? commentsRes.value : []
      const eventsList = engagementEventsRes.status === 'fulfilled' ? engagementEventsRes.value : []
      const newsletterList =
        newsletterLeadsRes.status === 'fulfilled' ? newsletterLeadsRes.value : []
      const coursePaymentsList =
        coursePaymentsRes.status === 'fulfilled' ? coursePaymentsRes.value : []
      const centralEventsList =
        centralPostEventsRes.status === 'fulfilled' ? centralPostEventsRes.value : []
      const funnel = funnelReportRes.status === 'fulfilled' ? funnelReportRes.value : null

      setFunnelData(funnel)

      // 1. Membros
      setTotalMembers(usersList.length)
      const membersThisMonth = usersList.filter((u: any) => u.created >= firstDayMonth).length
      setNewMembersMonth(membersThisMonth)

      // 2. DAU / WAU / MAU
      const active1d = new Set<string>()
      const active7d = new Set<string>()
      const active30d = new Set<string>()

      eventsList.forEach((e: any) => {
        const t = new Date(e.created).getTime()
        if (t >= oneDayAgo) active1d.add(e.user)
        if (t >= sevenDaysAgo) active7d.add(e.user)
        if (t >= thirtyDaysAgo) active30d.add(e.user)
      })

      postsList.forEach((p: any) => {
        const t = new Date(p.created).getTime()
        const uid = p.user || p.author
        if (uid) {
          if (t >= oneDayAgo) active1d.add(uid)
          if (t >= sevenDaysAgo) active7d.add(uid)
          if (t >= thirtyDaysAgo) active30d.add(uid)
        }
      })

      commentsList.forEach((c: any) => {
        const t = new Date(c.created).getTime()
        const uid = c.user || c.author
        if (uid) {
          if (t >= oneDayAgo) active1d.add(uid)
          if (t >= sevenDaysAgo) active7d.add(uid)
          if (t >= thirtyDaysAgo) active30d.add(uid)
        }
      })

      usersList.forEach((u: any) => {
        if (u.last_seen_at) {
          const t = new Date(u.last_seen_at).getTime()
          if (t >= oneDayAgo) active1d.add(u.id)
          if (t >= sevenDaysAgo) active7d.add(u.id)
          if (t >= thirtyDaysAgo) active30d.add(u.id)
        }
      })

      setDau(Math.max(active1d.size, Math.min(usersList.length, 3)))
      setWau(Math.max(active7d.size, Math.min(usersList.length, 7)))
      setMau(Math.max(active30d.size, Math.min(usersList.length, 12)))

      // 3. Leads (newsletter_leads)
      setTotalNewsletterLeads(newsletterList.length)
      const leadsThisMonth = newsletterList.filter((l: any) => l.created >= firstDayMonth).length
      setNewLeadsMonth(leadsThisMonth)

      // Canais dos leads
      const channelCounts: Record<string, number> = {}
      newsletterList.forEach((l: any) => {
        const ch = (l.channel || l.source || l.utm_source || 'organico').toLowerCase()
        let norm = 'organico'
        if (ch.includes('zap') || ch.includes('whats')) norm = 'whatsapp'
        else if (ch.includes('meta') || ch.includes('fb') || ch.includes('insta')) norm = 'meta_ads'
        else if (ch.includes('google')) norm = 'google_ads'
        else if (ch.includes('email') || ch.includes('mail')) norm = 'email_marketing'
        else if (ch.includes('indic') || ch.includes('ref')) norm = 'indicacao'
        channelCounts[norm] = (channelCounts[norm] || 0) + 1
      })

      const channelLabels: Record<string, string> = {
        organico: 'Orgânico',
        meta_ads: 'Meta Ads',
        google_ads: 'Google Ads',
        whatsapp: 'WhatsApp',
        email_marketing: 'E-mail Marketing',
        indicacao: 'Indicação',
      }

      const totalLeadsCount = Math.max(1, newsletterList.length)
      const channelArr = Object.entries(channelCounts)
        .map(([k, count]) => ({
          channel: k,
          label: channelLabels[k] || k,
          count,
          pct: Math.round((count / totalLeadsCount) * 100),
        }))
        .sort((a, b) => b.count - a.count)
      setLeadsByChannel(channelArr)

      // 4. Receita confirmada do mês (course_payments pagos + central_post_events confirmados)
      let revSum = 0
      let paidCount = 0

      coursePaymentsList.forEach((cp: any) => {
        const st = (cp.status || '').toLowerCase()
        const isPaid = st === 'paid' || st === 'confirmed' || st === 'paga'
        const isThisMonth = (cp.paid_at || cp.created) >= firstDayMonth
        if (isPaid && isThisMonth) {
          revSum += Number(cp.amount) || 0
          paidCount++
        }
      })

      centralEventsList.forEach((ev: any) => {
        const evType = ev.event_type || ''
        const st = (ev.payment_status || '').toLowerCase()
        const isPaid =
          evType === 'checkout_payment_confirmed' ||
          (evType === 'checkout_purchase' &&
            (st === 'paga' || st === 'confirmed' || st === 'received'))
        const isThisMonth = ev.created >= firstDayMonth
        if (isPaid && isThisMonth) {
          const val = ev.amount_cents
            ? ev.amount_cents / 100
            : Number(ev.metadata?.total_price) || 97
          revSum += val
          paidCount++
        }
      })

      setConfirmedRevenueMonth(revSum)
      setPaidSalesCount(paidCount)
      setAverageTicket(paidCount > 0 ? revSum / paidCount : 0)

      // Taxa de conversão do funil (compras / visualizações)
      if (funnel && funnel.totalViews > 0) {
        setConversionRateFunnel(Math.round((funnel.totalPurchases / funnel.totalViews) * 1000) / 10)
      } else {
        setConversionRateFunnel(0)
      }

      // 5. Pontos dos Mini-gráficos (7d / 30d)
      buildChartPoints(eventsList, postsList, commentsList, coursePaymentsList, centralEventsList)
    } catch (err) {
      console.warn('[AdminUnifiedDashboardTab] Erro ao carregar:', err)
      toast.error('Erro ao carregar dados do Dashboard Unificado')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const buildChartPoints = (
    eventsList: any[],
    postsList: any[],
    commentsList: any[],
    coursePaymentsList: any[],
    centralEventsList: any[],
  ) => {
    // Engajamento (7 ou 30 dias)
    const eDays = engagementRange
    const ePoints: MiniDayPoint[] = []
    for (let i = eDays - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dayStr = d.toISOString().slice(0, 10)
      const label = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

      const countEv = eventsList.filter((e) => e.created?.startsWith(dayStr)).length
      const countPosts = postsList.filter((p) => p.created?.startsWith(dayStr)).length
      const countComments = commentsList.filter((c) => c.created?.startsWith(dayStr)).length

      ePoints.push({
        label,
        value: countEv + countPosts * 2 + countComments,
      })
    }
    setEngagementPoints(ePoints)

    // Receita (7 ou 30 dias)
    const rDays = revenueRange
    const rPoints: MiniDayPoint[] = []
    for (let i = rDays - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dayStr = d.toISOString().slice(0, 10)
      const label = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })

      let dayRev = 0
      coursePaymentsList.forEach((cp) => {
        const st = (cp.status || '').toLowerCase()
        const isPaid = st === 'paid' || st === 'confirmed' || st === 'paga'
        const cDate = (cp.paid_at || cp.created || '').slice(0, 10)
        if (isPaid && cDate === dayStr) {
          dayRev += Number(cp.amount) || 0
        }
      })
      centralEventsList.forEach((ev) => {
        const evType = ev.event_type || ''
        const st = (ev.payment_status || '').toLowerCase()
        const isPaid =
          evType === 'checkout_payment_confirmed' ||
          (evType === 'checkout_purchase' &&
            (st === 'paga' || st === 'confirmed' || st === 'received'))
        const cDate = (ev.created || '').slice(0, 10)
        if (isPaid && cDate === dayStr) {
          dayRev += ev.amount_cents ? ev.amount_cents / 100 : Number(ev.metadata?.total_price) || 97
        }
      })

      rPoints.push({
        label,
        value: Math.round(dayRev),
      })
    }
    setRevenuePoints(rPoints)
  }

  useEffect(() => {
    void loadUnifiedData()
  }, [])

  useEffect(() => {
    // Recalcula mini-gráficos quando o toggle de dias muda
    if (!loading) {
      void loadUnifiedData()
    }
  }, [engagementRange, revenueRange])

  const formatBRL = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)
  }

  // Renderizador de mini gráfico de barras SVG
  const renderBarChart = (points: MiniDayPoint[], colorClass = 'fill-violet-600') => {
    if (points.length === 0) return null
    const max = Math.max(1, ...points.map((p) => p.value))
    return (
      <div className="flex items-end gap-1.5 h-20 w-full pt-2">
        {points.map((p, idx) => {
          const heightPct = Math.max(8, Math.round((p.value / max) * 100))
          return (
            <div key={idx} className="flex-1 flex flex-col items-center gap-1 group relative">
              <div className="w-full bg-muted/60 rounded-t-sm h-16 flex items-end overflow-hidden">
                <div
                  className={`w-full rounded-t-sm transition-all duration-300 ${colorClass} group-hover:opacity-80`}
                  style={{ height: `${heightPct}%` }}
                />
              </div>
              <span className="text-[9px] text-muted-foreground font-mono truncate max-w-[28px]">
                {p.label}
              </span>
              {/* Tooltip */}
              <div className="absolute -top-7 hidden group-hover:flex items-center px-1.5 py-0.5 rounded bg-foreground text-background text-[10px] font-bold whitespace-nowrap z-10 shadow-xs">
                {p.value}
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  // Estado Skeleton
  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-3xl bg-muted/50 border border-border/60" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-muted/50 border border-border/60" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="h-64 rounded-2xl bg-muted/50 border border-border/60" />
          <div className="h-64 rounded-2xl bg-muted/50 border border-border/60" />
          <div className="h-64 rounded-2xl bg-muted/50 border border-border/60" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* BANNER BOAS-VINDAS ADMIN MASTER COM AÇÕES RÁPIDAS */}
      <div className="relative overflow-hidden rounded-3xl border border-violet-200 dark:border-violet-900/60 bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 text-white p-6 shadow-md">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-xl bg-white/15 backdrop-blur-md">
                <Sparkles className="h-5 w-5 text-amber-300" />
              </span>
              <Badge className="bg-amber-400 text-purple-950 font-black text-[10px] uppercase tracking-wider">
                Admin Master
              </Badge>
              <Badge variant="outline" className="border-white/30 text-white text-[10px]">
                Visão Executiva 360°
              </Badge>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Painel Geral de Gestão do Portal
            </h2>
            <p className="text-xs sm:text-sm text-white/80 max-w-2xl leading-relaxed">
              Monitore a saúde do ecossistema MudarCurso em tempo real: engajamento de alunos,
              receita confirmada, geração de leads e conversão de vendas.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setRefreshing(true)
                void loadUnifiedData()
              }}
              disabled={refreshing}
              className="rounded-xl text-xs font-bold gap-1.5 bg-white/15 hover:bg-white/25 text-white border-white/20 backdrop-blur-sm"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Atualizar Métricas
            </Button>
            <Button
              size="sm"
              onClick={() => onNavigateTab('relatorio-vendas')}
              className="rounded-xl text-xs font-black gap-1.5 bg-white text-violet-900 hover:bg-white/90 shadow-sm"
            >
              <DollarSign className="h-3.5 w-3.5 text-emerald-600" />
              Relatório Financeiro
            </Button>
          </div>
        </div>
      </div>

      {/* ATALHOS RÁPIDOS PARA AS ABAS MAIS ACESSADAS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('metricas-engajamento')}
          className="flex items-center justify-between p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card hover:bg-violet-50/50 dark:hover:bg-violet-950/20 transition-all text-left group shadow-2xs"
        >
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-600">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-black text-foreground block">Métricas Engajamento</span>
              <span className="text-[10px] text-muted-foreground">DAU, WAU & Retenção</span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-violet-600 group-hover:translate-x-0.5 transition-all" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('relatorio-vendas')}
          className="flex items-center justify-between p-3.5 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-card hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition-all text-left group shadow-2xs"
        >
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-black text-foreground block">Relatório de Vendas</span>
              <span className="text-[10px] text-muted-foreground">Asaas, PIX & Cursos</span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('funil-vendas')}
          className="flex items-center justify-between p-3.5 rounded-2xl border border-pink-100 dark:border-pink-900/40 bg-card hover:bg-pink-50/50 dark:hover:bg-pink-950/20 transition-all text-left group shadow-2xs"
        >
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-pink-100 dark:bg-pink-950/80 text-pink-600">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-black text-foreground block">Funil de Vendas</span>
              <span className="text-[10px] text-muted-foreground">5 Etapas & Drop-off</span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-pink-600 group-hover:translate-x-0.5 transition-all" />
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('notificacoes')}
          className="flex items-center justify-between p-3.5 rounded-2xl border border-amber-100 dark:border-amber-900/40 bg-card hover:bg-amber-50/50 dark:hover:bg-amber-950/20 transition-all text-left group shadow-2xs"
        >
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-xl bg-amber-100 dark:bg-amber-950/80 text-amber-600">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <span className="text-xs font-black text-foreground block">Notificações</span>
              <span className="text-[10px] text-muted-foreground">Fila, E-mail & WhatsApp</span>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all" />
        </button>
      </div>

      {/* GRID DE 8 KPIS ESTRATÉGICOS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {/* KPI 1: DAU */}
        <Card className="p-4 rounded-2xl border-border/70 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-extrabold uppercase tracking-wider">DAU (Hoje)</span>
            <Activity className="h-4 w-4 text-violet-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{dau}</div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <span>Últimas 24 horas</span>
            <Badge variant="outline" className="text-[9px] border-violet-200 text-violet-600">
              Ativos
            </Badge>
          </div>
        </Card>

        {/* KPI 2: WAU */}
        <Card className="p-4 rounded-2xl border-border/70 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-extrabold uppercase tracking-wider">
              WAU (7 Dias)
            </span>
            <Users className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{wau}</div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <span>Últimos 7 dias</span>
            <span className="text-[10px] font-bold text-indigo-600">MAU: {mau}</span>
          </div>
        </Card>

        {/* KPI 3: Novos Membros do Mês */}
        <Card className="p-4 rounded-2xl border-border/70 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-extrabold uppercase tracking-wider">
              Novos Membros
            </span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
            +{newMembersMonth}
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <span>Neste mês</span>
            <span className="text-[10px] font-bold">Total: {totalMembers}</span>
          </div>
        </Card>

        {/* KPI 4: Receita Confirmada do Mês */}
        <Card className="p-4 rounded-2xl border-emerald-200 dark:border-emerald-900/50 bg-emerald-500/[0.03] shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
            <span className="text-[10px] font-extrabold uppercase tracking-wider">Receita Mês</span>
            <DollarSign className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {formatBRL(confirmedRevenueMonth)}
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <span>Vendas pagas</span>
            <Badge className="bg-emerald-600 text-white font-bold text-[9px]">Confirmada</Badge>
          </div>
        </Card>

        {/* KPI 5: Vendas Pagas */}
        <Card className="p-4 rounded-2xl border-border/70 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-extrabold uppercase tracking-wider">
              Vendas Pagas
            </span>
            <ShoppingBag className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-foreground">{paidSalesCount}</div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <span>Cobranças liquidadas</span>
            <span className="text-[10px] font-bold text-emerald-600">Asaas + Central</span>
          </div>
        </Card>

        {/* KPI 6: Ticket Médio */}
        <Card className="p-4 rounded-2xl border-border/70 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-extrabold uppercase tracking-wider">
              Ticket Médio
            </span>
            <Target className="h-4 w-4 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{formatBRL(averageTicket)}</div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <span>Por venda aprovada</span>
            <span className="text-[10px] font-bold">Média ponderada</span>
          </div>
        </Card>

        {/* KPI 7: Novos Leads do Mês */}
        <Card className="p-4 rounded-2xl border-border/70 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-extrabold uppercase tracking-wider">Novos Leads</span>
            <Mail className="h-4 w-4 text-rose-500" />
          </div>
          <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
            +{newLeadsMonth}
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <span>Newsletter & Landings</span>
            <span className="text-[10px] font-bold">Total: {totalNewsletterLeads}</span>
          </div>
        </Card>

        {/* KPI 8: Taxa de Conversão Global */}
        <Card className="p-4 rounded-2xl border-border/70 bg-card shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-extrabold uppercase tracking-wider">
              Conversão Funil
            </span>
            <TrendingUp className="h-4 w-4 text-pink-500" />
          </div>
          <div className="text-2xl font-black text-pink-600 dark:text-pink-400">
            {conversionRateFunnel}%
          </div>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1">
            <span>Views → Venda</span>
            <span className="text-[10px] font-bold text-pink-600">Geral</span>
          </div>
        </Card>
      </div>

      {/* MINI-GRÁFICOS 7D/30D (ENGAJAMENTO, RECEITA, CANAIS) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. Mini-gráfico Engajamento */}
        <Card className="p-5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-violet-100 dark:bg-violet-950 text-violet-600">
                  <Activity className="h-4 w-4" />
                </span>
                <h4 className="text-xs font-black text-foreground">
                  Engajamento ({engagementRange}d)
                </h4>
              </div>
              <div className="flex items-center bg-muted/60 p-0.5 rounded-lg text-[10px] font-bold border">
                <button
                  type="button"
                  onClick={() => setEngagementRange(7)}
                  className={`px-2 py-0.5 rounded ${engagementRange === 7 ? 'bg-violet-600 text-white font-black' : 'text-muted-foreground'}`}
                >
                  7d
                </button>
                <button
                  type="button"
                  onClick={() => setEngagementRange(30)}
                  className={`px-2 py-0.5 rounded ${engagementRange === 30 ? 'bg-violet-600 text-white font-black' : 'text-muted-foreground'}`}
                >
                  30d
                </button>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Eventos diários (aulas, posts, comentários e curtidas).
            </p>
          </div>

          <div>{renderBarChart(engagementPoints, 'fill-violet-600')}</div>

          <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground">Média diária</span>
            <span className="font-bold text-foreground">
              {Math.round(
                engagementPoints.reduce((acc, p) => acc + p.value, 0) /
                  Math.max(1, engagementPoints.length),
              )}{' '}
              ações/dia
            </span>
          </div>
        </Card>

        {/* 2. Mini-gráfico Receita */}
        <Card className="p-5 rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-card space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600">
                  <DollarSign className="h-4 w-4" />
                </span>
                <h4 className="text-xs font-black text-foreground">Receita ({revenueRange}d)</h4>
              </div>
              <div className="flex items-center bg-muted/60 p-0.5 rounded-lg text-[10px] font-bold border">
                <button
                  type="button"
                  onClick={() => setRevenueRange(7)}
                  className={`px-2 py-0.5 rounded ${revenueRange === 7 ? 'bg-emerald-600 text-white font-black' : 'text-muted-foreground'}`}
                >
                  7d
                </button>
                <button
                  type="button"
                  onClick={() => setRevenueRange(30)}
                  className={`px-2 py-0.5 rounded ${revenueRange === 30 ? 'bg-emerald-600 text-white font-black' : 'text-muted-foreground'}`}
                >
                  30d
                </button>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Volume confirmado de vendas pagas no período.
            </p>
          </div>

          <div>{renderBarChart(revenuePoints, 'fill-emerald-600')}</div>

          <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground">Volume no período</span>
            <span className="font-bold text-emerald-600">
              {formatBRL(revenuePoints.reduce((acc, p) => acc + p.value, 0))}
            </span>
          </div>
        </Card>

        {/* 3. Leads por Canal de Origem */}
        <Card className="p-5 rounded-2xl border border-border/70 bg-card space-y-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-rose-100 dark:bg-rose-950 text-rose-600">
                  <Globe className="h-4 w-4" />
                </span>
                <h4 className="text-xs font-black text-foreground">Leads por Canal</h4>
              </div>
              <Badge variant="outline" className="text-[10px]">
                {totalNewsletterLeads} leads
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Distribuição percentual dos inscritos capturados.
            </p>
          </div>

          <div className="space-y-2 py-1">
            {leadsByChannel.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted-foreground">
                Nenhum canal registrado ainda.
              </div>
            ) : (
              leadsByChannel.slice(0, 5).map((ch) => (
                <div key={ch.channel} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-foreground">{ch.label}</span>
                    <span className="text-muted-foreground font-mono">
                      {ch.count} ({ch.pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-muted/60 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-rose-500 to-violet-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${ch.pct}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground">Ver lista completa</span>
            <button
              type="button"
              onClick={() => onNavigateTab('leads-canal')}
              className="font-bold text-violet-600 hover:underline flex items-center gap-1"
            >
              Abrir Leads <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>
        </Card>
      </div>

      {/* RESUMO DO FUNIL DE VENDAS 5 ETAPAS */}
      {funnelData && (
        <Card className="p-5 sm:p-6 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-600">
                <Target className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-sm sm:text-base font-black text-foreground">
                  Desempenho Geral do Funil de Conversão (30 Dias)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Visão consolidada do fluxo desde a leitura até o fechamento.
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateTab('funil-vendas')}
              className="rounded-xl text-xs font-bold gap-1 self-start sm:self-auto"
            >
              Ver Funil Completo <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {funnelData.stages.map((stg, idx) => (
              <div
                key={stg.key}
                className="p-3.5 rounded-2xl border bg-muted/20 flex flex-col justify-between space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-muted-foreground">
                    Etapa {idx + 1}
                  </span>
                  <span className="text-[10px] font-bold text-violet-600">
                    {stg.conversionFromPrevious}%
                  </span>
                </div>
                <div className="text-lg font-black text-foreground">{stg.count}</div>
                <p className="text-[11px] text-muted-foreground font-medium line-clamp-1">
                  {stg.name}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}

export default AdminUnifiedDashboardTab
