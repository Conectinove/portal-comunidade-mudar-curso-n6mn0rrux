/**
 * Painel da Aba "Funil de Vendas" para a Central Master do Portal (/comunidade/admin).
 * - Funil visual em 4 etapas (Views → Cliques Produto → Abertura Checkout → Cobranças Asaas)
 * - Conversão % entre etapas
 * - Valor total potencial (soma produtos clicados × preço)
 * - Gráfico de linha dos últimos 30 dias (SVG nativo ultra-rápido sem biblioteca externa)
 * - Ranking de posts por receita potencial
 * - Filtros: período (7, 14, 30 dias) e por post
 * - Exportação CSV e botão de impressão
 * - Estado elegante "aguardando configuração" para Asaas quando ASAAS_API_KEY não estiver ativa
 */
import { useState, useEffect, useMemo, useRef } from 'react'
import {
  TrendingUp,
  ShoppingCart,
  Eye,
  CreditCard,
  Download,
  Printer,
  Calendar,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Loader2,
  DollarSign,
  Package,
  CheckCircle2,
  UserX,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Surface } from '@/components/community/CommunityUI'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import {
  getSalesFunnelReport,
  type SalesFunnelReport,
  type FunnelStage,
} from '@/services/salesFunnelService'
import { listCentralPosts, type CentralPost } from '@/services/centralNewsletterService'
import { AdminChannelConversionMatrix } from './AdminChannelConversionMatrix'
import { AsaasSalesFunnelConfigCard } from './AsaasSalesFunnelConfigCard'
import { AdminFunnelDiagnostics } from './AdminFunnelDiagnostics'
import { AdminFunnelGoalsCard } from './AdminFunnelGoalsCard'
import { GoogleAdsFunnelSection } from './GoogleAdsFunnelSection'
import { getFunnelGoal, type SalesFunnelGoalRecord } from '@/services/salesFunnelGoalsService'
import {
  getGoogleAdsFunnelData,
  type GoogleAdsFunnelSummary,
} from '@/services/googleAdsFunnelService'
import { facebookAdsService, type MetaAdsStatus } from '@/services/facebookAdsService'

export function AdminSalesFunnelTab() {
  const [loading, setLoading] = useState(true)
  const [periodDays, setPeriodDays] = useState<'7' | '14' | '30' | '90' | 'custom'>('30')
  const [customStartDate, setCustomStartDate] = useState<string>('')
  const [customEndDate, setCustomEndDate] = useState<string>('')
  const [selectedChannel, setSelectedChannel] = useState<string>('all')
  const [includeTestVisits, setIncludeTestVisits] = useState<boolean>(false)
  const [selectedPostId, setSelectedPostId] = useState<string>('all')
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null)
  const [currentGoal, setCurrentGoal] = useState<SalesFunnelGoalRecord | null>(null)
  const [googleAdsData, setGoogleAdsData] = useState<GoogleAdsFunnelSummary | null>(null)
  const [fbAdsStatus, setFbAdsStatus] = useState<MetaAdsStatus | null>(null)
  const [postsList, setPostsList] = useState<CentralPost[]>([])
  const [report, setReport] = useState<SalesFunnelReport | null>(null)
  const printableRef = useRef<HTMLDivElement>(null)

  // Carregar lista de posts para o filtro e metas do mês
  useEffect(() => {
    listCentralPosts().then(setPostsList).catch(console.warn)
    getFunnelGoal().then(setCurrentGoal).catch(console.warn)
  }, [])

  // Carregar dados do relatório
  const loadReport = async () => {
    setLoading(true)
    try {
      const numericDays = periodDays === 'custom' ? 30 : Number(periodDays)
      const [data, gAds, fbStatus] = await Promise.all([
        getSalesFunnelReport({
          days: numericDays,
          startDate: periodDays === 'custom' && customStartDate ? customStartDate : undefined,
          endDate: periodDays === 'custom' && customEndDate ? customEndDate : undefined,
          channel: selectedChannel,
          includeTestVisits,
          postId: selectedPostId,
        }),
        getGoogleAdsFunnelData(numericDays),
        facebookAdsService.getStatus().catch(() => null),
      ])
      setReport(data)
      setGoogleAdsData(gAds)
      if (fbStatus) setFbAdsStatus(fbStatus)
    } catch (err) {
      console.error('Erro ao carregar funil de vendas:', err)
      toast.error('Não foi possível carregar as métricas do funil.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadReport()
  }, [
    periodDays,
    customStartDate,
    customEndDate,
    selectedChannel,
    includeTestVisits,
    selectedPostId,
  ])

  // Formatação de Moeda BRL
  const formatBRL = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val)
  }

  // Exportar dados em formato CSV
  const handleExportCsv = () => {
    if (!report) return

    const rows: string[] = []
    rows.push('Relatório do Funil de Vendas - Central MudarCurso')
    rows.push(
      `Período: ${periodDays === 'custom' ? `${customStartDate || 'início'} até ${customEndDate || 'hoje'}` : `Últimos ${periodDays} dias`}`,
    )
    rows.push(`Canal: ${selectedChannel === 'all' ? 'Todos os canais' : selectedChannel}`)
    rows.push(`Incluir Visitas de Teste: ${includeTestVisits ? 'Sim' : 'Não'}`)
    rows.push(`Data de Extração: ${new Date().toLocaleString('pt-BR')}`)
    rows.push('')

    // Etapas do Funil
    rows.push('ETAPAS DO FUNIL DE CONVERSÃO')
    rows.push('Etapa,Quantidade,Conversão Etapa Anterior (%),Conversão Geral (%)')
    report.stages.forEach((s: FunnelStage) => {
      rows.push(`"${s.name}",${s.count},${s.conversionFromPrevious}%,${s.conversionFromTotal}%`)
    })
    rows.push('')
    rows.push(
      `Taxa de Abandono do Checkout: ${report.checkoutAbandonmentRate}% (${report.checkoutAbandonmentCount} desistências)`,
    )
    rows.push('')

    // Matriz por Canal
    rows.push('MATRIZ DE CONVERSÃO POR CANAL DE ORIGEM')
    rows.push(
      'Canal,Compartilhamentos,Visualizações,Cliques Oferta,Aberturas Checkout,Compras,Taxa Conv. Checkout (%)',
    )
    report.channelMatrix?.forEach((c) => {
      rows.push(
        `"${c.label}",${c.shares},${c.views},${c.productClicks},${c.checkoutOpens},${c.purchases},${c.checkoutConversionRate}%`,
      )
    })
    rows.push('')

    // Ranking de Posts Detalhado
    rows.push('RANKING DE POSTS DETALHADO POR CONVERSÃO E RECEITA')
    rows.push(
      'ID,Título do Post,Views,Leituras Completas,Cliques em Produtos,Aberturas Checkout,Compras,Taxa Conv. (%),Abandono Checkout (%),Receita Potencial (R$)',
    )
    report.rankingPosts.forEach((p) => {
      rows.push(
        `"${p.postId}","${p.title.replace(/"/g, '""')}",${p.views},${p.readComplete || 0},${p.productClicks},${p.checkoutOpens},${p.purchases},${p.conversionRate}%,${p.abandonmentRate || 0}%,${p.potentialRevenue.toFixed(2)}`,
      )
    })
    rows.push('')

    // Histórico Diário
    rows.push('HISTÓRICO DIÁRIO')
    rows.push('Data,Views,Cliques Produto,Checkout Opens,Compras')
    report.history30Days.forEach((h) => {
      rows.push(`${h.date},${h.views},${h.productClicks},${h.checkoutOpens},${h.purchases}`)
    })

    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute(
      'download',
      `funil_vendas_central_${new Date().toISOString().slice(0, 10)}.csv`,
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Relatório CSV baixado com sucesso!')
  }

  // Imprimir ou Salvar PDF
  const handlePrint = () => {
    window.print()
  }

  // Cálculos do Gráfico de Linha SVG (Últimos dias)
  const chartData = useMemo(() => {
    if (!report || report.history30Days.length === 0) return null

    const width = 800
    const height = 220
    const paddingX = 40
    const paddingY = 30

    const items = report.history30Days
    const maxVal = Math.max(
      10,
      ...items.map((i) => Math.max(i.views, i.productClicks * 5, i.checkoutOpens * 8)),
    )

    const stepX = (width - paddingX * 2) / Math.max(1, items.length - 1)

    // Coordenadas Views
    const pointsViews = items.map((item, idx) => ({
      x: paddingX + idx * stepX,
      y: height - paddingY - (item.views / maxVal) * (height - paddingY * 2),
      val: item.views,
      date: item.displayDate,
    }))

    // Coordenadas Cliques
    const pointsClicks = items.map((item, idx) => ({
      x: paddingX + idx * stepX,
      y: height - paddingY - ((item.productClicks * 5) / maxVal) * (height - paddingY * 2),
      val: item.productClicks,
      date: item.displayDate,
    }))

    const dViews =
      pointsViews.length > 0
        ? `M ${pointsViews[0].x} ${pointsViews[0].y} ` +
          pointsViews
            .slice(1)
            .map((p) => `L ${p.x} ${p.y}`)
            .join(' ')
        : ''

    const dClicks =
      pointsClicks.length > 0
        ? `M ${pointsClicks[0].x} ${pointsClicks[0].y} ` +
          pointsClicks
            .slice(1)
            .map((p) => `L ${p.x} ${p.y}`)
            .join(' ')
        : ''

    return { width, height, paddingX, paddingY, pointsViews, pointsClicks, dViews, dClicks, maxVal }
  }, [report])

  return (
    <div ref={printableRef} className="space-y-6">
      {/* CARD DE CONFIGURAÇÃO DO GATEWAY ASAAS & STATUS WEBHOOK */}
      <AsaasSalesFunnelConfigCard />

      {/* CARD DE DIAGNÓSTICO & SIMULAÇÃO GUIADA DO FUNIL (AUDITORIA 360°) */}
      <AdminFunnelDiagnostics />

      {/* CARD DE METAS DO FUNIL (FRENTE 1) */}
      <AdminFunnelGoalsCard
        actuals={{
          views: report?.totalViews || 0,
          readComplete: report?.totalReadComplete || 0,
          productClicks: report?.totalProductClicks || 0,
          checkoutOpens: report?.totalCheckoutOpens || 0,
          purchases: report?.totalPurchases || 0,
          revenue: report?.totalPotentialRevenue || 0,
        }}
        onGoalsUpdated={(g) => setCurrentGoal(g)}
      />

      {/* Topo: Título e Controles de Filtro / Exportação */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300">
              <TrendingUp className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-black text-foreground">
              Funil de Vendas da Central de Posts
            </h2>
            <Badge
              variant="outline"
              className="bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-300 text-[10px] font-black"
            >
              Monetização Ativa
            </Badge>
            {googleAdsData?.status?.isConfigured && googleAdsData.status.enabled ? (
              <Badge className="bg-emerald-600 text-white font-bold border-transparent text-[10px] hidden sm:inline-flex">
                Google Ads: Ativo
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-amber-300 text-amber-700 dark:text-amber-300 text-[10px] hidden sm:inline-flex"
              >
                Google Ads: Inativo
              </Badge>
            )}
            {fbAdsStatus?.configured && fbAdsStatus.enabled ? (
              <Badge className="bg-blue-600 text-white font-bold border-transparent text-[10px] hidden sm:inline-flex">
                Facebook Ads: Ativo ({fbAdsStatus.pixel_id_masked || 'Pixel'})
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="border-amber-300 text-amber-700 dark:text-amber-300 text-[10px] hidden sm:inline-flex"
              >
                Facebook Ads: Inativo
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Rastreamento completo da jornada: do leitor orgânico do post até a conversão e geração
            de cobrança no Asaas.
          </p>
        </div>

        {/* Filtros e Ações */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Filtro por Post */}
          <div className="w-44">
            <Select value={selectedPostId} onValueChange={setSelectedPostId}>
              <SelectTrigger className="h-9 text-xs font-semibold rounded-xl">
                <SelectValue placeholder="Todos os Posts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Posts</SelectItem>
                {postsList.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Filtro por Canal */}
          <div className="w-40">
            <Select value={selectedChannel} onValueChange={setSelectedChannel}>
              <SelectTrigger className="h-9 text-xs font-semibold rounded-xl">
                <SelectValue placeholder="Canal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Canais</SelectItem>
                <SelectItem value="organico">Orgânico</SelectItem>
                <SelectItem value="meta_ads">Meta Ads (Facebook/Insta)</SelectItem>
                <SelectItem value="google_ads">Google Ads</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="email_marketing">E-mail Marketing</SelectItem>
                <SelectItem value="indicacao">Indicação</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Filtro Período */}
          <div className="flex items-center bg-muted/70 p-1 rounded-xl text-xs font-bold border border-border">
            <button
              onClick={() => setPeriodDays('7')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                periodDays === '7'
                  ? 'bg-background text-foreground shadow-xs font-black'
                  : 'text-muted-foreground'
              }`}
            >
              7d
            </button>
            <button
              onClick={() => setPeriodDays('14')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                periodDays === '14'
                  ? 'bg-background text-foreground shadow-xs font-black'
                  : 'text-muted-foreground'
              }`}
            >
              14d
            </button>
            <button
              onClick={() => setPeriodDays('30')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                periodDays === '30'
                  ? 'bg-background text-foreground shadow-xs font-black'
                  : 'text-muted-foreground'
              }`}
            >
              30d
            </button>
            <button
              onClick={() => setPeriodDays('90')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                periodDays === '90'
                  ? 'bg-background text-foreground shadow-xs font-black'
                  : 'text-muted-foreground'
              }`}
            >
              90d
            </button>
            <button
              onClick={() => setPeriodDays('custom')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                periodDays === 'custom'
                  ? 'bg-background text-foreground shadow-xs font-black'
                  : 'text-muted-foreground'
              }`}
            >
              Custom
            </button>
          </div>

          {/* Seletor Customizado de Datas */}
          {periodDays === 'custom' && (
            <div className="flex items-center gap-1.5 bg-muted/40 p-1 rounded-xl border border-border">
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="h-7 text-[11px] rounded-lg px-2 bg-background border border-border/80"
              />
              <span className="text-[10px] text-muted-foreground">até</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="h-7 text-[11px] rounded-lg px-2 bg-background border border-border/80"
              />
            </div>
          )}

          {/* Toggle Incluir Visitas de Teste */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border bg-muted/30">
            <label
              htmlFor="toggle-test-visits"
              className="text-[11px] font-bold text-muted-foreground cursor-pointer select-none"
            >
              Incluir testes
            </label>
            <input
              id="toggle-test-visits"
              type="checkbox"
              checked={includeTestVisits}
              onChange={(e) => setIncludeTestVisits(e.target.checked)}
              className="rounded accent-violet-600 h-3.5 w-3.5 cursor-pointer"
            />
          </div>

          {/* Botões de Ação */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={loading || !report}
            className="rounded-xl text-xs font-bold gap-1.5 h-9"
          >
            <Download className="h-3.5 w-3.5 text-muted-foreground" />
            CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            disabled={loading || !report}
            className="rounded-xl text-xs font-bold gap-1.5 h-9 print:hidden"
          >
            <Printer className="h-3.5 w-3.5 text-muted-foreground" />
            Imprimir
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-7 w-7 animate-spin text-violet-600" />
          <span className="text-xs font-bold text-muted-foreground">
            Consolidando dados do funil e eventos de monetização...
          </span>
        </div>
      ) : report ? (
        <>
          {/* CARDS COM MÉTRICAS PRINCIPAIS (Inclui Leitura Completa e Abandono) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            <Surface className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Visualizações
                </span>
                <Eye className="h-4 w-4 text-violet-500" />
              </div>
              <div className="text-2xl font-black text-foreground">{report.totalViews}</div>
              <p className="text-[10px] text-muted-foreground font-medium">
                Topo do funil em artigos
              </p>
            </Surface>

            <Surface className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Leitura Completa
                </span>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-foreground">{report.totalReadComplete}</div>
              <p className="text-[10px] text-emerald-600 font-bold">
                Retenção:{' '}
                {report.totalViews > 0
                  ? ((report.totalReadComplete / report.totalViews) * 100).toFixed(1)
                  : '0.0'}
                %
              </p>
            </Surface>

            <Surface className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Cliques em Ofertas
                </span>
                <ShoppingCart className="h-4 w-4 text-pink-500" />
              </div>
              <div className="text-2xl font-black text-foreground">{report.totalProductClicks}</div>
              <p className="text-[10px] text-pink-600 font-bold">
                Interesse:{' '}
                {report.totalViews > 0
                  ? ((report.totalProductClicks / report.totalViews) * 100).toFixed(1)
                  : '0.0'}
                %
              </p>
            </Surface>

            <Surface className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Abandono Checkout
                </span>
                <UserX className="h-4 w-4 text-rose-500" />
              </div>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
                {report.checkoutAbandonmentRate}%
              </div>
              <p className="text-[10px] text-muted-foreground font-medium">
                {report.checkoutAbandonmentCount} saídas sem compra
              </p>
            </Surface>

            <Surface className="p-4 rounded-2xl border-violet-200 dark:border-violet-800 bg-gradient-to-br from-violet-500/10 to-purple-500/5 shadow-xs space-y-1 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between text-violet-700 dark:text-violet-300">
                <span className="text-[10px] font-bold uppercase tracking-wider">
                  Receita Potencial
                </span>
                <DollarSign className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {formatBRL(report.totalPotentialRevenue)}
              </div>
              <p className="text-[10px] text-muted-foreground font-medium">Soma produtos × preço</p>
            </Surface>
          </div>

          {/* FUNIL VISUAL EM ETAPAS */}
          <Surface className="p-6 rounded-2xl border-border/80 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-foreground flex items-center gap-2">
                  <span>Jornada de Conversão do Funil Principal</span>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-bold bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300"
                  >
                    5 Etapas Sequenciais
                  </Badge>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Desempenho sequencial: Leitor → Leitura Completa → Interesse → Checkout → Cobrança
                </p>
              </div>

              {!report.asaasConfigured && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300 text-xs font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>Asaas: aguardando chave de API</span>
                </div>
              )}
            </div>

            {/* Grid de 5 etapas do funil */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 pt-2">
              {report.stages.map((stage: FunnelStage, index: number) => {
                const isAwaiting = stage.status === 'awaiting_config'
                return (
                  <div
                    key={stage.key}
                    className={`relative p-4 rounded-2xl border transition-all ${
                      isAwaiting
                        ? 'border-dashed border-amber-300 dark:border-amber-700 bg-amber-500/[0.03]'
                        : 'border-violet-200/90 dark:border-violet-800/80 bg-card hover:border-violet-400'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                      <span className="font-extrabold text-[10px] uppercase text-violet-600 dark:text-violet-400">
                        Etapa 0{index + 1}
                      </span>
                      {index > 0 && (
                        <span className="font-black text-emerald-600 text-[11px] flex items-center">
                          <TrendingUp className="h-3 w-3 mr-0.5" />
                          {stage.conversionFromPrevious}%
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-foreground line-clamp-1">
                        {stage.name}
                      </h4>
                      {(() => {
                        let stageTarget: number | null = null
                        if (currentGoal) {
                          if (stage.key === 'views') stageTarget = currentGoal.target_views
                          else if (stage.key === 'read_complete')
                            stageTarget = currentGoal.target_read_complete
                          else if (stage.key === 'product_clicks')
                            stageTarget = currentGoal.target_product_clicks
                          else if (stage.key === 'checkout_open')
                            stageTarget = currentGoal.target_checkout_opens
                          else if (stage.key === 'checkout_purchase')
                            stageTarget = currentGoal.target_purchases
                        }
                        const pctOfGoal =
                          stageTarget && stageTarget > 0
                            ? Math.round((stage.count / stageTarget) * 100)
                            : null
                        return (
                          <div>
                            <div className="text-2xl font-black text-foreground">{stage.count}</div>
                            {stageTarget !== null && stageTarget > 0 ? (
                              <div className="text-[11px] font-bold text-violet-600 dark:text-violet-400 mt-0.5">
                                {stage.count} de {stageTarget} ({pctOfGoal}%)
                              </div>
                            ) : null}
                          </div>
                        )
                      })()}
                    </div>

                    {/* Barra de Conversão Geral */}
                    <div className="mt-3 pt-2 border-t border-border/60">
                      <div className="flex justify-between text-[10px] font-semibold text-muted-foreground mb-1">
                        <span>Do topo (Geral)</span>
                        <span className="font-bold text-foreground">
                          {stage.conversionFromTotal}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-violet-600 rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(4, stage.conversionFromTotal)}%` }}
                        />
                      </div>
                    </div>

                    {isAwaiting && (
                      <div className="mt-2.5 p-1.5 rounded-lg bg-amber-100/70 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 text-[10px] font-medium leading-tight text-center">
                        Etapa pronta · Configure a ASAAS_API_KEY no painel Skip Cloud para registrar
                        cobranças reais.
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Status detalhado das cobranças reais Asaas */}
            {report.chargeBreakdown && (
              <div className="mt-4 pt-4 border-t border-border/60">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-black uppercase text-violet-700 dark:text-violet-300">
                    Status Real das Cobranças no Asaas
                  </span>
                  <span className="text-[11px] font-bold text-muted-foreground">
                    Volume pago confirmado:{' '}
                    <strong className="text-emerald-600">
                      {formatBRL(report.chargeBreakdown.paidVolumeBrl)}
                    </strong>
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-2.5 rounded-xl border bg-card/60 flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Pagas</span>
                    <Badge className="bg-emerald-600 text-white font-bold text-xs">
                      {report.chargeBreakdown.paid}
                    </Badge>
                  </div>
                  <div className="p-2.5 rounded-xl border bg-card/60 flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Pendentes</span>
                    <Badge
                      variant="outline"
                      className="text-amber-600 border-amber-300 font-bold text-xs"
                    >
                      {report.chargeBreakdown.pending}
                    </Badge>
                  </div>
                  <div className="p-2.5 rounded-xl border bg-card/60 flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Vencidas</span>
                    <Badge
                      variant="outline"
                      className="text-rose-600 border-rose-300 font-bold text-xs"
                    >
                      {report.chargeBreakdown.overdue}
                    </Badge>
                  </div>
                  <div className="p-2.5 rounded-xl border bg-card/60 flex items-center justify-between">
                    <span className="text-xs font-medium text-muted-foreground">Reembolsadas</span>
                    <Badge variant="secondary" className="font-bold text-xs">
                      {report.chargeBreakdown.refunded}
                    </Badge>
                  </div>
                </div>
              </div>
            )}
          </Surface>

          {/* GRÁFICO DE LINHA DOS ÚLTIMOS 30 DIAS */}
          {chartData && (
            <Surface className="p-6 rounded-2xl border-border/80 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-black text-foreground flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-violet-600" />
                    <span>Evolução Diária do Tráfego e Cliques ({periodDays} dias)</span>
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Comparativo diário entre leitura do artigo e engajamento com os blocos de
                    monetização
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-bold">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
                    <span className="text-muted-foreground">Visualizações</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-pink-500" />
                    <span className="text-muted-foreground">Cliques em Ofertas</span>
                  </div>
                </div>
              </div>

              {/* Gráfico SVG Responsivo */}
              <div className="w-full overflow-x-auto pt-2">
                <svg
                  viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                  className="w-full h-48 overflow-visible select-none"
                >
                  {/* Linhas de fundo pontilhadas */}
                  <line
                    x1={chartData.paddingX}
                    y1={chartData.paddingY}
                    x2={chartData.width - chartData.paddingX}
                    y2={chartData.paddingY}
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={chartData.paddingX}
                    y1={chartData.height / 2}
                    x2={chartData.width - chartData.paddingX}
                    y2={chartData.height / 2}
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeDasharray="4 4"
                  />
                  <line
                    x1={chartData.paddingX}
                    y1={chartData.height - chartData.paddingY}
                    x2={chartData.width - chartData.paddingX}
                    y2={chartData.height - chartData.paddingY}
                    stroke="currentColor"
                    strokeOpacity="0.15"
                  />

                  {/* Caminho Views */}
                  {chartData.dViews && (
                    <path
                      d={chartData.dViews}
                      fill="none"
                      stroke="#7C3AED"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Caminho Cliques */}
                  {chartData.dClicks && (
                    <path
                      d={chartData.dClicks}
                      fill="none"
                      stroke="#EC4899"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Pontos Views */}
                  {chartData.pointsViews.map((pt, idx) => (
                    <circle
                      key={`v-${idx}`}
                      cx={pt.x}
                      cy={pt.y}
                      r={pt.val > 0 ? 3.5 : 2}
                      fill="#7C3AED"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  ))}

                  {/* Pontos Cliques */}
                  {chartData.pointsClicks.map((pt, idx) => (
                    <circle
                      key={`c-${idx}`}
                      cx={pt.x}
                      cy={pt.y}
                      r={pt.val > 0 ? 3.5 : 2}
                      fill="#EC4899"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  ))}

                  {/* Labels de data espaçados */}
                  {chartData.pointsViews.map((pt, idx) => {
                    const shouldShowLabel = idx % (periodDays === '30' ? 4 : 2) === 0
                    if (!shouldShowLabel) return null
                    return (
                      <text
                        key={`label-${idx}`}
                        x={pt.x}
                        y={chartData.height - 4}
                        fontSize="10"
                        fill="currentColor"
                        textAnchor="middle"
                        className="text-[10px] fill-muted-foreground font-medium"
                      >
                        {pt.date}
                      </text>
                    )
                  })}
                </svg>
              </div>
            </Surface>
          )}

          {/* MATRIZ DE CONVERSÃO POR CANAL DE ORIGEM */}
          {report.channelMatrix && (
            <AdminChannelConversionMatrix channelMatrix={report.channelMatrix} />
          )}

          {/* SEÇÃO CONVERSÕES DO GOOGLE ADS COM ATRIBUIÇÃO POR CAMPANHA */}
          <GoogleAdsFunnelSection
            data={googleAdsData}
            loading={loading}
            titleSuffix="— Central de Posts"
          />

          {/* TABELA: RANKING DE POSTS COM ACCORDION E DETALHAMENTO COMPLETO */}
          <Surface className="p-6 rounded-2xl border-border/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-foreground flex items-center gap-2">
                  <Package className="h-4 w-4 text-violet-600" />
                  <span>Detalhamento por Post — Ranking & Funil Individual</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  Clique na linha de qualquer post para expandir seu funil completo com as 5 etapas,
                  conversão entre etapas e receita
                </p>
              </div>
              <Badge variant="outline" className="text-xs font-bold">
                {report.rankingPosts.length} posts rastreados
              </Badge>
            </div>

            {report.rankingPosts.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                Nenhum post com métricas de monetização registradas ainda.
              </div>
            ) : (
              <div className="space-y-2">
                {report.rankingPosts.map((item, index) => {
                  const isExpanded = expandedPostId === item.postId

                  return (
                    <div
                      key={item.postId}
                      className={`rounded-2xl border transition-all ${
                        isExpanded
                          ? 'border-violet-300 dark:border-violet-700 bg-violet-50/20 dark:bg-violet-950/20 shadow-xs'
                          : 'border-border/70 bg-card hover:border-violet-300/80'
                      }`}
                    >
                      {/* Linha Principal Clicável (Accordion Trigger) */}
                      <div
                        onClick={() => setExpandedPostId(isExpanded ? null : item.postId)}
                        className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer select-none"
                      >
                        <div className="flex items-center gap-2.5 flex-1 min-w-0">
                          <span className="font-extrabold text-xs text-muted-foreground w-6 text-center shrink-0">
                            #{index + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs sm:text-sm font-black text-foreground truncate">
                              {item.title}
                            </h4>
                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground mt-0.5">
                              <span>
                                Views: <strong className="text-foreground">{item.views}</strong>
                              </span>
                              <span>•</span>
                              <span>
                                Leituras:{' '}
                                <strong className="text-foreground">{item.readComplete}</strong>
                              </span>
                              <span>•</span>
                              <span>
                                Cliques:{' '}
                                <strong className="text-pink-600">{item.productClicks}</strong>
                              </span>
                              <span>•</span>
                              <span>
                                Checkouts:{' '}
                                <strong className="text-indigo-600">{item.checkoutOpens}</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 self-end md:self-auto shrink-0">
                          <div className="text-right">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              Receita Potencial
                            </span>
                            <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                              {formatBRL(item.potentialRevenue)}
                            </span>
                          </div>

                          <div className="text-right hidden sm:block">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                              Conversão
                            </span>
                            <span className="text-xs font-bold text-emerald-600 flex items-center justify-end gap-0.5">
                              <TrendingUp className="h-3 w-3" />
                              {item.conversionRate}%
                            </span>
                          </div>

                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 rounded-xl"
                            aria-label={isExpanded ? 'Recolher funil' : 'Expandir funil'}
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-violet-600" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-muted-foreground" />
                            )}
                          </Button>
                        </div>
                      </div>

                      {/* Painel Expandido: Funil Completo do Post */}
                      {isExpanded && (
                        <div className="px-4 pb-5 pt-1 border-t border-border/60 space-y-4 animate-in fade-in duration-200">
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs">
                            <span className="font-extrabold uppercase text-[10px] tracking-wider text-violet-600 dark:text-violet-400">
                              Funil de Conversão Dedicado do Artigo
                            </span>
                            <div className="flex items-center gap-3 text-[11px]">
                              <span className="text-rose-600 font-bold">
                                Abandono no checkout: {item.abandonmentRate}%
                              </span>
                              <span>•</span>
                              <span className="text-muted-foreground">
                                Compras concluídas:{' '}
                                <strong className="text-foreground">{item.purchases}</strong>
                              </span>
                            </div>
                          </div>

                          {/* Grid das etapas do post */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                            {item.stages.map((stg, stgIdx) => (
                              <div
                                key={stg.key}
                                className="p-3 rounded-xl border border-violet-200/70 dark:border-violet-800/60 bg-background/90 space-y-1.5"
                              >
                                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                                  <span className="font-black uppercase text-violet-600 dark:text-violet-400">
                                    0{stgIdx + 1}
                                  </span>
                                  {stgIdx > 0 && (
                                    <span className="font-bold text-emerald-600 flex items-center">
                                      <TrendingUp className="h-2.5 w-2.5 mr-0.5" />
                                      {stg.conversionFromPrevious}%
                                    </span>
                                  )}
                                </div>
                                <h5 className="text-[11px] font-bold text-foreground line-clamp-1">
                                  {stg.name}
                                </h5>
                                <div className="text-lg font-black text-foreground">
                                  {stg.count}
                                </div>
                                <div className="pt-1 border-t border-border/40 text-[9px] text-muted-foreground flex justify-between font-semibold">
                                  <span>Geral:</span>
                                  <span className="font-bold text-foreground">
                                    {stg.conversionFromTotal}%
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </Surface>
        </>
      ) : null}
    </div>
  )
}
export default AdminSalesFunnelTab
