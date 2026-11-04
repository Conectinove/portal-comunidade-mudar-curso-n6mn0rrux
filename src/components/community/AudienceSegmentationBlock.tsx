import React, { useState, useEffect } from 'react'
import {
  Users,
  Layers,
  Activity,
  Filter,
  TrendingUp,
  DollarSign,
  Sparkles,
  RefreshCw,
  Send,
  HelpCircle,
  CheckCircle2,
  PieChart,
  ArrowRight,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import {
  fetchAudienceSegmentation,
  dispatchAudienceSegmentToCrm,
  SegmentationDimension,
  SegmentItem,
  SegmentationOverview,
} from '@/services/audienceSegmentationService'
import {
  formatCurrency,
  formatPercent,
  formatCompactNumber,
  formatNumber,
} from '@/utils/analyticsFormatters'
import { useToast } from '@/hooks/use-toast'

interface AudienceSegmentationBlockProps {
  days?: number
  selectedSegmentId?: string | null
  onSelectSegment?: (segment: SegmentItem | null) => void
}

export const AudienceSegmentationBlock: React.FC<AudienceSegmentationBlockProps> = ({
  days = 30,
  selectedSegmentId: externalSelectedId,
  onSelectSegment,
}) => {
  const { toast } = useToast()
  const [dimension, setDimension] = useState<SegmentationDimension>('track')
  const [data, setData] = useState<SegmentationOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null)
  const [syncingCrmId, setSyncingCrmId] = useState<string | null>(null)

  const activeSelectedId =
    externalSelectedId !== undefined ? externalSelectedId : internalSelectedId

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await fetchAudienceSegmentation({ days, dimension })
      setData(res)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [days, dimension])

  const handleSelect = (seg: SegmentItem) => {
    const nextId = activeSelectedId === seg.id ? null : seg.id
    setInternalSelectedId(nextId)
    if (onSelectSegment) {
      onSelectSegment(nextId ? seg : null)
    }
  }

  const handleSyncToCrm = async (e: React.MouseEvent, seg: SegmentItem) => {
    e.stopPropagation()
    setSyncingCrmId(seg.id)
    try {
      const res = await dispatchAudienceSegmentToCrm(seg)
      if (res.success && res.dispatched > 0) {
        toast({
          title: 'Segmento enviado ao CRM',
          description: `Disparado evento de qualificação para o segmento "${seg.name}" (${res.dispatched} endpoint(s)).`,
        })
      } else {
        toast({
          title: 'Registrado localmente',
          description: `Segmento "${seg.name}" formatado. Verifique os toggles ativos em Admin > Integrações > CRM.`,
        })
      }
    } catch {
      toast({
        title: 'Erro ao enviar',
        description: 'Não foi possível sincronizar o segmento ao CRM.',
        variant: 'destructive',
      })
    } finally {
      setSyncingCrmId(null)
    }
  }

  const dimensionTabs: { id: SegmentationDimension; label: string; icon: React.ElementType }[] = [
    { id: 'track', label: 'Por Trilha / Curso', icon: Layers },
    { id: 'engagement', label: 'Engajamento', icon: Activity },
    { id: 'funnel', label: 'Estágio do Funil', icon: TrendingUp },
    { id: 'acquisition', label: 'Origem de Aquisição', icon: PieChart },
  ]

  return (
    <Card className="border-border/60 shadow-xs bg-card/60 backdrop-blur-xs">
      <CardHeader className="pb-3 border-b border-border/40">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <Users className="h-4 w-4" />
              </div>
              <CardTitle className="text-base font-bold text-foreground">
                Segmentação de Público & Audiência
              </CardTitle>
              <Badge
                variant="outline"
                className="text-[11px] font-semibold border-indigo-300 text-indigo-700 dark:text-indigo-300"
              >
                Dados Reais
              </Badge>
              {activeSelectedId && (
                <Badge
                  variant="secondary"
                  className="text-[10px] font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200"
                >
                  Filtro Ativo
                </Badge>
              )}
            </div>
            <CardDescription className="text-xs">
              Mapeamento de membros por afinidade, engajamento e funil. Clique em um segmento para
              destacar e filtrar.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {activeSelectedId && (
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => {
                  setInternalSelectedId(null)
                  if (onSelectSegment) onSelectSegment(null)
                }}
              >
                Limpar Filtro
              </Button>
            )}
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              onClick={loadData}
              disabled={loading}
              title="Recarregar segmentação"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Abas de Dimensão */}
        <div className="flex items-center gap-1.5 pt-3 overflow-x-auto no-scrollbar">
          {dimensionTabs.map((tab) => {
            const Icon = tab.icon
            const isActive = dimension === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setDimension(tab.id)
                  setInternalSelectedId(null)
                  if (onSelectSegment) onSelectSegment(null)
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors shrink-0 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* Resumo Consolidado com Hierarquia Visual Clara */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-lg bg-muted/40 border border-border/40 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider block">
                Total de Membros
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-foreground">
                  {formatCompactNumber(data.totalAudience)}
                </span>
                <span className="text-[11px] text-muted-foreground">usuários</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-muted/40 border border-border/40 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider block">
                Média Engajamento
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                  {formatPercent(data.avgEngagement)}
                </span>
                <span className="text-[11px] text-muted-foreground">score</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-muted/40 border border-border/40 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider block">
                Conversões
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                  {formatNumber(data.totalConversions)}
                </span>
                <span className="text-[11px] text-muted-foreground">ações</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-muted/40 border border-border/40 space-y-1">
              <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider block">
                Receita Estimada
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                  {formatCurrency(data.totalRevenue)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Lista de Segmentos */}
        <div className="space-y-2.5">
          {loading ? (
            <div className="py-8 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
              <RefreshCw className="h-5 w-5 animate-spin text-indigo-500" />
              <span>Calculando segmentação da base real...</span>
            </div>
          ) : !data || data.segments.length === 0 ? (
            <div className="py-6 text-center text-xs text-muted-foreground">
              Nenhum dado encontrado para a dimensão selecionada.
            </div>
          ) : (
            data.segments.map((seg) => {
              const isSelected = activeSelectedId === seg.id
              const pctOfTotal =
                data.totalAudience > 0
                  ? Math.round((seg.membersCount / data.totalAudience) * 100)
                  : 0

              return (
                <div
                  key={seg.id}
                  onClick={() => handleSelect(seg)}
                  className={`group relative p-3.5 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/30 shadow-md ring-2 ring-indigo-500/30'
                      : 'border-border/60 bg-card hover:bg-muted/30 hover:border-border'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    {/* Lado Esquerdo: Identificação do Segmento */}
                    <div className="space-y-1 max-w-md">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground flex items-center gap-1.5">
                          {seg.name}
                        </span>
                        {isSelected && (
                          <Badge className="text-[10px] font-bold bg-indigo-600 text-white hover:bg-indigo-600">
                            Selecionado
                          </Badge>
                        )}
                        {seg.subLabel && (
                          <span className="text-[10px] text-muted-foreground">
                            • {seg.subLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {seg.description}
                      </p>
                    </div>

                    {/* Lado Direito: Métricas Principais & Ações */}
                    <div className="flex items-center gap-3 sm:gap-4 shrink-0 flex-wrap justify-between sm:justify-end">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] text-muted-foreground block font-semibold uppercase">
                          Membros
                        </span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-sm font-black text-foreground">
                            {formatNumber(seg.membersCount)}
                          </span>
                          <span className="text-[10px] text-muted-foreground">({pctOfTotal}%)</span>
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="text-[10px] text-muted-foreground block font-semibold uppercase">
                          Engajamento
                        </span>
                        <span className="text-sm font-black text-indigo-600 dark:text-indigo-400">
                          {formatPercent(seg.engagementScore)}
                        </span>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="text-[10px] text-muted-foreground block font-semibold uppercase">
                          Conversões
                        </span>
                        <div className="flex items-baseline gap-1">
                          <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                            {formatNumber(seg.conversionsCount)}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            ({formatCurrency(seg.conversionValue)})
                          </span>
                        </div>
                      </div>

                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 px-2.5 text-xs gap-1 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950"
                              disabled={syncingCrmId === seg.id}
                              onClick={(e) => handleSyncToCrm(e, seg)}
                            >
                              <Send
                                className={`h-3 w-3 ${syncingCrmId === seg.id ? 'animate-spin' : ''}`}
                              />
                              <span className="hidden sm:inline">Enviar CRM</span>
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="text-xs max-w-xs">
                            Dispara evento de lead qualificado com a dimensão "{seg.name}" para os
                            webhooks CRM ativos.
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                  </div>

                  {/* Barra Visual de Proporção & Engajamento */}
                  <div className="mt-2.5 pt-2 border-t border-border/30 flex items-center gap-3">
                    <div className="flex-1 h-2 bg-muted/60 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${seg.color} transition-all duration-500`}
                        style={{ width: `${Math.max(8, pctOfTotal)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-muted-foreground shrink-0">
                      Score: {seg.engagementScore}/100
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </CardContent>
    </Card>
  )
}
