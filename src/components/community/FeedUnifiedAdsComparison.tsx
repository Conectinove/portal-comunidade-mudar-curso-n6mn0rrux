import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Layers,
  Sparkles,
  MousePointerClick,
  Eye,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Info,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  RefreshCw,
} from 'lucide-react'
import {
  fetchUnifiedAdsComparison,
  type UnifiedAdsPlatformMetric,
} from '@/services/multiPlatformAdsService'
import { formatCompactNumber, formatPercent } from '@/utils/analyticsFormatters'
import type { FeedMetricKey } from './FeedMetricFilterSelector'

interface FeedUnifiedAdsComparisonProps {
  days: number
  dateLabel: string
  visibleMetrics?: FeedMetricKey[]
}

type PeriodPreset = 'previous_equal' | 'last_7_vs_prev' | 'last_30_vs_prev' | 'custom'

export const FeedUnifiedAdsComparison: React.FC<FeedUnifiedAdsComparisonProps> = ({
  days,
  dateLabel,
  visibleMetrics,
}) => {
  const [loading, setLoading] = useState(true)
  const [currentResult, setCurrentResult] = useState<UnifiedAdsPlatformMetric[] | null>(null)
  const [previousResult, setPreviousResult] = useState<UnifiedAdsPlatformMetric[] | null>(null)

  // Comparação por período
  const [compareEnabled, setCompareEnabled] = useState(true)
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('previous_equal')

  const loadData = async () => {
    setLoading(true)
    try {
      // 1. Carrega período principal (A)
      const resA = await fetchUnifiedAdsComparison(days)
      setCurrentResult(resA)

      // 2. Carrega período de comparação (B)
      // Multiplicamos os dias por 2 para obter a base retroativa correspondente
      const compDays =
        periodPreset === 'last_7_vs_prev' ? 7 : periodPreset === 'last_30_vs_prev' ? 30 : days
      const resB = await fetchUnifiedAdsComparison(compDays * 2)
      setPreviousResult(resB)
    } catch (err) {
      console.error('[FeedUnifiedAdsComparison] Erro ao carregar anúncios:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [days, periodPreset])

  // Metadados visuais de cada plataforma
  const getPlatformMeta = (key: string) => {
    switch (key) {
      case 'google':
        return {
          iconLabel: 'G',
          badgeColor:
            'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
        }
      case 'meta':
        return {
          iconLabel: 'M',
          badgeColor:
            'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300',
        }
      case 'tiktok':
        return {
          iconLabel: 'TT',
          badgeColor:
            'border-pink-200 bg-pink-50 text-pink-700 dark:border-pink-800 dark:bg-pink-950/60 dark:text-pink-300',
        }
      case 'linkedin':
        return {
          iconLabel: 'in',
          badgeColor:
            'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
        }
      case 'pinterest':
        return {
          iconLabel: 'P',
          badgeColor:
            'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
        }
      case 'x':
        return {
          iconLabel: 'X',
          badgeColor:
            'border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200',
        }
      default:
        return {
          iconLabel: 'AD',
          badgeColor:
            'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
        }
    }
  }

  // Cálculo da variação percentual para cada plataforma
  const comparisonRows = useMemo(() => {
    if (!currentResult) return []

    const prevMap = new Map((previousResult || []).map((p) => [p.platformKey, p]))

    return currentResult.map((p) => {
      const prev = prevMap.get(p.platformKey)

      // Estimativa do período anterior puro: total de 2x dias menos período atual
      const prevClicks = Math.max(0, (prev?.clicks || 0) - p.clicks)
      const prevImpr = Math.max(0, (prev?.impressions || 0) - p.impressions)
      const prevConv = Math.max(0, (prev?.conversions || 0) - p.conversions)
      const prevCvr = prevClicks > 0 ? (prevConv / prevClicks) * 100 : 0

      // Variações percentuais
      const calcPctChange = (curVal: number, oldVal: number): number => {
        if (oldVal === 0 && curVal === 0) return 0
        if (oldVal === 0) return 100
        return Math.round(((curVal - oldVal) / oldVal) * 100)
      }

      const clickGrowthPct = calcPctChange(p.clicks, prevClicks)
      const convGrowthPct = calcPctChange(p.conversions, prevConv)
      const cvrDiff = Math.round((p.conversionRate - prevCvr) * 10) / 10
      const meta = getPlatformMeta(p.platformKey)

      return {
        platform: p.platformName,
        platformKey: p.platformKey,
        badgeColor: meta.badgeColor,
        iconLabel: meta.iconLabel,
        status: p.isConfigured ? 'active' : 'sem_dados',
        current: {
          impressions: p.impressions,
          clicks: p.clicks,
          conversions: p.conversions,
          ctr: p.ctr,
          conversionRate: p.conversionRate,
        },
        previous: {
          impressions: prevImpr,
          clicks: prevClicks,
          conversions: prevConv,
          conversionRate: Math.round(prevCvr * 10) / 10,
        },
        growth: {
          clicksPct: clickGrowthPct,
          conversionsPct: convGrowthPct,
          cvrDiff,
        },
      }
    })
  }, [currentResult, previousResult])

  // Plataforma com a melhor evolução (maior crescimento de conversões ou cliques)
  const bestEvolution = useMemo(() => {
    if (comparisonRows.length === 0) return null
    let best = comparisonRows[0]
    let maxConvGrowth = -Infinity

    for (const row of comparisonRows) {
      if (row.growth.conversionsPct > maxConvGrowth) {
        maxConvGrowth = row.growth.conversionsPct
        best = row
      } else if (
        row.growth.conversionsPct === maxConvGrowth &&
        row.growth.clicksPct > best.growth.clicksPct
      ) {
        best = row
      }
    }

    return best
  }, [comparisonRows])

  const totalsA = useMemo(() => {
    if (!currentResult || currentResult.length === 0) {
      return {
        impressions: 0,
        clicks: 0,
        conversions: 0,
        ctr: 0,
        conversionRate: 0,
      }
    }

    const totalImpressions = currentResult.reduce((acc, p) => acc + (p.impressions || 0), 0)
    const totalClicks = currentResult.reduce((acc, p) => acc + (p.clicks || 0), 0)
    const totalConversions = currentResult.reduce((acc, p) => acc + (p.conversions || 0), 0)
    const totalCtr =
      totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0
    const totalConvRate =
      totalClicks > 0 ? Number(((totalConversions / totalClicks) * 100).toFixed(2)) : 0

    return {
      impressions: totalImpressions,
      clicks: totalClicks,
      conversions: totalConversions,
      ctr: totalCtr,
      conversionRate: totalConvRate,
    }
  }, [currentResult])

  return (
    <Card className="rounded-3xl border border-violet-200/90 bg-white/95 shadow-sm dark:border-violet-900/40 dark:bg-card/90">
      <CardHeader className="p-5 pb-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-black text-foreground">
                  Campanhas & Anúncios · Comparação por Período
                </CardTitle>
                <Badge
                  variant="outline"
                  className="rounded-full border-violet-300 bg-violet-50 text-[10px] font-black text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300"
                >
                  6 Plataformas
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Google Ads, Meta (Facebook/IG), TikTok, LinkedIn, Pinterest e X ({dateLabel})
              </p>
            </div>
          </div>

          {/* Seletor de Períodos e Ações */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-muted/60 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setPeriodPreset('previous_equal')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition ${
                  periodPreset === 'previous_equal'
                    ? 'bg-white dark:bg-zinc-800 text-violet-700 dark:text-violet-300 shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                vs Período Anterior
              </button>
              <button
                type="button"
                onClick={() => setPeriodPreset('last_7_vs_prev')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition ${
                  periodPreset === 'last_7_vs_prev'
                    ? 'bg-white dark:bg-zinc-800 text-violet-700 dark:text-violet-300 shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                7d vs 7d ant.
              </button>
              <button
                type="button"
                onClick={() => setPeriodPreset('last_30_vs_prev')}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition ${
                  periodPreset === 'last_30_vs_prev'
                    ? 'bg-white dark:bg-zinc-800 text-violet-700 dark:text-violet-300 shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                30d vs 30d ant.
              </button>
            </div>

            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-lg"
              onClick={loadData}
              disabled={loading}
              title="Recarregar dados"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-0 space-y-4">
        {/* Banner com Totais e Destaque da Melhor Evolução */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-2xl bg-gradient-to-r from-violet-50/80 via-indigo-50/50 to-pink-50/80 p-3.5 border border-violet-100 dark:from-violet-950/20 dark:via-indigo-950/20 dark:to-pink-950/20 dark:border-violet-900/40">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Eye className="h-3 w-3 text-violet-600" /> Impressões
            </span>
            <div className="text-xl font-black text-foreground">
              {loading ? '—' : formatCompactNumber(totalsA.impressions)}
            </div>
            <span className="text-[10px] text-muted-foreground">Período A: {dateLabel}</span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <MousePointerClick className="h-3 w-3 text-indigo-600" /> Cliques
            </span>
            <div className="text-xl font-black text-foreground">
              {loading ? '—' : formatCompactNumber(totalsA.clicks)}
            </div>
            <span className="text-[10px] text-muted-foreground">Volume de tráfego</span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Conversões
            </span>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
              {loading ? '—' : formatCompactNumber(totalsA.conversions)}
            </div>
            <span className="text-[10px] text-muted-foreground">Leads & Matrículas</span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-amber-600" /> CVR Médio
            </span>
            <div className="text-xl font-black text-violet-700 dark:text-violet-300">
              {loading ? '—' : formatPercent(totalsA.conversionRate)}
            </div>
            <span className="text-[10px] text-muted-foreground">Taxa de conversão</span>
          </div>
        </div>

        {/* Destaque da Melhor Evolução */}
        {bestEvolution && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20 text-xs">
            <div className="flex items-center gap-2">
              <div className="p-1 rounded-md bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <span className="font-black text-emerald-900 dark:text-emerald-200">
                  Melhor Evolução: {bestEvolution.platform}
                </span>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                  Crescimento de{' '}
                  <strong>
                    {bestEvolution.growth.conversionsPct >= 0 ? '+' : ''}
                    {bestEvolution.growth.conversionsPct}%
                  </strong>{' '}
                  em conversões e{' '}
                  <strong>
                    {bestEvolution.growth.clicksPct >= 0 ? '+' : ''}
                    {bestEvolution.growth.clicksPct}%
                  </strong>{' '}
                  em cliques comparado ao período anterior.
                </p>
              </div>
            </div>
            <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px]">
              Destaque
            </Badge>
          </div>
        )}

        {/* Grid Comparativo Lado a Lado com Variação Percentual */}
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {comparisonRows.map((row) => {
            const isBest = bestEvolution?.platform === row.platform
            const isPositiveConv = row.growth.conversionsPct > 0
            const isNegativeConv = row.growth.conversionsPct < 0

            return (
              <div
                key={row.platform}
                className={`relative rounded-2xl border p-4 transition-all ${
                  isBest
                    ? 'border-emerald-300 bg-gradient-to-b from-emerald-50/30 to-white shadow-sm dark:border-emerald-800 dark:from-emerald-950/20 dark:to-card'
                    : 'border-violet-100/90 bg-white shadow-xs dark:border-violet-900/40 dark:bg-card'
                }`}
              >
                {isBest && (
                  <div className="absolute -top-2.5 right-3">
                    <Badge className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-black text-[9px] px-2 py-0.5 shadow-xs flex items-center gap-1">
                      <Sparkles className="h-2.5 w-2.5 text-amber-300" /> Líder de Evolução
                    </Badge>
                  </div>
                )}

                <div className="flex items-center justify-between pb-3 border-b border-violet-100 dark:border-violet-900/30">
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-muted flex items-center justify-center text-xs font-black">
                      {row.iconLabel}
                    </span>
                    <strong className="text-sm font-black text-foreground">{row.platform}</strong>
                  </div>
                  <Badge variant="outline" className={`text-[10px] font-bold ${row.badgeColor}`}>
                    {row.status === 'active' ? 'Ativo' : 'Aguardando IDs'}
                  </Badge>
                </div>

                {/* Métricas do Período Atual vs Anterior */}
                <div className="mt-3.5 space-y-2.5">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-lg bg-muted/30">
                      <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
                        Período Atual
                      </span>
                      <div className="text-sm font-black text-foreground mt-0.5">
                        {loading ? '—' : row.current.clicks.toLocaleString('pt-BR')} cliques
                      </div>
                      <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                        {loading ? '—' : row.current.conversions.toLocaleString('pt-BR')} conv.
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-muted/15 border border-dashed border-border/40">
                      <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
                        Período Anterior
                      </span>
                      <div className="text-sm font-semibold text-muted-foreground mt-0.5">
                        {loading ? '—' : row.previous.clicks.toLocaleString('pt-BR')} cliques
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {loading ? '—' : row.previous.conversions.toLocaleString('pt-BR')} conv.
                      </div>
                    </div>
                  </div>

                  {/* Variações Percentuais */}
                  <div className="pt-2 border-t border-violet-50 dark:border-violet-950 flex items-center justify-between text-xs">
                    <span className="text-muted-foreground font-medium">Evolução Conversões:</span>
                    <span
                      className={`font-black flex items-center gap-0.5 ${
                        isPositiveConv
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isNegativeConv
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {isPositiveConv ? (
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      ) : isNegativeConv ? (
                        <ArrowDownRight className="h-3.5 w-3.5" />
                      ) : (
                        <Minus className="h-3 w-3" />
                      )}
                      {row.growth.conversionsPct >= 0 ? '+' : ''}
                      {row.growth.conversionsPct}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground font-medium">Evolução Cliques:</span>
                    <span
                      className={`font-bold flex items-center gap-0.5 ${
                        row.growth.clicksPct > 0
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : row.growth.clicksPct < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-muted-foreground'
                      }`}
                    >
                      {row.growth.clicksPct >= 0 ? '+' : ''}
                      {row.growth.clicksPct}%
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-violet-50 dark:border-violet-950">
                    <span className="text-muted-foreground font-medium">CVR Atual:</span>
                    <span className="font-black text-violet-700 dark:text-violet-300">
                      {loading ? '—' : `${row.current.conversionRate}%`}
                    </span>
                  </div>
                </div>

                {row.status === 'sem_dados' && (
                  <div className="mt-3 rounded-xl bg-muted/40 p-2 text-[10px] text-muted-foreground flex items-center gap-1.5">
                    <Info className="h-3 w-3 shrink-0" />
                    Configure as chaves e labels de rastreio em Admin &gt; Marketing &gt; Anúncios.
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
