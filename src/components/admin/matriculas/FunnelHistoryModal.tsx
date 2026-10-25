import React, { useState, useEffect, useMemo } from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import {
  Calendar,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Users,
  Percent,
  DollarSign,
  Clock,
  Sparkles,
  BarChart3,
  Info,
  Layers,
  ChevronRight,
  CheckCircle2,
  X,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Surface } from '@/components/community/CommunityUI'
import {
  listFunnelSnapshots,
  triggerManualFunnelSnapshot,
  type FunnelSnapshotRecord,
} from '@/services/funnelSnapshotService'
import { useAuth } from '@/contexts/AuthContext'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface FunnelHistoryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export type FunnelMetricKey =
  | 'total_leads'
  | 'taxa_conversao'
  | 'valor_em_negociacao'
  | 'ticket_medio'
  | 'tempo_medio_dias'
  | 'matriculados'

export interface FunnelMetricConfig {
  key: FunnelMetricKey
  label: string
  shortLabel: string
  unit: string
  prefix?: string
  color: string
  secondaryColor?: string
  gradientId: string
  format: (val: number) => string
}

export const FUNNEL_METRIC_CONFIGS: FunnelMetricConfig[] = [
  {
    key: 'total_leads',
    label: 'Total de Leads no Pipeline',
    shortLabel: 'Total Leads',
    unit: 'leads',
    color: '#8b5cf6', // violet-500
    secondaryColor: '#c084fc',
    gradientId: 'grad_total_leads',
    format: (v) => `${Math.round(v)} leads`,
  },
  {
    key: 'taxa_conversao',
    label: 'Taxa de Conversão Geral',
    shortLabel: 'Taxa Conversão',
    unit: '%',
    color: '#10b981', // emerald-500
    secondaryColor: '#34d399',
    gradientId: 'grad_taxa_conversao',
    format: (v) => `${v.toFixed(1)}%`,
  },
  {
    key: 'valor_em_negociacao',
    label: 'Valor em Negociação',
    shortLabel: 'Em Negociação',
    unit: 'R$',
    prefix: 'R$ ',
    color: '#f59e0b', // amber-500
    secondaryColor: '#fbbf24',
    gradientId: 'grad_valor_negociacao',
    format: (v) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`,
  },
  {
    key: 'ticket_medio',
    label: 'Ticket Médio das Matrículas',
    shortLabel: 'Ticket Médio',
    unit: 'R$',
    prefix: 'R$ ',
    color: '#6366f1', // indigo-500
    secondaryColor: '#818cf8',
    gradientId: 'grad_ticket_medio',
    format: (v) => `R$ ${Math.round(v).toLocaleString('pt-BR')}`,
  },
  {
    key: 'tempo_medio_dias',
    label: 'Tempo Médio no Funil',
    shortLabel: 'Tempo Médio',
    unit: 'dias',
    color: '#3b82f6', // blue-500
    secondaryColor: '#60a5fa',
    gradientId: 'grad_tempo_medio',
    format: (v) => (v < 1 ? `${Math.round(v * 24)}h` : `${v.toFixed(1)} dias`),
  },
  {
    key: 'matriculados',
    label: 'Matrículas Concluídas',
    shortLabel: 'Matriculados',
    unit: 'alunos',
    color: '#ec4899', // pink-500
    secondaryColor: '#f472b6',
    gradientId: 'grad_matriculados',
    format: (v) => `${Math.round(v)} alunos`,
  },
]

export function FunnelHistoryModal({ open, onOpenChange }: FunnelHistoryModalProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [snapshots, setSnapshots] = useState<FunnelSnapshotRecord[]>([])

  // Seletor múltiplo de métricas para comparação simultânea (padrão: taxa_conversao ativa)
  const [selectedMetrics, setSelectedMetrics] = useState<FunnelMetricKey[]>(['taxa_conversao'])
  // Snapshot clicado para detalhe pontual
  const [selectedSnapshotDetail, setSelectedSnapshotDetail] = useState<FunnelSnapshotRecord | null>(
    null,
  )

  const isAdminMaster = user?.role === 'admin_master' || user?.role === 'admin'

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await listFunnelSnapshots(30)
      setSnapshots(data)
      if (data.length > 0) {
        // Inicializa o detalhe com o snapshot mais recente
        setSelectedSnapshotDetail((prev) => prev || data[data.length - 1])
      }
    } catch {
      toast.error('Erro ao carregar histórico de métricas.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      void loadData()
    }
  }, [open])

  const handleGenerateManual = async () => {
    try {
      setGenerating(true)
      const res = await triggerManualFunnelSnapshot()
      toast.success(res.message || 'Snapshot diário gerado e registrado com sucesso!')
      await loadData()
    } catch (err: any) {
      toast.error(err?.message || 'Não foi possível gerar o snapshot manual agora.')
    } finally {
      setGenerating(false)
    }
  }

  const toggleMetric = (metricKey: FunnelMetricKey) => {
    setSelectedMetrics((prev) => {
      if (prev.includes(metricKey)) {
        // Não permite desselecionar a última para manter sempre ao menos 1 ativa
        if (prev.length === 1) {
          toast.info('Pelo menos uma métrica deve permanecer ativa para exibição.')
          return prev
        }
        return prev.filter((k) => k !== metricKey)
      }
      return [...prev, metricKey]
    })
  }

  const chartData = useMemo(() => {
    return snapshots.map((s) => {
      const rawDate = s.snapshot_date || s.created.slice(0, 10)
      const parts = rawDate.split('-')
      const formattedDate = parts.length === 3 ? `${parts[2]}/${parts[1]}` : rawDate

      return {
        date: formattedDate,
        fullDate: rawDate,
        snapshotId: s.id,
        rawRecord: s,
        total_leads: s.total_leads || 0,
        taxa_conversao: s.taxa_conversao || 0,
        valor_em_negociacao: s.valor_em_negociacao || 0,
        ticket_medio: s.ticket_medio || 0,
        tempo_medio_dias: s.tempo_medio_dias || 0,
        matriculados: s.matriculados || 0,
      }
    })
  }, [snapshots])

  // Cálculos de variação percentual do período para cada métrica selecionada
  const metricStats = useMemo(() => {
    if (snapshots.length < 2) {
      return FUNNEL_METRIC_CONFIGS.map((cfg) => ({
        ...cfg,
        current: snapshots[0] ? Number(snapshots[0][cfg.key]) || 0 : 0,
        initial: snapshots[0] ? Number(snapshots[0][cfg.key]) || 0 : 0,
        absDiff: 0,
        percentDiff: 0,
        isPositive: true,
      }))
    }

    const oldest = snapshots[0]
    const latest = snapshots[snapshots.length - 1]

    return FUNNEL_METRIC_CONFIGS.map((cfg) => {
      const initial = Number(oldest[cfg.key]) || 0
      const current = Number(latest[cfg.key]) || 0
      const absDiff = current - initial

      let percentDiff = 0
      if (initial > 0) {
        percentDiff = ((current - initial) / initial) * 100
      } else if (current > 0) {
        percentDiff = 100
      }

      // Para 'tempo_medio_dias', diminuir tempo é positivo no funil
      const isPositive = cfg.key === 'tempo_medio_dias' ? absDiff <= 0 : absDiff >= 0

      return {
        ...cfg,
        initial,
        current,
        absDiff,
        percentDiff,
        isPositive,
      }
    })
  }, [snapshots])

  // Decisão de escala no eixo Y: se todas forem % ou todas forem contagem, ou se misturadas
  const activeConfigs = useMemo(() => {
    return FUNNEL_METRIC_CONFIGS.filter((m) => selectedMetrics.includes(m.key))
  }, [selectedMetrics])

  const isCurrencyPresent = activeConfigs.some((c) => c.unit === 'R$')
  const isOnlyPercent = activeConfigs.every((c) => c.unit === '%')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-[96vw] rounded-3xl border-violet-100 dark:border-violet-900/40 p-6 max-h-[92vh] overflow-y-auto bg-card">
        {/* Cabeçalho */}
        <DialogHeader className="border-b pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 text-white shadow-md shadow-violet-500/20">
                <BarChart3 className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="text-lg font-black tracking-tight text-foreground flex items-center gap-2">
                  Histórico de Métricas do Funil
                  <Badge className="bg-gradient-to-r from-violet-600 to-purple-600 text-white font-extrabold text-[10px] shadow-2xs border-0">
                    Últimos 30 Dias
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Gráfico de área com gradiente violeta, comparação multi-métrica e análise diária
                  de conversão.
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void loadData()}
                disabled={loading}
                className="rounded-xl h-9 text-xs font-bold border-violet-200 dark:border-violet-800"
                title="Atualizar dados"
              >
                <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', loading && 'animate-spin')} />
                Atualizar
              </Button>

              {isAdminMaster && (
                <Button
                  size="sm"
                  onClick={handleGenerateManual}
                  disabled={generating}
                  className="rounded-xl h-9 text-xs font-black bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white shadow-xs gap-1.5"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {generating ? 'Gerando...' : 'Gerar Snapshot do Dia'}
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Multi-seletor das 6 Métricas com Variação Percentual do Período */}
        <div className="mt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" /> Comparação Multi-Métricas (clique para
              ativar/desativar)
            </span>
            <span className="text-[11px] text-muted-foreground font-semibold">
              {selectedMetrics.length} de 6 métricas selecionadas
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {metricStats.map((stat) => {
              const isSelected = selectedMetrics.includes(stat.key)
              const hasDiff = snapshots.length > 1 && stat.initial !== stat.current

              return (
                <button
                  key={stat.key}
                  type="button"
                  onClick={() => toggleMetric(stat.key)}
                  className={cn(
                    'p-3 rounded-2xl border text-left transition-all flex flex-col justify-between relative group cursor-pointer',
                    isSelected
                      ? 'border-violet-600 bg-gradient-to-br from-violet-50/80 via-white to-purple-50/40 dark:from-violet-950/40 dark:via-card dark:to-purple-950/20 shadow-xs ring-1 ring-violet-500/30'
                      : 'border-violet-100/80 dark:border-violet-900/30 bg-white dark:bg-card hover:border-violet-300 opacity-75 hover:opacity-100',
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground truncate">
                      {stat.shortLabel}
                    </span>
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full transition-transform',
                        isSelected ? 'scale-125' : 'opacity-40',
                      )}
                      style={{ backgroundColor: stat.color }}
                    />
                  </div>

                  <div className="mt-2">
                    <strong className="text-sm font-black text-foreground block">
                      {stat.format(stat.current)}
                    </strong>

                    {/* Variação percentual do período com setas coloridas */}
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-extrabold">
                      {hasDiff ? (
                        <>
                          {stat.isPositive ? (
                            <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400">
                              <TrendingUp className="h-3 w-3 mr-0.5" />
                              {stat.percentDiff > 0
                                ? `+${stat.percentDiff.toFixed(1)}%`
                                : `${stat.percentDiff.toFixed(1)}%`}
                            </span>
                          ) : (
                            <span className="inline-flex items-center text-rose-600 dark:text-rose-400">
                              <TrendingDown className="h-3 w-3 mr-0.5" />
                              {stat.percentDiff.toFixed(1)}%
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground text-[9px] font-semibold">
                          {snapshots.length > 1 ? 'Estável (0%)' : 'Sem histórico'}
                        </span>
                      )}
                    </div>
                  </div>

                  <span
                    className={cn(
                      'text-[9px] font-black uppercase tracking-wider block mt-1.5',
                      isSelected
                        ? 'text-violet-600 dark:text-violet-400'
                        : 'text-muted-foreground/60',
                    )}
                  >
                    {isSelected ? '✓ Ativo no gráfico' : '+ Adicionar'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Área do Gráfico de Área Recharts */}
        <Surface className="mt-4 p-5 rounded-3xl bg-white/95 dark:bg-card/95 border-violet-100 dark:border-violet-900/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3 mb-4">
            <div>
              <h4 className="text-sm font-black text-foreground flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-tr from-violet-600 to-purple-600 text-white">
                  <TrendingUp className="h-3.5 w-3.5" />
                </span>
                Evolução no Período (Área com Gradiente)
              </h4>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Passe o cursor para inspecionar o tooltip rico ou clique em qualquer ponto do
                gráfico para fixar os detalhes do dia.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="border-violet-200 dark:border-violet-800 text-[11px] font-bold"
              >
                {snapshots.length} {snapshots.length === 1 ? 'snapshot' : 'snapshots'}
              </Badge>
              {selectedSnapshotDetail && (
                <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 font-extrabold text-[10px]">
                  Dia {selectedSnapshotDetail.snapshot_date} selecionado
                </Badge>
              )}
            </div>
          </div>

          {snapshots.length === 0 ? (
            <div className="p-8 text-center space-y-3 rounded-2xl border border-dashed border-violet-200/80 dark:border-violet-900/50 bg-violet-50/30 dark:bg-violet-950/20">
              <Info className="h-8 w-8 text-violet-500 mx-auto" />
              <div className="max-w-md mx-auto">
                <h5 className="text-xs font-black text-foreground">
                  Aguardando snapshots diários de métricas
                </h5>
                <p className="text-[11px] text-muted-foreground mt-1">
                  O sistema consolida os dados automaticamente todas as noites. Como administrador,
                  você pode clicar em <strong>"Gerar Snapshot do Dia"</strong> para preencher o
                  registro com os dados atuais do pipeline.
                </p>
              </div>
            </div>
          ) : (
            <div className="h-80 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 15, right: 25, left: 0, bottom: 5 }}
                  onClick={(e: any) => {
                    if (e && e.activePayload && e.activePayload.length) {
                      const point = e.activePayload[0].payload
                      if (point && point.rawRecord) {
                        setSelectedSnapshotDetail(point.rawRecord)
                      }
                    }
                  }}
                >
                  <defs>
                    {/* Gradiente violeta mestre (violet→purple→pink) */}
                    <linearGradient id="gradVioletMaster" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                      <stop offset="60%" stopColor="#a855f7" stopOpacity={0.15} />
                      <stop offset="95%" stopColor="#ec4899" stopOpacity={0.0} />
                    </linearGradient>

                    {/* Gradientes específicos para cada métrica */}
                    <linearGradient id="grad_total_leads" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="grad_taxa_conversao" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="grad_valor_negociacao" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="grad_ticket_medio" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="grad_tempo_medio" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="grad_matriculados" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ec4899" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#ec4899" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" opacity={0.18} stroke="#8b5cf6" />
                  <XAxis
                    dataKey="date"
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => {
                      if (isOnlyPercent) return `${val}%`
                      if (isCurrencyPresent && val >= 1000) {
                        return `R$ ${(val / 1000).toFixed(0)}k`
                      }
                      if (val >= 1000) return `${(val / 1000).toFixed(0)}k`
                      return String(val)
                    }}
                  />

                  {/* Tooltip rico: data + valores formatados de todas as métricas ativas e contexto */}
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const dataPoint = payload[0].payload
                        return (
                          <div className="rounded-2xl border border-violet-200 dark:border-violet-800 bg-white/95 dark:bg-zinc-900/95 p-3.5 shadow-xl text-xs space-y-2 min-w-[210px] backdrop-blur-xs">
                            <div className="flex items-center justify-between border-b pb-1.5 border-violet-100 dark:border-violet-900/50">
                              <span className="font-extrabold text-foreground flex items-center gap-1.5">
                                <Calendar className="h-3 w-3 text-violet-600" />
                                {dataPoint.fullDate}
                              </span>
                              <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400">
                                Clique p/ fixar
                              </span>
                            </div>

                            <div className="space-y-1.5 pt-0.5">
                              {activeConfigs.map((cfg) => {
                                const val = Number(dataPoint[cfg.key]) || 0
                                return (
                                  <div
                                    key={cfg.key}
                                    className="flex items-center justify-between gap-3 text-[11px]"
                                  >
                                    <span className="flex items-center gap-1.5 text-muted-foreground font-semibold">
                                      <span
                                        className="h-2 w-2 rounded-full"
                                        style={{ backgroundColor: cfg.color }}
                                      />
                                      {cfg.shortLabel}:
                                    </span>
                                    <strong className="text-foreground font-black">
                                      {cfg.format(val)}
                                    </strong>
                                  </div>
                                )
                              })}
                            </div>

                            <div className="pt-1.5 border-t border-muted/30 text-[10px] text-muted-foreground flex items-center justify-between">
                              <span>Pipeline ativo:</span>
                              <span className="font-bold text-foreground">
                                {dataPoint.total_leads} leads ({dataPoint.matriculados} matr.)
                              </span>
                            </div>
                          </div>
                        )
                      }
                      return null
                    }}
                  />

                  <Legend
                    verticalAlign="top"
                    align="right"
                    wrapperStyle={{ fontSize: 11, paddingBottom: 10 }}
                  />

                  {/* Renderiza as Áreas selecionadas */}
                  {activeConfigs.map((cfg, idx) => (
                    <Area
                      key={cfg.key}
                      type="monotone"
                      name={cfg.shortLabel}
                      dataKey={cfg.key}
                      stroke={cfg.color}
                      strokeWidth={idx === 0 ? 3 : 2}
                      fillOpacity={1}
                      fill={`url(#${cfg.gradientId})`}
                      dot={{
                        r: 3.5,
                        fill: cfg.color,
                        strokeWidth: 2,
                        stroke: '#ffffff',
                        cursor: 'pointer',
                      }}
                      activeDot={{
                        r: 6,
                        fill: cfg.color,
                        stroke: '#ffffff',
                        strokeWidth: 2,
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </Surface>

        {/* Snapshot do Dia em Detalhe (Ponto Clicável) */}
        {selectedSnapshotDetail && (
          <Surface className="mt-4 p-4 rounded-3xl border-violet-200 dark:border-violet-900/50 bg-gradient-to-br from-violet-50/50 via-white to-purple-50/30 dark:from-violet-950/30 dark:via-card dark:to-purple-950/10">
            <div className="flex items-center justify-between border-b pb-2.5 mb-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
                  <Calendar className="h-4 w-4" />
                </span>
                <div>
                  <h5 className="text-xs font-black text-foreground">
                    Snapshot Detalhado do Dia {selectedSnapshotDetail.snapshot_date}
                  </h5>
                  <p className="text-[10px] text-muted-foreground">
                    Registro consolidado salvo em{' '}
                    {new Date(selectedSnapshotDetail.created).toLocaleString('pt-BR')}
                  </p>
                </div>
              </div>

              <Badge className="bg-violet-600 text-white font-extrabold text-[10px]">
                Ponto Selecionado
              </Badge>
            </div>

            {/* Grid com os 6 valores do snapshot selecionado */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {FUNNEL_METRIC_CONFIGS.map((cfg) => {
                const val = Number(selectedSnapshotDetail[cfg.key]) || 0
                return (
                  <div
                    key={cfg.key}
                    className="p-2.5 rounded-2xl bg-white/80 dark:bg-card/80 border border-violet-100 dark:border-violet-900/30 flex flex-col justify-between"
                  >
                    <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground truncate">
                      {cfg.shortLabel}
                    </span>
                    <strong
                      className="text-xs font-black text-foreground mt-1"
                      style={{ color: cfg.color }}
                    >
                      {cfg.format(val)}
                    </strong>
                  </div>
                )
              })}
            </div>

            {/* Distribuição por Canais / Origens se houver salvo no snapshot */}
            {selectedSnapshotDetail.leads_por_origem &&
              selectedSnapshotDetail.leads_por_origem.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-violet-100 dark:border-violet-900/30">
                  <span className="text-[10px] font-bold text-muted-foreground block mb-1.5">
                    Origem dos Leads no Dia:
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {selectedSnapshotDetail.leads_por_origem.map((item) => (
                      <span
                        key={item.canal}
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-lg bg-violet-100/70 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
                      >
                        {item.canal}: {item.count}{' '}
                        <small className="opacity-70">({item.percent}%)</small>
                      </span>
                    ))}
                  </div>
                </div>
              )}
          </Surface>
        )}

        {/* Tabela Resumo Recente com Pontos Clicáveis */}
        {snapshots.length > 0 && (
          <div className="mt-4 border rounded-2xl p-3 bg-muted/20">
            <h5 className="text-xs font-black text-foreground mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-violet-600" />
                Histórico de Snapshots Diários (clique em uma linha para inspecionar)
              </span>
              <span className="text-[10px] text-muted-foreground font-semibold">
                Exibindo últimos {Math.min(10, snapshots.length)} registros
              </span>
            </h5>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b text-muted-foreground font-black">
                    <th className="py-1.5 px-2">Data</th>
                    <th className="py-1.5 px-2">Total Leads</th>
                    <th className="py-1.5 px-2">Conversão</th>
                    <th className="py-1.5 px-2">Em Negociação</th>
                    <th className="py-1.5 px-2">Ticket Médio</th>
                    <th className="py-1.5 px-2">Tempo Médio</th>
                    <th className="py-1.5 px-2">Matriculados</th>
                    <th className="py-1.5 px-2 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-muted/40 font-semibold">
                  {snapshots
                    .slice(-10)
                    .reverse()
                    .map((s) => {
                      const isCurrentSelected = selectedSnapshotDetail?.id === s.id
                      return (
                        <tr
                          key={s.id}
                          onClick={() => setSelectedSnapshotDetail(s)}
                          className={cn(
                            'cursor-pointer transition-colors',
                            isCurrentSelected
                              ? 'bg-violet-100/60 dark:bg-violet-950/40 font-bold'
                              : 'hover:bg-muted/40',
                          )}
                        >
                          <td className="py-1.5 px-2 font-black text-foreground flex items-center gap-1.5">
                            {isCurrentSelected && (
                              <span className="h-1.5 w-1.5 rounded-full bg-violet-600" />
                            )}
                            {s.snapshot_date}
                          </td>
                          <td className="py-1.5 px-2">{s.total_leads}</td>
                          <td className="py-1.5 px-2 text-emerald-600 font-bold">
                            {s.taxa_conversao.toFixed(1)}%
                          </td>
                          <td className="py-1.5 px-2 text-amber-600">
                            R$ {s.valor_em_negociacao.toLocaleString('pt-BR')}
                          </td>
                          <td className="py-1.5 px-2 text-indigo-600">
                            R$ {s.ticket_medio.toLocaleString('pt-BR')}
                          </td>
                          <td className="py-1.5 px-2">{s.tempo_medio_dias.toFixed(1)}d</td>
                          <td className="py-1.5 px-2 font-bold text-pink-600">{s.matriculados}</td>
                          <td className="py-1.5 px-2 text-right">
                            <span className="text-[10px] text-violet-600 font-bold hover:underline">
                              {isCurrentSelected ? 'Selecionado' : 'Detalhar'}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
