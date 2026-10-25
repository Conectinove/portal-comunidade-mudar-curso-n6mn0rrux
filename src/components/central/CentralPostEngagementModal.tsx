import React, { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { CentralSocialSharesSection } from './CentralSocialSharesSection'
import { CentralCommentMetricsSection } from './CentralCommentMetricsSection'
import { CentralInteractionsBreakdownSection } from './CentralInteractionsBreakdownSection'
import { CentralRetentionAndPeakSection } from './CentralRetentionAndPeakSection'
import { CentralPostsComparisonModal } from './CentralPostsComparisonModal'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Eye,
  Heart,
  MessageCircle,
  Share2,
  TrendingUp,
  Download,
  Printer,
  DollarSign,
  CheckCircle,
  Loader2,
  Clock,
  Flame,
  Activity,
  BarChart2,
  ArrowUpDown,
  BookOpen,
} from 'lucide-react'
import {
  getCentralPostEngagementReport,
  type CentralPostMetrics,
} from '@/services/centralAnalyticsService'
import { listCentralPosts, type CentralPost } from '@/services/centralNewsletterService'
import { toast } from 'sonner'

interface CentralPostEngagementModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  postId: string
  postTitle?: string
}

export function CentralPostEngagementModal({
  open,
  onOpenChange,
  postId,
  postTitle = 'Publicação da Central',
}: CentralPostEngagementModalProps) {
  const [loading, setLoading] = useState(true)
  const [metrics, setMetrics] = useState<CentralPostMetrics | null>(null)
  const [selectedPeriod, setSelectedPeriod] = useState<'7' | '14' | '30'>('14')
  const [activeTab, setActiveTab] = useState<'overview' | 'retention' | 'social' | 'comments'>(
    'overview',
  )
  const [comparisonModalOpen, setComparisonModalOpen] = useState(false)
  const [allPostsList, setAllPostsList] = useState<CentralPost[]>([])

  useEffect(() => {
    if (!open || !postId) return
    setLoading(true)
    Promise.all([getCentralPostEngagementReport(postId), listCentralPosts().catch(() => [])])
      .then(([data, postsResult]) => {
        setMetrics(data)
        setAllPostsList(Array.isArray(postsResult) ? postsResult : [])
      })
      .catch((err) => {
        console.error('Erro ao carregar relatório de engajamento:', err)
        toast.error('Não foi possível carregar as métricas do post.')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [open, postId])

  const handleExportCsv = () => {
    if (!metrics) return
    const headers = ['Métrica', 'Valor', 'Observação']
    const rows = [
      ['Visualizações', metrics.viewsCount, 'Total acumulado'],
      [
        'Taxa de Engajamento Geral',
        `${metrics.overallEngagementRatePercent}%`,
        'Interações / Visualizações',
      ],
      ['Curtidas', metrics.likesCount, 'Engajamento positivo'],
      ['Comentários', metrics.commentsCount, 'Interações em debate'],
      ['Comentaristas Únicos', metrics.commentMetrics?.uniqueCommenters || 0, 'Autores distintos'],
      [
        'Média de Respostas/Comentário',
        metrics.commentMetrics?.avgRepliesPerComment || 0,
        'Profundidade da discussão',
      ],
      ['Compartilhamentos', metrics.sharesCount, 'Distribuição social multicanal'],
      ['Top Canal Social', metrics.socialShares?.topChannel || 'N/A', 'Canal com maior alcance'],
      ['Cliques em Anúncios', metrics.adClicksCount, 'Monetização Central'],
      ['Cliques em Produtos', metrics.productClicksCount, 'Ofertas vinculadas'],
      [
        'Leituras Completas (100%)',
        metrics.readCompleteCount,
        `${metrics.completionRatePercent}% de retenção`,
      ],
      [
        'Tempo Médio de Leitura',
        `${metrics.avgReadTimeMinutes} min`,
        'Estimativa por palavras e rolagem',
      ],
      [
        'Pico Diário de Acessos',
        `${metrics.peakDay.views} views (${metrics.peakDay.displayDate})`,
        'Maior dia de audiência',
      ],
      ['Origem Feed (%)', `${metrics.feedSourcePercent}%`, 'Leitores pelo Feed'],
      ['Origem Direta/Web (%)', `${metrics.directSourcePercent}%`, 'Links externos compartilhados'],
    ]

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((val) => `"${val}"`).join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `relatorio-engajamento-${postId}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Relatório CSV exportado com sucesso!')
  }

  const handlePrint = () => {
    window.print()
  }

  // Cálculos do gráfico SVG com base no período selecionado (7 vs 14 vs 30 dias)
  const currentHistory = metrics
    ? selectedPeriod === '7'
      ? metrics.historyByPeriod.days7
      : selectedPeriod === '30'
        ? metrics.historyByPeriod.days30
        : metrics.historyByPeriod.days14
    : []

  const maxViews = Math.max(1, ...currentHistory.map((h) => h.views))
  const chartHeight = 120
  const chartWidth = 560
  const paddingX = 30
  const paddingY = 15

  const points = currentHistory.map((item, index) => {
    const x =
      paddingX + (index / Math.max(1, currentHistory.length - 1)) * (chartWidth - 2 * paddingX)
    const y = chartHeight - paddingY - (item.views / maxViews) * (chartHeight - 2 * paddingY)
    return { x, y, ...item }
  })

  const pathD = points.reduce((acc, pt, i) => {
    return i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`
  }, '')

  const areaD =
    points.length > 0
      ? `${pathD} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`
      : ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-6 rounded-3xl">
        <DialogHeader className="space-y-1">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-violet-600/10 text-violet-600 flex items-center justify-center font-bold">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black text-foreground">
                  Relatório de Engajamento
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground line-clamp-1">
                  {postTitle}
                </DialogDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setComparisonModalOpen(true)}
                className="h-8 rounded-xl text-xs font-bold gap-1.5 bg-violet-50/80 text-violet-700 border-violet-200 hover:bg-violet-100 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Comparar Posts</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handlePrint}
                className="h-8 rounded-xl text-xs font-bold gap-1.5"
              >
                <Printer className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Imprimir</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleExportCsv}
                className="h-8 rounded-xl text-xs font-bold gap-1.5 border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Exportar CSV</span>
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Barra de Abas de Navegação do Relatório */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-muted/50 border border-border/60">
          <Button
            type="button"
            size="sm"
            variant={activeTab === 'overview' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('overview')}
            className={`h-8 rounded-xl text-xs font-bold ${
              activeTab === 'overview'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Activity className="h-3.5 w-3.5 mr-1.5" />
            Visão Geral & Gráficos
          </Button>

          <Button
            type="button"
            size="sm"
            variant={activeTab === 'retention' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('retention')}
            className={`h-8 rounded-xl text-xs font-bold ${
              activeTab === 'retention'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 mr-1.5" />
            Retenção & Horário de Pico
          </Button>

          <Button
            type="button"
            size="sm"
            variant={activeTab === 'social' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('social')}
            className={`h-8 rounded-xl text-xs font-bold ${
              activeTab === 'social'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Share2 className="h-3.5 w-3.5 mr-1.5" />
            Canais Sociais
            {metrics && metrics.socialShares?.total > 0 && (
              <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 font-mono">
                {metrics.socialShares.total}
              </span>
            )}
          </Button>

          <Button
            type="button"
            size="sm"
            variant={activeTab === 'comments' ? 'default' : 'ghost'}
            onClick={() => setActiveTab('comments')}
            className={`h-8 rounded-xl text-xs font-bold ${
              activeTab === 'comments'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <MessageCircle className="h-3.5 w-3.5 mr-1.5" />
            Métricas de Comentários
            {metrics &&
              (metrics.commentsCount > 0 || (metrics.commentMetrics?.totalComments || 0) > 0) && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-muted font-mono">
                  {Math.max(metrics.commentsCount, metrics.commentMetrics?.totalComments || 0)}
                </span>
              )}
          </Button>
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-violet-600" />
            <p className="text-xs font-medium">Consolidando métricas em tempo real...</p>
          </div>
        ) : metrics ? (
          <div className="space-y-5 pt-1">
            {activeTab === 'overview' && (
              <>
                {/* Destaque Maior: Taxa de Engajamento Geral + Tempo de Leitura + Pico Diário */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Taxa de Engajamento Geral */}
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-white shadow-md space-y-1">
                    <div className="flex items-center justify-between text-violet-100">
                      <span className="text-xs font-bold uppercase tracking-wider">
                        Taxa de Engajamento
                      </span>
                      <Activity className="h-4 w-4 text-violet-200" />
                    </div>
                    <div className="text-3xl font-black">
                      {metrics.overallEngagementRatePercent}%
                    </div>
                    <p className="text-[11px] text-violet-100 leading-tight">
                      Interações ativas (curtidas, comentários, shares e cliques) sobre
                      visualizações.
                    </p>
                  </div>

                  {/* Pico de Visualização por Dia */}
                  <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-xs font-bold">Pico de Visualização</span>
                      <Flame className="h-4 w-4 text-orange-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {metrics.peakDay.views}{' '}
                      <span className="text-xs font-medium text-muted-foreground">views</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      Maior dia de audiência:{' '}
                      <span className="font-bold text-foreground">
                        {metrics.peakDay.displayDate}
                      </span>
                    </p>
                  </div>

                  {/* Tempo Médio / Leitura Completa */}
                  <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-xs font-bold">Tempo Médio de Leitura</span>
                      <Clock className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      ~{metrics.avgReadTimeMinutes}{' '}
                      <span className="text-xs font-medium text-muted-foreground">min</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {metrics.completionRatePercent}% atingiram leitura completa até o final
                    </p>
                  </div>
                </div>

                {/* Grid de 6 KPIs Primários */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {/* Views */}
                  <div className="p-3.5 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/50 space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Visualizações
                      </span>
                      <Eye className="h-4 w-4 text-violet-600" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {metrics.viewsCount.toLocaleString('pt-BR')}
                    </div>
                    <p className="text-[10px] text-muted-foreground">Página pública + feed</p>
                  </div>

                  {/* Likes */}
                  <div className="p-3.5 rounded-2xl bg-pink-50/70 dark:bg-pink-950/30 border border-pink-100 dark:border-pink-900/50 space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Curtidas
                      </span>
                      <Heart className="h-4 w-4 text-pink-600" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {metrics.likesCount.toLocaleString('pt-BR')}
                    </div>
                    <p className="text-[10px] text-muted-foreground">Sincronizadas com Feed</p>
                  </div>

                  {/* Comentários */}
                  <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/50 space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Comentários
                      </span>
                      <MessageCircle className="h-4 w-4 text-amber-600" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {metrics.commentsCount.toLocaleString('pt-BR')}
                    </div>
                    <p className="text-[10px] text-muted-foreground">Comunidade interativa</p>
                  </div>

                  {/* Compartilhamentos */}
                  <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Compartilhamentos
                      </span>
                      <Share2 className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {metrics.sharesCount.toLocaleString('pt-BR')}
                    </div>
                    <p className="text-[10px] text-muted-foreground">WhatsApp, X, LinkedIn, etc.</p>
                  </div>

                  {/* Conclusão de Leitura */}
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Leitura Completa
                      </span>
                      <CheckCircle className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {metrics.completionRatePercent}%
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {metrics.readCompleteCount} leitores até o final
                    </p>
                  </div>

                  {/* Cliques em Monetização */}
                  <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[11px] font-bold uppercase tracking-wider">
                        Monetização
                      </span>
                      <DollarSign className="h-4 w-4 text-indigo-600" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {metrics.adClicksCount + metrics.productClicksCount}
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {metrics.adClicksCount} anúncios • {metrics.productClicksCount} produtos
                    </p>
                  </div>
                </div>

                {/* Seção "Interações por Tipo" */}
                <CentralInteractionsBreakdownSection interactions={metrics.interactionsBreakdown} />

                {/* Gráfico de Evolução com Seletor 7 vs 14 vs 30 Dias */}
                <div className="p-4 rounded-2xl border border-border bg-card space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black uppercase tracking-wider text-foreground">
                        Evolução por Período
                      </span>
                      <Badge variant="secondary" className="text-[10px]">
                        Visualizações diárias
                      </Badge>
                    </div>

                    <div className="flex items-center gap-1 p-0.5 rounded-xl bg-muted border border-border/60 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setSelectedPeriod('7')}
                        className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                          selectedPeriod === '7'
                            ? 'bg-violet-600 text-white shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        7 dias
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPeriod('14')}
                        className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                          selectedPeriod === '14'
                            ? 'bg-violet-600 text-white shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        14 dias
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedPeriod('30')}
                        className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-colors ${
                          selectedPeriod === '30'
                            ? 'bg-violet-600 text-white shadow-xs'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        30 dias
                      </button>
                    </div>
                  </div>

                  <div className="w-full overflow-x-auto pt-2">
                    <svg
                      viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                      className="w-full h-36 overflow-visible"
                    >
                      <defs>
                        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.35" />
                          <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Linhas de grade sutis */}
                      <line
                        x1={paddingX}
                        y1={paddingY}
                        x2={chartWidth - paddingX}
                        y2={paddingY}
                        stroke="currentColor"
                        strokeOpacity="0.08"
                        strokeDasharray="4 4"
                      />
                      <line
                        x1={paddingX}
                        y1={chartHeight / 2}
                        x2={chartWidth - paddingX}
                        y2={chartHeight / 2}
                        stroke="currentColor"
                        strokeOpacity="0.08"
                        strokeDasharray="4 4"
                      />
                      <line
                        x1={paddingX}
                        y1={chartHeight - paddingY}
                        x2={chartWidth - paddingX}
                        y2={chartHeight - paddingY}
                        stroke="currentColor"
                        strokeOpacity="0.15"
                      />

                      {/* Área preenchida */}
                      {areaD && <path d={areaD} fill="url(#areaGradient)" />}

                      {/* Linha principal */}
                      {pathD && (
                        <path
                          d={pathD}
                          fill="none"
                          stroke="#7C3AED"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      )}

                      {/* Pontos */}
                      {points.map((pt, idx) => (
                        <g key={idx}>
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={pt.views > 0 ? 3.5 : 2}
                            fill={pt.views > 0 ? '#EC4899' : '#7C3AED'}
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                          {/* Rótulo de data a cada intervalo */}
                          {idx % (selectedPeriod === '30' ? 4 : 2) === 0 && (
                            <text
                              x={pt.x}
                              y={chartHeight - 2}
                              fontSize="9"
                              fill="currentColor"
                              textAnchor="middle"
                              className="text-[9px] fill-muted-foreground select-none"
                            >
                              {pt.displayDate}
                            </text>
                          )}
                        </g>
                      ))}
                    </svg>
                  </div>
                </div>

                {/* Origem do Tráfego */}
                <div className="p-4 rounded-2xl border border-border bg-card space-y-3">
                  <span className="text-xs font-black uppercase tracking-wider text-foreground block">
                    Origem das Visualizações
                  </span>

                  <div className="space-y-2.5">
                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-violet-600 dark:text-violet-400">
                          Post do Feed da Comunidade
                        </span>
                        <span>{metrics.feedSourcePercent}%</span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-violet-600 rounded-full"
                          style={{ width: `${metrics.feedSourcePercent}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-pink-600 dark:text-pink-400">
                          Acesso Direto / Newsletter / Web
                        </span>
                        <span>{metrics.directSourcePercent}%</span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-pink-600 rounded-full"
                          style={{ width: `${metrics.directSourcePercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ABA: RETENÇÃO DE LEITURA & HORÁRIO DE PICO */}
            {activeTab === 'retention' && (
              <CentralRetentionAndPeakSection
                retentionCurve={metrics.retentionCurve}
                peakInteractionTime={metrics.peakInteractionTime}
                engagementScore={metrics.engagementScore}
              />
            )}

            {/* ABA: COMPARTILHAMENTO POR CANAL */}
            {activeTab === 'social' && (
              <CentralSocialSharesSection socialShares={metrics.socialShares} />
            )}

            {/* ABA: MÉTRICAS DE COMENTÁRIOS */}
            {activeTab === 'comments' && (
              <CentralCommentMetricsSection metrics={metrics.commentMetrics} />
            )}
          </div>
        ) : null}
      </DialogContent>

      {/* Modal de Comparação entre 2-3 Posts */}
      <CentralPostsComparisonModal
        open={comparisonModalOpen}
        onOpenChange={setComparisonModalOpen}
        currentPost={allPostsList.find((p) => p.id === postId) || null}
        allPosts={allPostsList}
      />
    </Dialog>
  )
}
