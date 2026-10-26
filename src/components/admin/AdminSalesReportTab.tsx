import React, { useState, useEffect, useMemo } from 'react'
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  CreditCard,
  QrCode,
  FileText,
  Download,
  Printer,
  Search,
  Calendar,
  Users,
  Package,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  RefreshCw,
  KeyRound,
  ShieldCheck,
  Award,
  ChevronDown,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import {
  asaasIntegrationService,
  type AsaasIntegrationStatus,
} from '@/services/asaasIntegrationService'

interface SaleTransaction {
  id: string
  source: 'central_post' | 'course_payment' | 'crm_sale'
  sourceLabel: string
  title: string
  authorName: string
  customerName: string
  customerEmail: string
  amount: number
  authorCommission: number
  paymentMethod: 'PIX' | 'CARTAO' | 'BOLETO' | 'OUTRO'
  status: 'paga' | 'pendente' | 'vencida' | 'reembolsada' | 'cancelada'
  paymentId: string
  date: string
  isTest?: boolean
}

export function AdminSalesReportTab() {
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<7 | 14 | 30>(30)
  const [statusFilter, setStatusFilter] = useState<
    'todos' | 'paga' | 'pendente' | 'vencida' | 'reembolsada'
  >('todos')
  const [methodFilter, setMethodFilter] = useState<'todos' | 'PIX' | 'CARTAO' | 'BOLETO'>('todos')
  const [search, setSearch] = useState('')
  const [asaasStatus, setAsaasStatus] = useState<AsaasIntegrationStatus | null>(null)
  const [transactions, setTransactions] = useState<SaleTransaction[]>([])
  const [commissionRate, setCommissionRate] = useState<number>(10)

  // Carregar dados
  const loadData = async () => {
    setLoading(true)
    try {
      // 1. Verificar Asaas e comissão
      const statusData = await asaasIntegrationService.getStatus().catch(() => null)
      if (statusData) {
        setAsaasStatus(statusData)
        if (statusData.settings?.authorCommissionPercent !== undefined) {
          setCommissionRate(statusData.settings.authorCommissionPercent)
        }
      }

      // 2. Posts da central para títulos e autores
      let postsMap = new Map<string, { title: string; authorId: string; authorName: string }>()
      try {
        const postsRes = await pb.collection('central_posts').getList(1, 200, {
          expand: 'author',
          requestKey: null,
        })
        postsRes.items.forEach((p: any) => {
          const authorObj = p.expand?.author
          const authorName =
            authorObj?.name || authorObj?.email?.split('@')[0] || 'Autor Desconhecido'
          postsMap.set(p.id, {
            title: p.title || 'Publicação sem título',
            authorId: p.author || '',
            authorName,
          })
        })
      } catch (err) {
        console.warn('[AdminSalesReportTab] Aviso ao carregar central_posts:', err)
      }

      const allTx: SaleTransaction[] = []

      // 3. Carregar central_post_events
      try {
        const eventsRes = await pb.collection('central_post_events').getList(1, 1000, {
          sort: '-created',
          requestKey: null,
        })

        eventsRes.items.forEach((ev: any) => {
          const evType = ev.event_type || ''
          const meta = ev.metadata || {}
          // Ignorar eventos explicitamente marcados como teste
          if (meta.is_test === true || ev.is_test === true || meta.test_simulation === true) {
            return
          }

          // Apenas eventos de checkout com intenção ou compra
          if (
            evType === 'checkout_purchase' ||
            evType === 'checkout_payment_confirmed' ||
            (evType === 'checkout_open' && ev.payment_id)
          ) {
            const rawStatus = (ev.payment_status || 'pendente').toLowerCase()
            let normalizedStatus: 'paga' | 'pendente' | 'vencida' | 'reembolsada' | 'cancelada' =
              'pendente'
            if (rawStatus === 'paga' || rawStatus === 'confirmed' || rawStatus === 'received') {
              normalizedStatus = 'paga'
            } else if (rawStatus === 'vencida' || rawStatus === 'overdue') {
              normalizedStatus = 'vencida'
            } else if (rawStatus === 'reembolsada' || rawStatus === 'refunded') {
              normalizedStatus = 'reembolsada'
            } else if (rawStatus === 'cancelada' || rawStatus === 'cancelled') {
              normalizedStatus = 'cancelada'
            } else {
              normalizedStatus = 'pendente'
            }

            const rawMethod = (ev.payment_method || meta.payment_method || 'PIX').toUpperCase()
            let method: 'PIX' | 'CARTAO' | 'BOLETO' | 'OUTRO' = 'PIX'
            if (rawMethod.includes('PIX')) method = 'PIX'
            else if (rawMethod.includes('CART') || rawMethod.includes('CREDIT')) method = 'CARTAO'
            else if (rawMethod.includes('BOL')) method = 'BOLETO'
            else method = 'OUTRO'

            const amountBrl =
              typeof ev.amount_cents === 'number' && ev.amount_cents > 0
                ? ev.amount_cents / 100
                : typeof meta.total_price === 'number'
                  ? meta.total_price
                  : 97

            const postInfo = postsMap.get(ev.post)
            const authorCommissionBrl = Math.round(amountBrl * (commissionRate / 100) * 100) / 100

            allTx.push({
              id: ev.id,
              source: 'central_post',
              sourceLabel: 'Central de Posts',
              title: postInfo?.title || meta.product_name || 'Produto da Central',
              authorName: postInfo?.authorName || 'Autor MudarCurso',
              customerName: ev.customer_name || meta.customer_name || 'Cliente Direto',
              customerEmail: ev.customer_email || meta.customer_email || 'cliente@portal.com.br',
              amount: amountBrl,
              authorCommission: authorCommissionBrl,
              paymentMethod: method,
              status: normalizedStatus,
              paymentId: ev.payment_id || ev.id,
              date: ev.created || new Date().toISOString(),
            })
          }
        })
      } catch (err) {
        console.warn('[AdminSalesReportTab] Aviso ao carregar central_post_events:', err)
      }

      // 4. Carregar pagamentos de cursos (course_payments)
      try {
        const cpRes = await pb.collection('course_payments').getList(1, 200, {
          sort: '-created',
          expand: 'course,student',
          requestKey: null,
        })

        cpRes.items.forEach((cp: any) => {
          const rawStatus = (cp.status || 'pending').toLowerCase()
          let normStatus: 'paga' | 'pendente' | 'vencida' | 'reembolsada' | 'cancelada' = 'pendente'
          if (rawStatus === 'paid' || rawStatus === 'confirmed' || rawStatus === 'paga') {
            normStatus = 'paga'
          } else if (rawStatus === 'overdue' || rawStatus === 'vencida') {
            normStatus = 'vencida'
          } else if (rawStatus === 'refunded' || rawStatus === 'reembolsada') {
            normStatus = 'reembolsada'
          } else {
            normStatus = 'pendente'
          }

          const rawMethod = (cp.method || cp.payment_method || 'PIX').toUpperCase()
          let method: 'PIX' | 'CARTAO' | 'BOLETO' | 'OUTRO' = 'PIX'
          if (rawMethod.includes('PIX')) method = 'PIX'
          else if (rawMethod.includes('CARD') || rawMethod.includes('CART')) method = 'CARTAO'
          else if (rawMethod.includes('BOL')) method = 'BOLETO'
          else method = 'OUTRO'

          const amountBrl = Number(cp.amount) || 497
          const courseTitle = cp.expand?.course?.title || cp.course_name || 'Curso MudarCurso'
          const studentName = cp.expand?.student?.name || cp.student_name || 'Aluno Matriculado'
          const studentEmail =
            cp.expand?.student?.email || cp.student_email || 'aluno@portal.com.br'

          allTx.push({
            id: cp.id,
            source: 'course_payment',
            sourceLabel: 'Cursos & Matrículas',
            title: courseTitle,
            authorName: 'Equipe Pedagógica',
            customerName: studentName,
            customerEmail: studentEmail,
            amount: amountBrl,
            authorCommission: Math.round(amountBrl * (commissionRate / 100) * 100) / 100,
            paymentMethod: method,
            status: normStatus,
            paymentId: cp.asaas_payment_id || cp.id,
            date: cp.created || new Date().toISOString(),
          })
        })
      } catch (err) {
        console.warn('[AdminSalesReportTab] Aviso ao carregar course_payments:', err)
      }

      // Ordenar por data decrescente
      allTx.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      setTransactions(allTx)
    } catch (err) {
      console.error('[AdminSalesReportTab] Erro ao carregar relatório de vendas:', err)
      toast({
        title: 'Erro ao carregar vendas',
        description: 'Não foi possível carregar os dados de vendas da plataforma.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Filtragem por período (dias)
  const now = Date.now()
  const periodMs = period * 24 * 60 * 60 * 1000
  const previousPeriodMs = periodMs * 2

  const transactionsInPeriod = useMemo(() => {
    return transactions.filter((t) => {
      const tTime = new Date(t.date).getTime()
      return now - tTime <= periodMs
    })
  }, [transactions, periodMs, now])

  const transactionsPreviousPeriod = useMemo(() => {
    return transactions.filter((t) => {
      const tTime = new Date(t.date).getTime()
      const diff = now - tTime
      return diff > periodMs && diff <= previousPeriodMs
    })
  }, [transactions, periodMs, previousPeriodMs, now])

  // Transações filtradas por UI (busca e status)
  const filteredTransactions = useMemo(() => {
    return transactionsInPeriod.filter((t) => {
      if (statusFilter !== 'todos' && t.status !== statusFilter) return false
      if (methodFilter !== 'todos' && t.paymentMethod !== methodFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const matchTitle = t.title.toLowerCase().includes(q)
        const matchCustomer = t.customerName.toLowerCase().includes(q)
        const matchEmail = t.customerEmail.toLowerCase().includes(q)
        const matchAuthor = t.authorName.toLowerCase().includes(q)
        const matchId = t.paymentId.toLowerCase().includes(q)
        if (!matchTitle && !matchCustomer && !matchEmail && !matchAuthor && !matchId) {
          return false
        }
      }
      return true
    })
  }, [transactionsInPeriod, statusFilter, methodFilter, search])

  // KPIs
  const paidTx = useMemo(
    () => transactionsInPeriod.filter((t) => t.status === 'paga'),
    [transactionsInPeriod],
  )
  const prevPaidTx = useMemo(
    () => transactionsPreviousPeriod.filter((t) => t.status === 'paga'),
    [transactionsPreviousPeriod],
  )

  const confirmedRevenue = useMemo(() => paidTx.reduce((acc, t) => acc + t.amount, 0), [paidTx])
  const prevConfirmedRevenue = useMemo(
    () => prevPaidTx.reduce((acc, t) => acc + t.amount, 0),
    [prevPaidTx],
  )

  const potentialRevenue = useMemo(
    () => transactionsInPeriod.reduce((acc, t) => acc + t.amount, 0),
    [transactionsInPeriod],
  )

  const salesCount = paidTx.length
  const prevSalesCount = prevPaidTx.length

  const averageTicket = salesCount > 0 ? confirmedRevenue / salesCount : 0
  const prevAverageTicket = prevSalesCount > 0 ? prevConfirmedRevenue / prevSalesCount : 0

  const totalCommissions = useMemo(
    () => paidTx.reduce((acc, t) => acc + t.authorCommission, 0),
    [paidTx],
  )

  // Distribuição por método
  const methodStats = useMemo(() => {
    let pixCount = 0
    let pixVal = 0
    let cardCount = 0
    let cardVal = 0
    let boletoCount = 0
    let boletoVal = 0

    paidTx.forEach((t) => {
      if (t.paymentMethod === 'PIX') {
        pixCount++
        pixVal += t.amount
      } else if (t.paymentMethod === 'CARTAO') {
        cardCount++
        cardVal += t.amount
      } else if (t.paymentMethod === 'BOLETO') {
        boletoCount++
        boletoVal += t.amount
      }
    })

    const totalVal = confirmedRevenue || 1
    return {
      pix: { count: pixCount, val: pixVal, pct: Math.round((pixVal / totalVal) * 100) },
      card: { count: cardCount, val: cardVal, pct: Math.round((cardVal / totalVal) * 100) },
      boleto: { count: boletoCount, val: boletoVal, pct: Math.round((boletoVal / totalVal) * 100) },
    }
  }, [paidTx, confirmedRevenue])

  // Ranking de Produtos / Posts por receita
  const productRanking = useMemo(() => {
    const map = new Map<
      string,
      { title: string; sourceLabel: string; sales: number; revenue: number }
    >()
    paidTx.forEach((t) => {
      const key = `${t.sourceLabel}:${t.title}`
      const cur = map.get(key) || {
        title: t.title,
        sourceLabel: t.sourceLabel,
        sales: 0,
        revenue: 0,
      }
      cur.sales++
      cur.revenue += t.amount
      map.set(key, cur)
    })
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
  }, [paidTx])

  // Ranking de Autores por comissão e vendas
  const authorRanking = useMemo(() => {
    const map = new Map<
      string,
      { authorName: string; sales: number; revenue: number; commission: number }
    >()
    paidTx.forEach((t) => {
      const key = t.authorName
      const cur = map.get(key) || { authorName: key, sales: 0, revenue: 0, commission: 0 }
      cur.sales++
      cur.revenue += t.amount
      cur.commission += t.authorCommission
      map.set(key, cur)
    })
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5)
  }, [paidTx])

  // Dados diários do gráfico
  const dailyChart = useMemo(() => {
    const daysArr: Array<{ dateStr: string; displayDate: string; revenue: number; sales: number }> =
      []
    const dayMap = new Map<string, { revenue: number; sales: number }>()

    for (let i = period - 1; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateKey = d.toISOString().slice(0, 10)
      const dd = String(d.getDate()).padStart(2, '0')
      const mm = String(d.getMonth() + 1).padStart(2, '0')
      dayMap.set(dateKey, { revenue: 0, sales: 0 })
      daysArr.push({
        dateStr: dateKey,
        displayDate: `${dd}/${mm}`,
        revenue: 0,
        sales: 0,
      })
    }

    paidTx.forEach((t) => {
      const key = t.date.slice(0, 10)
      const existing = dayMap.get(key)
      if (existing) {
        existing.revenue += t.amount
        existing.sales++
      }
    })

    return daysArr.map((d) => ({
      ...d,
      revenue: dayMap.get(d.dateStr)?.revenue || 0,
      sales: dayMap.get(d.dateStr)?.sales || 0,
    }))
  }, [paidTx, period])

  const maxDailyRevenue = Math.max(...dailyChart.map((d) => d.revenue), 100)

  // Formatação BRL
  const formatBRL = (val: number) => {
    return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  }

  // Variação percentual
  const calcGrowth = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? 100 : 0
    return Math.round(((current - previous) / previous) * 100)
  }

  const revenueGrowth = calcGrowth(confirmedRevenue, prevConfirmedRevenue)
  const salesGrowth = calcGrowth(salesCount, prevSalesCount)
  const ticketGrowth = calcGrowth(averageTicket, prevAverageTicket)

  // Exportar CSV
  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) {
      toast({
        title: 'Nenhuma transação',
        description: 'Não há vendas para exportar no filtro atual.',
      })
      return
    }

    const headers = [
      'ID Transação',
      'Data/Hora',
      'Origem',
      'Produto/Título',
      'Autor',
      'Cliente',
      'E-mail',
      'Método',
      'Status',
      'Valor (R$)',
      'Comissão Autor (R$)',
    ]

    const rows = filteredTransactions.map((t) => [
      `"${t.paymentId}"`,
      `"${new Date(t.date).toLocaleString('pt-BR')}"`,
      `"${t.sourceLabel}"`,
      `"${t.title.replace(/"/g, '""')}"`,
      `"${t.authorName.replace(/"/g, '""')}"`,
      `"${t.customerName.replace(/"/g, '""')}"`,
      `"${t.customerEmail}"`,
      `"${t.paymentMethod}"`,
      `"${t.status.toUpperCase()}"`,
      `"${t.amount.toFixed(2).replace('.', ',')}"`,
      `"${t.authorCommission.toFixed(2).replace('.', ',')}"`,
    ])

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute(
      'download',
      `relatorio-vendas-${period}d-${new Date().toISOString().slice(0, 10)}.csv`,
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast({
      title: 'CSV exportado!',
      description: `${filteredTransactions.length} transações exportadas com sucesso.`,
    })
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <div className="space-y-6 print:m-0 print:p-0">
      {/* CABEÇALHO DO RELATÓRIO */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-violet-100 dark:border-violet-900/40">
        <div>
          <div className="flex items-center gap-2">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-sm">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-black text-foreground">Relatório Executivo de Vendas</h2>
              <p className="text-xs text-muted-foreground">
                Consolidado de pagamentos reais do Asaas, Central de Posts, Matrículas e Cursos.
              </p>
            </div>
          </div>
        </div>

        {/* Ações e Seletor de Período */}
        <div className="flex items-center gap-2 flex-wrap print:hidden">
          {/* Seletor 7/14/30 dias */}
          <div className="flex items-center rounded-xl bg-muted/60 p-1 border border-border">
            {(['7', '14', '30'] as const).map((d) => {
              const val = Number(d) as 7 | 14 | 30
              const isActive = period === val
              return (
                <button
                  key={d}
                  onClick={() => setPeriod(val)}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {d} dias
                </button>
              )
            })}
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={handleExportCSV}
            className="rounded-xl text-xs font-bold gap-1.5"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={handlePrint}
            className="rounded-xl text-xs font-bold gap-1.5"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={loadData}
            disabled={loading}
            className="rounded-xl text-xs font-bold gap-1.5"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* ESTADO AMIGÁVEL QUANDO ASAAS NÃO ESTÁ CONFIGURADO */}
      {!loading && !asaasStatus?.configured && (
        <Card className="p-4 rounded-2xl border-amber-200 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/20 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-start gap-3">
            <KeyRound className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <strong className="block font-black">
                Gateway Asaas em Modo de Espera (Chave ASAAS_API_KEY pendente)
              </strong>
              <p className="text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
                As cobranças reais geradas pelos alunos e leitores são processadas quando a chave de
                API estiver adicionada aos Segredos do Skip Cloud. Os dados abaixo refletem as
                ordens de pagamento, simulações e transações já registradas no banco.
              </p>
            </div>
          </div>
        </Card>
      )}

      {/* CARDS DE KPIS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Receita Total Confirmada */}
        <Card className="p-4 rounded-2xl border-emerald-200/80 dark:border-emerald-900/50 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent space-y-2">
          <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
            <span className="text-[11px] font-extrabold uppercase tracking-wider">
              Receita Confirmada (Paga)
            </span>
            <DollarSign className="h-4 w-4" />
          </div>
          <div className="text-2xl font-black text-foreground">{formatBRL(confirmedRevenue)}</div>
          <div className="flex items-center gap-1.5 text-[11px]">
            {revenueGrowth >= 0 ? (
              <span className="font-bold text-emerald-600 flex items-center">
                <TrendingUp className="h-3 w-3 mr-0.5" /> +{revenueGrowth}%
              </span>
            ) : (
              <span className="font-bold text-rose-600 flex items-center">
                <TrendingDown className="h-3 w-3 mr-0.5" /> {revenueGrowth}%
              </span>
            )}
            <span className="text-muted-foreground">vs. período anterior</span>
          </div>
        </Card>

        {/* Vendas Confirmadas */}
        <Card className="p-4 rounded-2xl border-border space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-extrabold uppercase tracking-wider">
              Vendas Confirmadas
            </span>
            <ShoppingBag className="h-4 w-4 text-violet-600" />
          </div>
          <div className="text-2xl font-black text-foreground">{salesCount}</div>
          <div className="flex items-center gap-1.5 text-[11px]">
            {salesGrowth >= 0 ? (
              <span className="font-bold text-emerald-600 flex items-center">
                <TrendingUp className="h-3 w-3 mr-0.5" /> +{salesGrowth}%
              </span>
            ) : (
              <span className="font-bold text-rose-600 flex items-center">
                <TrendingDown className="h-3 w-3 mr-0.5" /> {salesGrowth}%
              </span>
            )}
            <span className="text-muted-foreground">vs. período anterior</span>
          </div>
        </Card>

        {/* Ticket Médio */}
        <Card className="p-4 rounded-2xl border-border space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-extrabold uppercase tracking-wider">
              Ticket Médio
            </span>
            <Award className="h-4 w-4 text-pink-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{formatBRL(averageTicket)}</div>
          <div className="flex items-center gap-1.5 text-[11px]">
            {ticketGrowth >= 0 ? (
              <span className="font-bold text-emerald-600 flex items-center">
                <TrendingUp className="h-3 w-3 mr-0.5" /> +{ticketGrowth}%
              </span>
            ) : (
              <span className="font-bold text-rose-600 flex items-center">
                <TrendingDown className="h-3 w-3 mr-0.5" /> {ticketGrowth}%
              </span>
            )}
            <span className="text-muted-foreground">por pedido pago</span>
          </div>
        </Card>

        {/* Comissões de Autores vs Potencial */}
        <Card className="p-4 rounded-2xl border-border space-y-2">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[11px] font-extrabold uppercase tracking-wider">
              Comissões Autores ({commissionRate}%)
            </span>
            <Users className="h-4 w-4 text-teal-600" />
          </div>
          <div className="text-2xl font-black text-teal-600 dark:text-teal-400">
            {formatBRL(totalCommissions)}
          </div>
          <div className="text-[11px] text-muted-foreground">
            Receita Potencial total:{' '}
            <strong className="text-foreground">{formatBRL(potentialRevenue)}</strong>
          </div>
        </Card>
      </div>

      {/* GRÁFICO DIÁRIO & DISTRIBUIÇÃO DE FORMAS DE PAGAMENTO */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Gráfico de Evolução Diária */}
        <Card className="p-5 rounded-3xl border-border lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <Calendar className="h-4 w-4 text-emerald-600" />
                <span>Evolução Diária de Receita Confirmada ({period} dias)</span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Total acumulado por dia em transações com status paga
              </p>
            </div>
            <Badge variant="outline" className="text-xs font-mono font-bold">
              {formatBRL(confirmedRevenue)} no período
            </Badge>
          </div>

          {/* Gráfico de barras responsivo com escala */}
          <div className="h-48 w-full flex items-end gap-1.5 sm:gap-2 pt-6 pb-2 border-b border-border">
            {dailyChart.map((d, idx) => {
              const heightPct = Math.max(6, Math.round((d.revenue / maxDailyRevenue) * 100))
              const hasSales = d.revenue > 0
              return (
                <div
                  key={d.dateStr}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                >
                  {/* Tooltip hover */}
                  <div className="absolute -top-10 hidden group-hover:flex flex-col items-center bg-popover text-popover-foreground border px-2 py-1 rounded-md text-[10px] shadow-lg z-20 pointer-events-none whitespace-nowrap">
                    <strong>{d.displayDate}</strong>
                    <span>
                      {formatBRL(d.revenue)} ({d.sales} vendas)
                    </span>
                  </div>

                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      hasSales
                        ? 'bg-gradient-to-t from-emerald-600 to-teal-400 group-hover:brightness-110'
                        : 'bg-muted/40'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[9px] text-muted-foreground font-medium mt-1 truncate">
                    {idx % (period === 30 ? 4 : 2) === 0 ? d.displayDate : ''}
                  </span>
                </div>
              )
            })}
          </div>
        </Card>

        {/* Distribuição por Método de Pagamento */}
        <Card className="p-5 rounded-3xl border-border space-y-4">
          <div>
            <h3 className="text-sm font-black text-foreground flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-violet-600" />
              <span>Distribuição por Método</span>
            </h3>
            <p className="text-xs text-muted-foreground">Proporção do volume pago confirmado</p>
          </div>

          <div className="space-y-3 pt-2">
            {/* PIX */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-foreground">
                  <QrCode className="h-3.5 w-3.5 text-emerald-600" /> PIX Dinâmico
                </span>
                <span>
                  {formatBRL(methodStats.pix.val)}{' '}
                  <span className="text-muted-foreground font-normal">
                    ({methodStats.pix.pct}%)
                  </span>
                </span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-600 rounded-full transition-all"
                  style={{ width: `${methodStats.pix.pct}%` }}
                />
              </div>
            </div>

            {/* Cartão de Crédito */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-foreground">
                  <CreditCard className="h-3.5 w-3.5 text-violet-600" /> Cartão de Crédito
                </span>
                <span>
                  {formatBRL(methodStats.card.val)}{' '}
                  <span className="text-muted-foreground font-normal">
                    ({methodStats.card.pct}%)
                  </span>
                </span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-violet-600 rounded-full transition-all"
                  style={{ width: `${methodStats.card.pct}%` }}
                />
              </div>
            </div>

            {/* Boleto Bancário */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="flex items-center gap-1.5 text-foreground">
                  <FileText className="h-3.5 w-3.5 text-amber-600" /> Boleto Bancário
                </span>
                <span>
                  {formatBRL(methodStats.boleto.val)}{' '}
                  <span className="text-muted-foreground font-normal">
                    ({methodStats.boleto.pct}%)
                  </span>
                </span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-600 rounded-full transition-all"
                  style={{ width: `${methodStats.boleto.pct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-muted/40 border border-border text-[11px] text-muted-foreground space-y-1">
            <span className="font-bold text-foreground block">Dica de Conversão:</span>
            O PIX dinâmico com confirmação instantânea responde pela maior retenção de checkout sem
            abandono.
          </div>
        </Card>
      </div>

      {/* RANKINGS: PRODUTOS & AUTORES */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Ranking de Produtos */}
        <Card className="p-5 rounded-3xl border-border space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-foreground flex items-center gap-2">
              <Package className="h-4 w-4 text-pink-500" />
              <span>Top Produtos / Publicações por Receita</span>
            </h3>
            <Badge variant="outline" className="text-[10px]">
              Top 5
            </Badge>
          </div>

          {productRanking.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              Nenhuma venda registrada neste período.
            </div>
          ) : (
            <div className="space-y-2">
              {productRanking.map((prod, idx) => (
                <div
                  key={`${prod.title}-${idx}`}
                  className="flex items-center justify-between p-2.5 rounded-xl border bg-card/60 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="font-black text-violet-600 dark:text-violet-400 text-xs w-4">
                      #{idx + 1}
                    </span>
                    <div className="truncate">
                      <strong className="block text-foreground truncate">{prod.title}</strong>
                      <span className="text-[10px] text-muted-foreground">
                        {prod.sourceLabel} · {prod.sales} venda(s)
                      </span>
                    </div>
                  </div>
                  <strong className="text-emerald-600 dark:text-emerald-400 font-black shrink-0 pl-2">
                    {formatBRL(prod.revenue)}
                  </strong>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Ranking de Autores & Comissões */}
        <Card className="p-5 rounded-3xl border-border space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-violet-600" />
              <span>Comissões por Autor ({commissionRate}%)</span>
            </h3>
            <Badge variant="outline" className="text-[10px]">
              Top 5
            </Badge>
          </div>

          {authorRanking.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              Nenhum autor com comissão acumulada neste período.
            </div>
          ) : (
            <div className="space-y-2">
              {authorRanking.map((aut, idx) => (
                <div
                  key={`${aut.authorName}-${idx}`}
                  className="flex items-center justify-between p-2.5 rounded-xl border bg-card/60 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="font-black text-teal-600 dark:text-teal-400 text-xs w-4">
                      #{idx + 1}
                    </span>
                    <div className="truncate">
                      <strong className="block text-foreground truncate">{aut.authorName}</strong>
                      <span className="text-[10px] text-muted-foreground">
                        Volume gerado: {formatBRL(aut.revenue)}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0 pl-2">
                    <strong className="text-teal-600 dark:text-teal-400 font-black block">
                      {formatBRL(aut.commission)}
                    </strong>
                    <span className="text-[10px] text-muted-foreground font-medium">
                      comissão ({aut.sales} pedidos)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* TABELA DETALHADA DE TRANSAÇÕES */}
      <Card className="p-5 rounded-3xl border-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-foreground flex items-center gap-2">
              <span>Livro de Transações & Cobranças</span>
              <Badge variant="secondary" className="text-xs font-bold">
                {filteredTransactions.length} registros
              </Badge>
            </h3>
            <p className="text-xs text-muted-foreground">
              Histórico com status, comprador, forma de pagamento e ID Asaas
            </p>
          </div>

          {/* Filtros rápidos e busca */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar cliente, título..."
                className="pl-8 text-xs h-8 w-44 sm:w-56 rounded-xl"
              />
            </div>

            {/* Filtro Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs h-8 px-2.5 rounded-xl border border-input bg-background font-semibold"
            >
              <option value="todos">Todos Status</option>
              <option value="paga">Pagas</option>
              <option value="pendente">Pendentes/Geradas</option>
              <option value="vencida">Vencidas</option>
              <option value="reembolsada">Reembolsadas</option>
            </select>

            {/* Filtro Método */}
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value as any)}
              className="text-xs h-8 px-2.5 rounded-xl border border-input bg-background font-semibold"
            >
              <option value="todos">Todos Métodos</option>
              <option value="PIX">PIX</option>
              <option value="CARTAO">Cartão</option>
              <option value="BOLETO">Boleto</option>
            </select>
          </div>
        </div>

        {/* Tabela */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/40 text-muted-foreground font-bold border-b border-border">
              <tr>
                <th className="py-2.5 px-3">Data / Hora</th>
                <th className="py-2.5 px-3">Produto / Título</th>
                <th className="py-2.5 px-3">Comprador</th>
                <th className="py-2.5 px-3">Origem</th>
                <th className="py-2.5 px-3">Método</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Valor</th>
                <th className="py-2.5 px-3 text-right">Comissão</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    Nenhuma transação encontrada para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => {
                  let statusBadge = (
                    <Badge
                      variant="outline"
                      className="text-[10px] text-amber-600 border-amber-300"
                    >
                      <Clock className="h-3 w-3 mr-1" /> Pendente
                    </Badge>
                  )
                  if (tx.status === 'paga') {
                    statusBadge = (
                      <Badge className="text-[10px] bg-emerald-600 text-white font-bold">
                        <CheckCircle2 className="h-3 w-3 mr-1" /> Paga
                      </Badge>
                    )
                  } else if (tx.status === 'vencida') {
                    statusBadge = (
                      <Badge variant="destructive" className="text-[10px] font-bold">
                        <XCircle className="h-3 w-3 mr-1" /> Vencida
                      </Badge>
                    )
                  } else if (tx.status === 'reembolsada') {
                    statusBadge = (
                      <Badge variant="secondary" className="text-[10px] font-bold">
                        Reembolsada
                      </Badge>
                    )
                  }

                  return (
                    <tr key={tx.id} className="hover:bg-muted/20 transition-colors">
                      <td className="py-3 px-3 text-muted-foreground whitespace-nowrap">
                        {new Date(tx.date).toLocaleDateString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 px-3 max-w-[200px]">
                        <strong className="block text-foreground truncate" title={tx.title}>
                          {tx.title}
                        </strong>
                        <span className="text-[10px] text-muted-foreground truncate block">
                          ID: {tx.paymentId}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <strong className="block text-foreground truncate">
                          {tx.customerName}
                        </strong>
                        <span className="text-[10px] text-muted-foreground truncate block">
                          {tx.customerEmail}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {tx.sourceLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-bold text-foreground">
                        {tx.paymentMethod}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">{statusBadge}</td>
                      <td className="py-3 px-3 text-right font-black text-foreground whitespace-nowrap">
                        {formatBRL(tx.amount)}
                      </td>
                      <td className="py-3 px-3 text-right font-black text-teal-600 dark:text-teal-400 whitespace-nowrap">
                        {formatBRL(tx.authorCommission)}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
