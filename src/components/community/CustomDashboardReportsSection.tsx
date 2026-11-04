import { useState, useEffect } from 'react'
import {
  Activity,
  BarChart3,
  Calendar,
  Check,
  CheckSquare,
  Clock,
  DollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Layers,
  LayoutGrid,
  Pencil,
  Plus,
  Printer,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { generateCustomReportPdf } from '@/lib/customReportPdf'
import type { GoogleAdsFunnelSummary } from '@/services/googleAdsFunnelService'
import type { AuthorStat } from './FeedAnalyticsDashboard'

export interface CustomReportRecord {
  id: string
  name: string
  period: string
  metrics: string[]
  blocks?: string[]
  created_by?: string
  notes?: string
  created: string
  updated?: string
  group_by_author?: boolean
}

interface CustomDashboardReportsSectionProps {
  currentMetrics: {
    totalPosts: number
    postsLastPeriod: number
    totalViews: number
    totalLikes: number
    totalComments: number
    totalSaved: number
    engagementRate: number
  }
  googleAdsSummary: GoogleAdsFunnelSummary | null
  periodLabel: string
  daysCount: number
  topAuthors?: AuthorStat[]
}

export const AVAILABLE_METRICS = [
  { id: 'posts', label: 'Posts Publicados', category: 'Feed' },
  { id: 'views', label: 'Visualizações', category: 'Feed' },
  { id: 'likes', label: 'Curtidas / Reações', category: 'Feed' },
  { id: 'comments', label: 'Comentários', category: 'Feed' },
  { id: 'saved', label: 'Posts Salvos', category: 'Feed' },
  { id: 'engagement', label: 'Taxa de Engajamento (%)', category: 'Feed' },
  { id: 'ads_leads', label: 'Leads de Anúncios (Funil)', category: 'Anúncios' },
  { id: 'ads_checkouts', label: 'Checkouts de Anúncios', category: 'Anúncios' },
  { id: 'ads_conversions', label: 'Matrículas / Conversões', category: 'Anúncios' },
  { id: 'ads_revenue', label: 'Receita Atribuída (R$)', category: 'Anúncios' },
]

export const AVAILABLE_BLOCKS = [
  {
    id: 'kpis',
    title: 'KPIs Principais & Resumo',
    description: 'Cards de visão geral (Posts, Visualizações, Curtidas, Salvos e Taxa)',
    icon: 'bar-chart-3',
  },
  {
    id: 'funnel',
    title: 'Funil Visual de Vendas B2C',
    description: 'Etapas de Visitas, Leads, Checkouts, Matrículas e Certificados',
    icon: 'funnel',
  },
  {
    id: 'ads_comparison',
    title: 'Comparativo Unificado de Anúncios (6 Plataformas)',
    description: 'Meta, Google, TikTok, LinkedIn, Pinterest e X em tabela consolidada',
    icon: 'layers',
  },
  {
    id: 'engagement',
    title: 'Engajamento Detalhado da Comunidade',
    description: 'Comentários, salvamentos, compartilhamentos e picos de interação',
    icon: 'activity',
  },
  {
    id: 'authors',
    title: 'Desempenho por Autores / Membros Ativos',
    description: 'Top membros que mais publicam e geram visualizações',
    icon: 'users',
  },
  {
    id: 'sales_report',
    title: 'Relatório de Vendas & Faturamento',
    description: 'Volume de transações, ticket médio e formas de pagamento',
    icon: 'dollar-sign',
  },
]

export function CustomDashboardReportsSection({
  currentMetrics,
  googleAdsSummary,
  periodLabel,
  daysCount,
  topAuthors = [],
}: CustomDashboardReportsSectionProps) {
  const { user } = useAuth()
  const [reports, setReports] = useState<CustomReportRecord[]>([])
  const [loading, setLoading] = useState(true)

  // Modal Criar / Editar Relatório
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingReportId, setEditingReportId] = useState<string | null>(null)
  const [reportName, setReportName] = useState('')
  const [groupByAuthor, setGroupByAuthor] = useState(false)
  const [selectedMetrics, setSelectedMetrics] = useState<string[]>([
    'posts',
    'views',
    'likes',
    'comments',
    'saved',
    'engagement',
    'ads_conversions',
    'ads_revenue',
  ])
  const [selectedBlocks, setSelectedBlocks] = useState<string[]>([
    'kpis',
    'funnel',
    'ads_comparison',
    'engagement',
    'authors',
  ])
  const [reportNotes, setReportNotes] = useState('')
  const [saving, setSaving] = useState(false)

  // Modal Visualizar / Exportar Relatório Aberto
  const [activeReport, setActiveReport] = useState<CustomReportRecord | null>(null)

  const loadReports = async () => {
    try {
      const records = await pb.collection('custom_dashboard_reports').getFullList({
        sort: '-created',
        requestKey: null,
      })
      // Mapear campos incluindo group_by_author e blocks
      const mapped = (records || []).map((r: any) => ({
        id: r.id,
        name: r.name,
        period: r.period,
        metrics: Array.isArray(r.metrics) ? r.metrics : [],
        blocks: Array.isArray(r.blocks)
          ? r.blocks
          : ['kpis', 'funnel', 'ads_comparison', 'engagement', 'authors'],
        created_by: r.created_by,
        notes: r.notes,
        created: r.created,
        updated: r.updated,
        group_by_author: Boolean(r.group_by_author),
      }))
      setReports(mapped as CustomReportRecord[])
    } catch (err) {
      console.warn('Erro ao carregar relatórios customizados:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadReports()
  }, [])

  const handleToggleMetric = (metricId: string) => {
    setSelectedMetrics((prev) =>
      prev.includes(metricId) ? prev.filter((m) => m !== metricId) : [...prev, metricId],
    )
  }

  const handleSelectAllMetrics = () => {
    if (selectedMetrics.length === AVAILABLE_METRICS.length) {
      setSelectedMetrics([])
    } else {
      setSelectedMetrics(AVAILABLE_METRICS.map((m) => m.id))
    }
  }

  const handleSaveReport = async () => {
    if (!reportName.trim()) {
      toast({
        title: 'Nome obrigatório',
        description: 'Por favor, informe um nome para o relatório customizado.',
        variant: 'destructive',
      })
      return
    }

    if (selectedMetrics.length === 0) {
      toast({
        title: 'Selecione métricas',
        description: 'Escolha ao menos uma métrica para compor o relatório.',
        variant: 'destructive',
      })
      return
    }

    setSaving(true)
    try {
      const payload = {
        name: reportName.trim(),
        period: `${periodLabel} (${daysCount}d)`,
        metrics: selectedMetrics,
        created_by: user?.id || null,
        notes: reportNotes.trim() || null,
        group_by_author: groupByAuthor,
      }

      await pb.collection('custom_dashboard_reports').create(payload)

      toast({
        title: 'Relatório salvo com sucesso!',
        description: 'A definição foi armazenada e agora pode ser consultada ou exportada.',
      })

      setIsModalOpen(false)
      setReportName('')
      setReportNotes('')
      setGroupByAuthor(false)
      await loadReports()
    } catch {
      toast({
        title: 'Erro ao salvar',
        description: 'Não foi possível gravar o relatório no banco.',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteReport = async (reportId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!confirm('Deseja excluir este relatório salvo?')) return

    try {
      await pb.collection('custom_dashboard_reports').delete(reportId)
      setReports((prev) => prev.filter((r) => r.id !== reportId))
      if (activeReport?.id === reportId) setActiveReport(null)
      toast({
        title: 'Relatório excluído',
        description: 'O relatório customizado foi removido.',
      })
    } catch {
      toast({
        title: 'Erro',
        description: 'Não foi possível excluir o relatório.',
        variant: 'destructive',
      })
    }
  }

  const getMetricValue = (metricId: string): string => {
    switch (metricId) {
      case 'posts':
        return currentMetrics.totalPosts.toLocaleString('pt-BR')
      case 'views':
        return currentMetrics.totalViews.toLocaleString('pt-BR')
      case 'likes':
        return currentMetrics.totalLikes.toLocaleString('pt-BR')
      case 'comments':
        return currentMetrics.totalComments.toLocaleString('pt-BR')
      case 'saved':
        return currentMetrics.totalSaved.toLocaleString('pt-BR')
      case 'engagement':
        return `${currentMetrics.engagementRate}%`
      case 'ads_leads':
        return (googleAdsSummary?.totals.totalLeadsGoogleAds || 0).toLocaleString('pt-BR')
      case 'ads_checkouts':
        return (googleAdsSummary?.totals.totalCheckoutsIniciados || 0).toLocaleString('pt-BR')
      case 'ads_conversions':
        return (googleAdsSummary?.totals.totalMatriculas || 0).toLocaleString('pt-BR')
      case 'ads_revenue':
        return (googleAdsSummary?.totals.receitaTotalBrl || 0).toLocaleString('pt-BR', {
          style: 'currency',
          currency: 'BRL',
        })
      default:
        return '—'
    }
  }

  // Exportar para CSV (Blob Download)
  const handleExportCsv = (report: CustomReportRecord) => {
    const rows = [
      ['Relatório Customizado de Analíticos — Comunidade MudarCurso'],
      ['Nome do Relatório', `"${report.name}"`],
      ['Período', `"${report.period}"`],
      ['Agrupado por Autor', report.group_by_author ? 'Sim' : 'Não'],
      ['Data de Geração', `"${new Date().toLocaleString('pt-BR')}"`],
      [''],
      ['Métrica', 'Categoria', 'Valor no Período'],
    ]

    report.metrics.forEach((mId) => {
      const mDef = AVAILABLE_METRICS.find((m) => m.id === mId)
      const label = mDef?.label || mId
      const category = mDef?.category || 'Geral'
      const val = getMetricValue(mId)
      rows.push([`"${label}"`, `"${category}"`, `"${val}"`])
    })

    if (report.group_by_author && topAuthors.length > 0) {
      rows.push([''])
      rows.push(['--- DESEMPENHO POR AUTOR (TOP 10) ---'])
      rows.push(['Posição', 'Autor', 'Posts', 'Visualizações', 'Curtidas', 'Engajamento'])
      topAuthors.slice(0, 10).forEach((a, i) => {
        const eng =
          a.totalViews > 0
            ? ((a.totalLikes / a.totalViews) * 100).toFixed(1) + '%'
            : a.postsCount > 0
              ? ((a.totalLikes / a.postsCount) * 10).toFixed(1) + '%'
              : '0%'
        rows.push([
          `"${i + 1}º"`,
          `"${a.name.replace(/"/g, '""')}"`,
          `"${a.postsCount}"`,
          `"${a.totalViews}"`,
          `"${a.totalLikes}"`,
          `"${eng}"`,
        ])
      })
    }

    const csvContent = '\uFEFF' + rows.map((r) => r.join(';')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute(
      'download',
      `relatorio_${report.name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}.csv`,
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    toast({
      title: 'Download iniciado!',
      description: 'O arquivo CSV foi gerado com sucesso.',
    })
  }

  // Exportar Relatório em PDF nativo via jsPDF
  const handleExportPdf = (report: CustomReportRecord) => {
    try {
      const metricsData = report.metrics.map((mId) => {
        const mDef = AVAILABLE_METRICS.find((m) => m.id === mId)
        return {
          id: mId,
          label: mDef?.label || mId,
          category: mDef?.category || 'Geral',
          value: getMetricValue(mId),
        }
      })

      const doc = generateCustomReportPdf({
        name: report.name,
        period: report.period,
        notes: report.notes,
        groupByAuthor: report.group_by_author,
        metrics: metricsData,
        topAuthors: topAuthors.slice(0, 10),
      })

      const filename = `relatorio_${report.name.toLowerCase().replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.pdf`
      doc.save(filename)

      toast({
        title: 'PDF gerado com sucesso!',
        description: `O arquivo ${filename} foi baixado.`,
      })
    } catch (err) {
      console.error('Erro ao gerar PDF:', err)
      toast({
        title: 'Erro ao gerar PDF',
        description: 'Houve uma falha ao renderizar o documento PDF.',
        variant: 'destructive',
      })
    }
  }

  // Imprimir Relatório (window.print)
  const handlePrintReport = () => {
    window.print()
  }

  return (
    <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-4 shadow-xs dark:border-violet-900/40 dark:bg-card/90 space-y-4">
      {/* Header da Seção */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-violet-100/70 dark:border-violet-900/30 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
            <FileSpreadsheet className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
                Relatórios Customizados
              </h3>
              <Badge
                variant="outline"
                className="border-violet-300 bg-violet-100/60 text-violet-800 dark:border-violet-700 dark:bg-violet-950/60 dark:text-violet-300 text-[10px] font-bold px-1.5 py-0 rounded-md"
              >
                {reports.length} {reports.length === 1 ? 'salvo' : 'salvos'}
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Crie visões sob medida com métricas do feed e de anúncios, filtre por autor e exporte
              em PDF, CSV ou impressão
            </p>
          </div>
        </div>

        <Button
          size="sm"
          onClick={() => setIsModalOpen(true)}
          className="h-7 text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white rounded-xl shadow-xs self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5 mr-1" /> Novo Relatório
        </Button>
      </div>

      {/* Lista de Relatórios em Cards */}
      {loading ? (
        <p className="text-xs text-muted-foreground py-3 text-center">Carregando relatórios...</p>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-dashed border-violet-200/80 bg-violet-50/20 p-5 text-center dark:border-violet-900/40 dark:bg-violet-950/10 space-y-2">
          <FileText className="h-8 w-8 mx-auto text-violet-400" />
          <h4 className="text-xs font-bold text-foreground">Nenhum relatório criado ainda</h4>
          <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
            Gere visões consolidadas do Feed e dos Anúncios escolhendo exatamente quais métricas e
            se deseja agrupar por autor.
          </p>
          <Button
            size="sm"
            onClick={() => setIsModalOpen(true)}
            className="h-7 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-lg"
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Criar Primeiro Relatório
          </Button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {reports.map((report) => (
            <div
              key={report.id}
              onClick={() => setActiveReport(report)}
              className="group cursor-pointer rounded-xl border border-violet-100 bg-white p-3.5 shadow-xs transition hover:border-violet-300 hover:shadow-sm dark:border-violet-900/40 dark:bg-card/90 space-y-2.5 flex flex-col justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-xs font-black text-foreground group-hover:text-violet-600 transition truncate">
                    {report.name}
                  </h4>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteReport(report.id, e)}
                    aria-label={`Excluir relatório ${report.name}`}
                    className="text-muted-foreground hover:text-rose-600 transition p-0.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span>{report.period}</span>
                  </div>
                  {report.group_by_author && (
                    <Badge
                      variant="secondary"
                      className="text-[9px] px-1 py-0 h-4 bg-fuchsia-100 text-fuchsia-800 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 font-bold"
                    >
                      <Users className="h-2.5 w-2.5 mr-0.5" /> Por Autor
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1">
                {(report.metrics || []).slice(0, 4).map((mId) => {
                  const mDef = AVAILABLE_METRICS.find((m) => m.id === mId)
                  return (
                    <span
                      key={mId}
                      className="rounded bg-violet-50 px-1.5 py-0.5 text-[9px] font-bold text-violet-700 dark:bg-violet-950/50 dark:text-violet-300"
                    >
                      {mDef?.label || mId}
                    </span>
                  )
                })}
                {(report.metrics || []).length > 4 && (
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground dark:bg-gray-800">
                    +{(report.metrics || []).length - 4}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-violet-100/60 dark:border-violet-900/30 pt-2 text-[10px]">
                <span className="text-violet-600 dark:text-violet-400 font-bold group-hover:underline">
                  Abrir relatório &rarr;
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleExportPdf(report)
                    }}
                    className="flex items-center gap-1 text-violet-700 hover:text-violet-950 dark:text-violet-300 font-bold"
                    title="Exportar PDF"
                  >
                    <Download className="h-3 w-3" /> PDF
                  </button>
                  <span className="text-border">|</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleExportCsv(report)
                    }}
                    className="flex items-center gap-1 text-muted-foreground hover:text-foreground font-bold"
                    title="Exportar CSV"
                  >
                    CSV
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Criar Novo Relatório */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-lg rounded-2xl sm:p-6 space-y-4">
          <DialogHeader>
            <DialogTitle className="text-base font-black flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-violet-600" />
              Criar Relatório Customizado
            </DialogTitle>
            <DialogDescription className="text-xs">
              Escolha as métricas desejadas, selecione agrupamento por autor se preferir e defina o
              nome. O relatório utilizará os números reais do período selecionado.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5">
            <div className="space-y-1">
              <Label htmlFor="rep-name" className="text-xs font-bold">
                Nome do Relatório *
              </Label>
              <Input
                id="rep-name"
                placeholder="Ex.: Resumo Mensal de Autores & Feed"
                value={reportName}
                onChange={(e) => setReportName(e.target.value)}
                className="h-8 text-xs rounded-lg"
              />
            </div>

            {/* Checkbox Agrupar por Autor */}
            <div className="flex items-center space-x-2.5 p-2.5 rounded-xl border border-violet-200/80 bg-violet-50/40 dark:border-violet-900/50 dark:bg-violet-950/20">
              <Checkbox
                id="group-by-author"
                checked={groupByAuthor}
                onCheckedChange={(checked) => setGroupByAuthor(Boolean(checked))}
              />
              <div className="space-y-0.5 leading-none">
                <Label
                  htmlFor="group-by-author"
                  className="text-xs font-bold text-foreground cursor-pointer flex items-center gap-1.5"
                >
                  <Users className="h-3.5 w-3.5 text-violet-600" />
                  Agrupar métricas por autor (Top 10 Autores)
                </Label>
                <p className="text-[11px] text-muted-foreground">
                  Ao ativar, o relatório incluirá a tabela detalhada com posts, views, curtidas e
                  taxa de engajamento de cada autor real do período.
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-bold">Métricas a Incluir *</Label>
                <button
                  type="button"
                  onClick={handleSelectAllMetrics}
                  className="text-[11px] font-bold text-violet-600 hover:underline"
                >
                  {selectedMetrics.length === AVAILABLE_METRICS.length
                    ? 'Desmarcar todas'
                    : 'Marcar todas'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-1 border rounded-xl border-border/60">
                {AVAILABLE_METRICS.map((metric) => {
                  const isChecked = selectedMetrics.includes(metric.id)
                  return (
                    <button
                      key={metric.id}
                      type="button"
                      onClick={() => handleToggleMetric(metric.id)}
                      className={`flex items-center justify-between gap-2 p-2 rounded-lg text-left text-xs transition border ${
                        isChecked
                          ? 'border-violet-400 bg-violet-50/60 text-violet-900 dark:border-violet-700 dark:bg-violet-950/40 dark:text-violet-200 font-bold'
                          : 'border-border/40 text-muted-foreground hover:bg-muted/40'
                      }`}
                    >
                      <span className="truncate">{metric.label}</span>
                      <div
                        className={`h-4 w-4 rounded flex items-center justify-center shrink-0 border ${
                          isChecked
                            ? 'bg-violet-600 border-violet-600 text-white'
                            : 'border-muted-foreground/30'
                        }`}
                      >
                        {isChecked && <Check className="h-3 w-3" />}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Período Selecionado</Label>
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 p-2 rounded-lg">
                <Clock className="h-3.5 w-3.5 text-violet-600" />
                <span>
                  {periodLabel} ({daysCount} dias) — definido pelo seletor de data
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="rep-notes" className="text-xs font-bold">
                Anotações (opcional)
              </Label>
              <Input
                id="rep-notes"
                placeholder="Ex.: Alinhamento com a equipe de marketing e moderadores"
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
                className="h-8 text-xs rounded-lg"
              />
            </div>
          </div>

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsModalOpen(false)}
              className="h-8 text-xs rounded-lg"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSaveReport}
              disabled={saving || !reportName.trim() || selectedMetrics.length === 0}
              className="h-8 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-lg"
            >
              <CheckSquare className="h-3.5 w-3.5 mr-1.5" />
              {saving ? 'Salvando...' : 'Salvar Relatório'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Visualização, PDF & Impressão do Relatório Ativo */}
      <Dialog open={Boolean(activeReport)} onOpenChange={(open) => !open && setActiveReport(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl sm:p-6 space-y-4 print:p-0 print:border-none print:shadow-none">
          {activeReport && (
            <div id="custom-report-printable" className="space-y-4">
              <DialogHeader className="border-b border-border/60 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <DialogTitle className="text-base font-black text-foreground">
                      {activeReport.name}
                    </DialogTitle>
                    {activeReport.group_by_author && (
                      <Badge className="bg-fuchsia-600 text-white text-[10px] font-bold">
                        <Users className="h-3 w-3 mr-1" /> Por Autor
                      </Badge>
                    )}
                  </div>
                  <Badge variant="secondary" className="text-[10px] font-bold">
                    {activeReport.period}
                  </Badge>
                </div>
                <DialogDescription className="text-xs">
                  Relatório consolidado com dados do Feed da Comunidade e Anúncios
                </DialogDescription>
              </DialogHeader>

              {activeReport.notes && (
                <div className="text-xs text-muted-foreground bg-muted/30 p-2.5 rounded-lg border border-border/40">
                  <strong className="text-foreground">Notas:</strong> {activeReport.notes}
                </div>
              )}

              {/* Tabela de Métricas Reais do Relatório */}
              <div className="space-y-2">
                <h4 className="text-xs font-black text-foreground uppercase tracking-wider">
                  Métricas Selecionadas
                </h4>
                <div className="rounded-xl border border-border overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50 border-b border-border text-left">
                      <tr>
                        <th className="p-2.5 font-black">Métrica</th>
                        <th className="p-2.5 font-black">Categoria</th>
                        <th className="p-2.5 font-black text-right">Valor no Período</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {activeReport.metrics.map((mId) => {
                        const mDef = AVAILABLE_METRICS.find((m) => m.id === mId)
                        const val = getMetricValue(mId)
                        return (
                          <tr key={mId} className="hover:bg-muted/20">
                            <td className="p-2.5 font-bold text-foreground">
                              {mDef?.label || mId}
                            </td>
                            <td className="p-2.5 text-muted-foreground">
                              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px]">
                                {mDef?.category || 'Geral'}
                              </span>
                            </td>
                            <td className="p-2.5 font-black text-right text-foreground">{val}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Tabela de Top Autores quando agrupado por autor */}
              {activeReport.group_by_author && (
                <div className="space-y-2 pt-2 border-t border-border/40">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black text-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-fuchsia-600" />
                      Desempenho Agrupado por Autor (Top 10 do Período)
                    </h4>
                    <span className="text-[11px] text-muted-foreground">
                      {topAuthors.length}{' '}
                      {topAuthors.length === 1 ? 'autor ativo' : 'autores ativos'}
                    </span>
                  </div>

                  {topAuthors.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-2 text-center bg-muted/20 rounded-lg">
                      Nenhum autor com atividade registrada no período selecionado.
                    </p>
                  ) : (
                    <div className="rounded-xl border border-border overflow-hidden">
                      <table className="w-full text-xs">
                        <thead className="bg-muted/50 border-b border-border text-left">
                          <tr>
                            <th className="p-2 font-black w-8">#</th>
                            <th className="p-2 font-black">Autor</th>
                            <th className="p-2 font-black text-right">Posts</th>
                            <th className="p-2 font-black text-right">Views</th>
                            <th className="p-2 font-black text-right">Curtidas</th>
                            <th className="p-2 font-black text-right">Engajamento</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/50">
                          {topAuthors.slice(0, 10).map((author, idx) => {
                            const authorEng =
                              author.totalViews > 0
                                ? ((author.totalLikes / author.totalViews) * 100).toFixed(1) + '%'
                                : author.postsCount > 0
                                  ? ((author.totalLikes / author.postsCount) * 10).toFixed(1) + '%'
                                  : '0%'
                            return (
                              <tr key={author.userId} className="hover:bg-muted/20">
                                <td className="p-2 font-bold text-muted-foreground">{idx + 1}º</td>
                                <td className="p-2 font-bold text-foreground">
                                  <div className="flex items-center gap-2">
                                    <div className="h-6 w-6 rounded-full bg-violet-100 text-violet-700 font-bold flex items-center justify-center text-[10px] shrink-0">
                                      {author.name.charAt(0).toUpperCase()}
                                    </div>
                                    <span className="truncate max-w-[150px] sm:max-w-[200px]">
                                      {author.name}
                                    </span>
                                  </div>
                                </td>
                                <td className="p-2 text-right font-medium">{author.postsCount}</td>
                                <td className="p-2 text-right font-medium">
                                  {author.totalViews.toLocaleString('pt-BR')}
                                </td>
                                <td className="p-2 text-right font-medium">
                                  {author.totalLikes.toLocaleString('pt-BR')}
                                </td>
                                <td className="p-2 text-right font-black text-violet-600">
                                  {authorEng}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              <div className="text-[10px] text-muted-foreground flex items-center justify-between pt-1">
                <span>Gerado pelo Portal Comunidade MudarCurso</span>
                <span>{new Date().toLocaleDateString('pt-BR')}</span>
              </div>

              <DialogFooter className="pt-2 gap-2 print:hidden flex-wrap sm:flex-nowrap">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleExportCsv(activeReport)}
                  className="h-8 text-xs rounded-lg font-bold"
                >
                  <Download className="h-3.5 w-3.5 mr-1" /> Baixar CSV
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleExportPdf(activeReport)}
                  className="h-8 text-xs rounded-lg font-bold bg-violet-100 hover:bg-violet-200 text-violet-900 dark:bg-violet-950 dark:hover:bg-violet-900 dark:text-violet-200"
                >
                  <Download className="h-3.5 w-3.5 mr-1 text-violet-600" /> Exportar PDF
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handlePrintReport}
                  className="h-8 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-lg"
                >
                  <Printer className="h-3.5 w-3.5 mr-1" /> Imprimir
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default CustomDashboardReportsSection
