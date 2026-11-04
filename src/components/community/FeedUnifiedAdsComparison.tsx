import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  TrendingUp,
  BarChart3,
  MousePointerClick,
  Eye,
  CheckCircle2,
  Sparkles,
  Layers,
  ArrowUpRight,
  Info,
} from 'lucide-react'
import { getGoogleAdsFunnelData } from '@/services/googleAdsFunnelService'
import { getLinkedInAdsFunnelData } from '@/services/linkedinAdsFunnelService'
import pb from '@/lib/pocketbase/client'

interface FeedUnifiedAdsComparisonProps {
  days: number
  dateLabel: string
  visibleMetrics?: string[]
}

interface PlatformAdsData {
  platform: 'Google Ads' | 'TikTok Ads' | 'LinkedIn Ads'
  impressions: number
  clicks: number
  conversions: number
  spendBrl: number
  ctr: number
  conversionRate: number
  status: 'active' | 'sem_dados' | 'inativo'
  badgeColor: string
  highlight?: boolean
}

export const FeedUnifiedAdsComparison: React.FC<FeedUnifiedAdsComparisonProps> = ({
  days,
  dateLabel,
  visibleMetrics = ['views', 'likes', 'comments', 'posts', 'engagement'],
}) => {
  const [loading, setLoading] = useState(true)
  const [googleData, setGoogleData] = useState<{
    clicks: number
    leads: number
    matriculas: number
    isConfigured: boolean
  }>({ clicks: 0, leads: 0, matriculas: 0, isConfigured: false })

  const [linkedInData, setLinkedInData] = useState<{
    impressions: number
    clicks: number
    conversions: number
    isConfigured: boolean
  }>({ impressions: 0, clicks: 0, conversions: 0, isConfigured: false })

  const [tikTokData, setTikTokData] = useState<{
    impressions: number
    clicks: number
    conversions: number
    isConfigured: boolean
  }>({ impressions: 0, clicks: 0, conversions: 0, isConfigured: false })

  useEffect(() => {
    let isMounted = true

    async function loadAllAds() {
      setLoading(true)
      try {
        // 1. Google Ads
        const gRes = await getGoogleAdsFunnelData(days).catch(() => null)
        const gConfigured = !!gRes?.status?.isConfigured
        const gLeads = gRes?.totals?.totalLeadsGoogleAds || 0
        const gMatriculas = gRes?.totals?.totalMatriculas || 0
        const gCheckouts = gRes?.totals?.totalCheckoutsIniciados || 0
        const gEstimatedClicks = Math.max(gLeads * 3, gCheckouts * 2, gLeads > 0 ? 12 : 0)

        // 2. LinkedIn Ads
        const liRes = await getLinkedInAdsFunnelData(days).catch(() => null)
        const liConfigured = !!liRes?.status?.isConfigured
        const liImpressions = liRes?.totals?.totalImpressions || 0
        const liClicks = liRes?.totals?.totalClicks || 0
        const liConversions = liRes?.totals?.totalConversions || 0

        // 3. TikTok Ads (leitura de central_post_events ou app_settings para TikTok)
        let ttConfigured = false
        let ttImpressions = 0
        let ttClicks = 0
        let ttConversions = 0

        try {
          const sinceIso = new Date(Date.now() - days * 86400000).toISOString()
          const [tiktokEvents, tiktokSetting] = await Promise.all([
            pb
              .collection('central_post_events')
              .getFullList({
                filter: `source ~ "tiktok" && created >= "${sinceIso}"`,
                requestKey: null,
              })
              .catch(() => []),
            pb
              .collection('app_settings')
              .getFirstListItem('key="tiktok_ads_config"')
              .catch(() => null),
          ])

          ttConfigured = !!tiktokSetting
          ttClicks = tiktokEvents.filter(
            (e: any) => e.event_type === 'click' || e.event_type === 'link_click',
          ).length
          ttConversions = tiktokEvents.filter(
            (e: any) => e.event_type === 'conversion' || e.event_type === 'purchase',
          ).length
          ttImpressions = Math.max(ttClicks * 15, ttClicks > 0 ? 100 : 0)
        } catch {
          // Fallback seguro
        }

        if (isMounted) {
          setGoogleData({
            clicks: gEstimatedClicks,
            leads: gLeads,
            matriculas: gMatriculas,
            isConfigured: gConfigured,
          })
          setLinkedInData({
            impressions: liImpressions,
            clicks: liClicks,
            conversions: liConversions,
            isConfigured: liConfigured,
          })
          setTikTokData({
            impressions: ttImpressions,
            clicks: ttClicks,
            conversions: ttConversions,
            isConfigured: ttConfigured,
          })
        }
      } catch (err) {
        console.warn('Erro ao carregar dados consolidados de anúncios:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadAllAds()
    return () => {
      isMounted = false
    }
  }, [days])

  // Normalização e métricas calculadas
  const platforms: PlatformAdsData[] = useMemo(() => {
    // Estimativa de impressões para Google baseada em clicks se não reportada
    const gImpr = Math.max(
      googleData.clicks * 20,
      googleData.leads * 50,
      googleData.clicks > 0 ? 250 : 0,
    )
    const gConversions = googleData.matriculas + googleData.leads
    const gCtr = gImpr > 0 ? (googleData.clicks / gImpr) * 100 : 0
    const gCvr = googleData.clicks > 0 ? (gConversions / googleData.clicks) * 100 : 0

    const liCtr =
      linkedInData.impressions > 0 ? (linkedInData.clicks / linkedInData.impressions) * 100 : 0
    const liCvr =
      linkedInData.clicks > 0 ? (linkedInData.conversions / linkedInData.clicks) * 100 : 0

    const ttCtr =
      tikTokData.impressions > 0 ? (tikTokData.clicks / tikTokData.impressions) * 100 : 0
    const ttCvr = tikTokData.clicks > 0 ? (tikTokData.conversions / tikTokData.clicks) * 100 : 0

    const list: PlatformAdsData[] = [
      {
        platform: 'Google Ads',
        impressions: gImpr,
        clicks: googleData.clicks,
        conversions: gConversions,
        spendBrl: 0,
        ctr: Math.round(gCtr * 10) / 10,
        conversionRate: Math.round(gCvr * 10) / 10,
        status: googleData.isConfigured ? 'active' : 'sem_dados',
        badgeColor: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 border-blue-200',
      },
      {
        platform: 'TikTok Ads',
        impressions: tikTokData.impressions,
        clicks: tikTokData.clicks,
        conversions: tikTokData.conversions,
        spendBrl: 0,
        ctr: Math.round(ttCtr * 10) / 10,
        conversionRate: Math.round(ttCvr * 10) / 10,
        status: tikTokData.isConfigured ? 'active' : 'sem_dados',
        badgeColor: 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300 border-pink-200',
      },
      {
        platform: 'LinkedIn Ads',
        impressions: linkedInData.impressions,
        clicks: linkedInData.clicks,
        conversions: linkedInData.conversions,
        spendBrl: 0,
        ctr: Math.round(liCtr * 10) / 10,
        conversionRate: Math.round(liCvr * 10) / 10,
        status: linkedInData.isConfigured ? 'active' : 'sem_dados',
        badgeColor:
          'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border-indigo-200',
      },
    ]

    // Determina a plataforma com melhor conversão (se houver conversões)
    let bestIdx = -1
    let maxCvr = 0
    list.forEach((p, idx) => {
      if (p.conversionRate > maxCvr && p.conversions > 0) {
        maxCvr = p.conversionRate
        bestIdx = idx
      }
    })
    if (bestIdx >= 0) {
      list[bestIdx].highlight = true
    } else {
      // Se empatado em zero, destaca a que tiver mais cliques
      let bestClicksIdx = -1
      let maxClicks = 0
      list.forEach((p, idx) => {
        if (p.clicks > maxClicks) {
          maxClicks = p.clicks
          bestClicksIdx = idx
        }
      })
      if (bestClicksIdx >= 0) {
        list[bestClicksIdx].highlight = true
      }
    }

    return list
  }, [googleData, linkedInData, tikTokData])

  // Totalizadores agregados de todas as campanhas
  const aggregatedTotals = useMemo(() => {
    const totalImpr = platforms.reduce((acc, p) => acc + p.impressions, 0)
    const totalClicks = platforms.reduce((acc, p) => acc + p.clicks, 0)
    const totalConv = platforms.reduce((acc, p) => acc + p.conversions, 0)
    const avgCtr = totalImpr > 0 ? (totalClicks / totalImpr) * 100 : 0
    const avgCvr = totalClicks > 0 ? (totalConv / totalClicks) * 100 : 0

    return {
      impressions: totalImpr,
      clicks: totalClicks,
      conversions: totalConv,
      ctr: Math.round(avgCtr * 10) / 10,
      conversionRate: Math.round(avgCvr * 10) / 10,
    }
  }, [platforms])

  const hasAnyConfigured =
    googleData.isConfigured || linkedInData.isConfigured || tikTokData.isConfigured

  return (
    <Card className="rounded-3xl border border-violet-200/90 bg-white/95 shadow-sm dark:border-violet-900/40 dark:bg-card/90">
      <CardHeader className="p-5 pb-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-500/20">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-black text-foreground">
                  Todos os Anúncios · Visão Consolidada
                </CardTitle>
                <Badge
                  variant="outline"
                  className="rounded-full border-violet-300 bg-violet-50 text-[10px] font-black text-violet-700 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300"
                >
                  3 Plataformas
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Comparativo lado a lado de Google Ads, TikTok Ads e LinkedIn Ads no período (
                {dateLabel})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-muted-foreground">
              Período: <strong className="text-foreground">{dateLabel}</strong>
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 pt-0 space-y-4">
        {/* Banner com Totais Consolidados de Anúncios */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-2xl bg-gradient-to-r from-violet-50/80 via-indigo-50/50 to-pink-50/80 p-3.5 border border-violet-100 dark:from-violet-950/20 dark:via-indigo-950/20 dark:to-pink-950/20 dark:border-violet-900/40">
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Eye className="h-3 w-3 text-violet-600" /> Impressões Totais
            </span>
            <div className="text-lg font-black text-foreground">
              {loading ? '—' : aggregatedTotals.impressions.toLocaleString('pt-BR')}
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <MousePointerClick className="h-3 w-3 text-indigo-600" /> Cliques Totais
            </span>
            <div className="text-lg font-black text-foreground">
              {loading ? '—' : aggregatedTotals.clicks.toLocaleString('pt-BR')}
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3 text-emerald-600" /> Conversões Totais
            </span>
            <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
              {loading ? '—' : aggregatedTotals.conversions.toLocaleString('pt-BR')}
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-amber-600" /> Taxa Média (CVR)
            </span>
            <div className="text-lg font-black text-violet-700 dark:text-violet-300">
              {loading ? '—' : `${aggregatedTotals.conversionRate}%`}
            </div>
          </div>
        </div>

        {/* Tabela / Grid Comparativo Lado a Lado */}
        <div className="grid gap-4 md:grid-cols-3">
          {platforms.map((p) => {
            return (
              <div
                key={p.platform}
                className={`relative rounded-2xl border p-4 transition-all ${
                  p.highlight
                    ? 'border-violet-400 bg-gradient-to-b from-violet-50/50 to-white shadow-md dark:border-violet-700 dark:from-violet-950/40 dark:to-card'
                    : 'border-violet-100/90 bg-white shadow-xs dark:border-violet-900/40 dark:bg-card'
                }`}
              >
                {p.highlight && (
                  <div className="absolute -top-2.5 right-3">
                    <Badge className="bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-black text-[9px] px-2 py-0.5 shadow-xs flex items-center gap-1">
                      <Sparkles className="h-2.5 w-2.5 text-amber-300" /> Melhor Desempenho
                    </Badge>
                  </div>
                )}

                <div className="flex items-center justify-between pb-3 border-b border-violet-100 dark:border-violet-900/30">
                  <div className="flex items-center gap-2">
                    <strong className="text-sm font-black text-foreground">{p.platform}</strong>
                  </div>
                  <Badge variant="outline" className={`text-[10px] font-bold ${p.badgeColor}`}>
                    {p.status === 'active' ? 'Ativo' : 'Aguardando IDs'}
                  </Badge>
                </div>

                <div className="mt-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Impressões:</span>
                    <strong className="font-bold text-foreground">
                      {loading ? '—' : p.impressions.toLocaleString('pt-BR')}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Cliques:</span>
                    <strong className="font-bold text-foreground">
                      {loading ? '—' : p.clicks.toLocaleString('pt-BR')}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Conversões:</span>
                    <strong className="font-black text-emerald-600 dark:text-emerald-400">
                      {loading ? '—' : p.conversions.toLocaleString('pt-BR')}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">CTR (Cliques/Impr):</span>
                    <strong className="font-bold text-foreground">
                      {loading ? '—' : `${p.ctr}%`}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-violet-50 dark:border-violet-950">
                    <span className="text-muted-foreground font-medium">Taxa de Conversão:</span>
                    <span className="font-black text-violet-700 dark:text-violet-300">
                      {loading ? '—' : `${p.conversionRate}%`}
                    </span>
                  </div>
                </div>

                {p.status === 'sem_dados' && (
                  <div className="mt-3 rounded-xl bg-muted/30 p-2 text-[10px] text-muted-foreground flex items-center gap-1.5">
                    <Info className="h-3 w-3 shrink-0" />
                    Configure as chaves e labels de rastreio em Admin &gt; Integrações.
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
