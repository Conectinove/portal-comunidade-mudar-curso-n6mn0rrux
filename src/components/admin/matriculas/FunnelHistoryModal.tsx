import React, { useState, useEffect } from 'react'
import {
  LineChart,
  Line,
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
  RefreshCw,
  Users,
  Percent,
  DollarSign,
  Clock,
  Sparkles,
  BarChart3,
  Info,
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

type MetricKey =
  | 'total_leads'
  | 'taxa_conversao'
  | 'valor_em_negociacao'
  | 'ticket_medio'
  | 'tempo_medio_dias'
  | 'matriculados'

interface MetricConfig {
  key: MetricKey
  label: string
  shortLabel: string
  unit: string
  prefix?: string
  color: string
  format: (val: number) => string
}

const METRIC_CONFIGS: MetricConfig[] = [
  {
    key: 'total_leads',
    label: 'Total de Leads no Pipeline',
    shortLabel: 'Total Leads',
    unit: 'leads',
    color: '#8b5cf6', // violet-500
    format: (v) => `${v} leads`,
  },
  {
    key: 'taxa_conversao',
    label: 'Taxa de Conversão Geral',
    shortLabel: 'Taxa Conversão',
    unit: '%',
    color: '#10b981', // emerald-500
    format: (v) => `${v.toFixed(1)}%`,
  },
  {
    key: 'valor_em_negociacao',
    label: 'Valor em Negociação',
    shortLabel: 'Em Negociação',
    unit: 'R$',
    prefix: 'R$ ',
    color: '#f59e0b', // amber-500
    format: (v) => `R$ ${v.toLocaleString('pt-BR')}`,
  },
  {
    key: 'ticket_medio',
    label: 'Ticket Médio das Matrículas',
    shortLabel: 'Ticket Médio',
    unit: 'R$',
    prefix: 'R$ ',
    color: '#6366f1', // indigo-500
    format: (v) => `R$ ${v.toLocaleString('pt-BR')}`,
  },
  {
    key: 'tempo_medio_dias',
    label: 'Tempo Médio no Funil',
    shortLabel: 'Tempo Médio',
    unit: 'dias',
    color: '#3b82f6', // blue-500
    format: (v) => (v < 1 ? `${Math.round(v * 24)}h` : `${v.toFixed(1)} dias`),
  },
  {
    key: 'matriculados',
    label: 'Matrículas Concluídas',
    shortLabel: 'Matriculados',
    unit: 'alunos',
    color: '#ec4899', // pink-500
    format: (v) => `${v} alunos`,
  },
]

export function FunnelHistoryModal({ open, onOpenChange }: FunnelHistoryModalProps) {
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [snapshots, setSnapshots] = useState<FunnelSnapshotRecord[]>([])
  const [selectedMetric, setSelectedMetric] = useState<MetricKey>('taxa_conversao')

  const isAdminMaster = user?.role === 'admin_master' || user?.role === 'admin'

  const loadData = async () => {
    try {
      setLoading(true)
      const data = await listFunnelSnapshots(30)
      setSnapshots(data)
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

  const activeConfig = METRIC_CONFIGS.find((m) => m.key === selectedMetric) || METRIC_CONFIGS[0]

  const chartData = snapshots.map((s) => {
    const rawDate = s.snapshot_date || s.created.slice(0, 10)
    // Formatar dd/mm
    const parts = rawDate.split('-')
    const formattedDate = parts.length === 3 ? `${parts[2]}/${parts[1]}` : rawDate

    return {
      date: formattedDate,
      fullDate: rawDate,
      value: s[selectedMetric] ?? 0,
      total_leads: s.total_leads || 0,
      taxa_conversao: s.taxa_conversao || 0,
      valor_em_negociacao: s.valor_em_negociacao || 0,
      ticket_medio: s.ticket_medio || 0,
      tempo_medio_dias: s.tempo_medio_dias || 0,
      matriculados: s.matriculados || 0,
    }
  })

  // Estatísticas do período
  const latestSnapshot = snapshots[snapshots.length - 1]
  const oldestSnapshot = snapshots[0]
  const currentValue = latestSnapshot ? latestSnapshot[selectedMetric] : 0
  const initialValue = oldestSnapshot ? oldestSnapshot[selectedMetric] : 0
  const diff = Number(currentValue) - Number(initialValue)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[95vw] rounded-3xl border-violet-100 dark:border-violet-900/40 p-6 max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-md">
                <BarChart3 className="h-5 w-5" />
              </span>
              <div>
                <DialogTitle className="text-lg font-black tracking-tight text-foreground flex items-center gap-2">
                  Histórico de Métricas do Funil
                  <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 font-extrabold text-[10px]">
                    Últimos 30 Dias
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Evolução diária consolidada das 6 métricas comerciais registradas automaticamente.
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
                  className="rounded-xl h-9 text-xs font-black bg-violet-600 hover:bg-violet-700 text-white shadow-xs gap-1.5"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {generating ? 'Gerando...' : 'Gerar Snapshot do Dia'}
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        {/* Seletor das 6 Métricas */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {METRIC_CONFIGS.map((metric) => {
            const isSelected = selectedMetric === metric.key
            const latestVal = latestSnapshot ? latestSnapshot[metric.key] : 0

            return (
              <button
                key={metric.key}
                type="button"
                onClick={() => setSelectedMetric(metric.key)}
                className={cn(
                  'p-3 rounded-2xl border text-left transition-all flex flex-col justify-between',
                  isSelected
                    ? 'border-violet-600 bg-violet-50/80 dark:bg-violet-950/50 shadow-xs'
                    : 'border-violet-100/80 dark:border-violet-900/30 bg-white dark:bg-card hover:border-violet-300',
                )}
              >
                <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground truncate">
                  {metric.shortLabel}
                </span>
                <div className="mt-1.5">
                  <strong className="text-sm font-black text-foreground block">
                    {metric.format(Number(latestVal) || 0)}
                  </strong>
                  <span
                    className="text-[9px] font-bold block mt-0.5"
                    style={{ color: metric.color }}
                  >
                    ● Visualizar
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Área do Gráfico */}
        <Surface className="mt-4 p-5 rounded-3xl bg-white/90 dark:bg-card/90 border-violet-100 dark:border-violet-900/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3 mb-4">
            <div>
              <h4 className="text-sm font-black text-foreground flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: activeConfig.color }}
                />
                {activeConfig.label}
              </h4>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {snapshots.length > 0 ? (
                  <>
                    Valor mais recente:{' '}
                    <strong className="text-foreground">
                      {activeConfig.format(Number(currentValue) || 0)}
                    </strong>
                    {snapshots.length > 1 && (
                      <span className="ml-2 font-semibold">
                        (Variação no período:{' '}
                        <span className={diff >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                          {diff >= 0 ? '+' : ''}
                          {activeConfig.format(diff)}
                        </span>
                        )
                      </span>
                    )}
                  </>
                ) : (
                  'Aguardando snapshots diários'
                )}
              </p>
            </div>

            <Badge
              variant="outline"
              className="border-violet-200 dark:border-violet-800 text-[11px] font-bold"
            >
              {snapshots.length} {snapshots.length === 1 ? 'registro' : 'registros'} no histórico
            </Badge>
          </div>

          {snapshots.length === 0 ? (
            <div className="p-8 text-center space-y-3 rounded-2xl border border-dashed border-violet-200/80 dark:border-violet-900/50 bg-violet-50/30 dark:bg-violet-950/20">
              <Info className="h-8 w-8 text-violet-500 mx-auto" />
              <div className="max-w-md mx-auto">
                <h5 className="text-xs font-black text-foreground">
                  O histórico de métricas se completa diariamente
                </h5>
                <p className="text-[11px] text-muted-foreground mt-1">
                  O sistema executa um snapshot automático todas as noites às 00h (ou 03:00 UTC).
                  {isAdminMaster && (
                    <>
                      {' '}
                      Como Admin Master, você pode clicar no botão{' '}
                      <strong>"Gerar Snapshot do Dia"</strong> acima para criar o registro de teste
                      agora.
                    </>
                  )}
                </p>
              </div>
            </div>
          ) : (
            <div className="h-72 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} stroke="#8b5cf6" />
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
                      if (activeConfig.unit === '%') return `${val}%`
                      if (activeConfig.unit === 'R$') {
                        if (val >= 1000) return `R$ ${(val / 1000).toFixed(0)}k`
                        return `R$ ${val}`
                      }
                      return String(val)
                    }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const dataPoint = payload[0].payload
                        return (
                          <div className="rounded-2xl border border-violet-100 bg-white/95 p-3 shadow-lg dark:border-zinc-800 dark:bg-zinc-900/95 text-xs space-y-1">
                            <span className="font-bold text-muted-foreground block text-[10px]">
                              Data: {dataPoint.fullDate}
                            </span>
                            <div className="flex items-center gap-1.5 font-black text-foreground text-sm">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: activeConfig.color }}
                              />
                              {activeConfig.format(Number(dataPoint.value))}
                            </div>
                            <span className="text-[10px] text-muted-foreground block">
                              Total de leads no dia: {dataPoint.total_leads}
                            </span>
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
                  <Line
                    type="monotone"
                    name={activeConfig.shortLabel}
                    dataKey="value"
                    stroke={activeConfig.color}
                    strokeWidth={3}
                    dot={{ r: 4, fill: activeConfig.color, strokeWidth: 2, stroke: '#ffffff' }}
                    activeDot={{ r: 6, fill: activeConfig.color }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Surface>

        {/* Tabela Resumo Recente */}
        {snapshots.length > 0 && (
          <div className="mt-4 border rounded-2xl p-3 bg-muted/20">
            <h5 className="text-xs font-black text-foreground mb-2 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-violet-600" />
              Últimos Registros Salvos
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
                  </tr>
                </thead>
                <tbody className="divide-y divide-muted/40 font-semibold">
                  {snapshots
                    .slice(-7)
                    .reverse()
                    .map((s) => (
                      <tr key={s.id} className="hover:bg-muted/40 transition">
                        <td className="py-1.5 px-2 font-black text-foreground">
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
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
