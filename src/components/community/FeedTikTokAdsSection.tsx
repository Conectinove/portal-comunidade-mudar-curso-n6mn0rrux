import React, { useEffect, useState } from 'react'
import {
  Video,
  ExternalLink,
  HelpCircle,
  Eye,
  MousePointerClick,
  Users,
  CreditCard,
  GraduationCap,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { getTikTokAdsFunnelData, TikTokAdsFunnelSummary } from '@/services/tiktokAdsFunnelService'

interface FeedTikTokAdsSectionProps {
  days?: number
}

export const FeedTikTokAdsSection: React.FC<FeedTikTokAdsSectionProps> = ({ days = 30 }) => {
  const [data, setData] = useState<TikTokAdsFunnelSummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let isMounted = true
    setLoading(true)
    getTikTokAdsFunnelData(days)
      .then((res) => {
        if (isMounted) setData(res)
      })
      .catch((err) => {
        console.error('[FeedTikTokAdsSection] Erro ao carregar dados:', err)
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [days])

  if (loading) {
    return (
      <Card className="border border-border/60 shadow-sm">
        <CardHeader className="pb-3">
          <Skeleton className="h-6 w-48 mb-2" />
          <Skeleton className="h-4 w-72" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  const isConfigured = data?.status.isConfigured
  const totals = data?.totals
  const campaigns = data?.campaigns || []

  return (
    <Card className="border border-border/70 shadow-sm overflow-hidden bg-card/60 backdrop-blur-sm">
      <CardHeader className="pb-3 border-b border-border/50 bg-gradient-to-r from-emerald-500/5 via-cyan-500/5 to-transparent">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-black text-white dark:bg-zinc-900 border border-zinc-800 shadow-sm flex items-center justify-center">
              <Video className="w-4 h-4 text-cyan-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-base font-bold text-foreground">
                  TikTok Ads · Funil & Conversões
                </CardTitle>
                <Badge
                  variant={isConfigured ? 'default' : 'secondary'}
                  className={
                    isConfigured
                      ? 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/20 text-xs'
                      : 'text-xs'
                  }
                >
                  {isConfigured ? 'Pixel Ativo' : 'Não configurado'}
                </Badge>
              </div>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Rastreamento de impressões, cliques, leads e matrículas originadas no TikTok
              </CardDescription>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isConfigured && data?.status.pixelIdMasked && (
              <Badge variant="outline" className="text-xs font-mono bg-background/50">
                Pixel: {data.status.pixelIdMasked}
              </Badge>
            )}
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-7 text-xs gap-1 border-border/70"
            >
              <Link to="/comunidade/admin?tab=marketing">
                <span>Configurar</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {!isConfigured ? (
          <div className="rounded-xl border border-dashed border-border/80 p-5 bg-muted/20 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 flex items-center justify-center mx-auto">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h4 className="text-sm font-semibold text-foreground">
                TikTok Pixel ainda não configurado
              </h4>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Configure seu TikTok Pixel ID em{' '}
                <strong className="text-foreground font-medium">Admin &gt; Marketing</strong>{' '}
                (Rastreamento & Multi-Platform Ads) para rastrear automaticamente visualizações de
                vídeo, cliques, cadastros e matrículas no feed.
              </p>
            </div>
            <Button
              asChild
              size="sm"
              className="h-8 text-xs font-medium bg-black text-white hover:bg-zinc-800 dark:bg-cyan-600 dark:hover:bg-cyan-700"
            >
              <Link to="/comunidade/admin?tab=marketing">Configurar TikTok Ads em Marketing</Link>
            </Button>
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              <div className="p-3 rounded-lg border border-border/60 bg-background/50 space-y-1">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">Impressões</span>
                  <Eye className="w-3.5 h-3.5 text-muted-foreground/70" />
                </div>
                <div className="text-lg font-bold text-foreground">
                  {totals?.totalImpressions ? totals.totalImpressions.toLocaleString('pt-BR') : '0'}
                </div>
                <span className="text-[10px] text-muted-foreground block truncate">
                  Feed &amp; ForYou
                </span>
              </div>

              <div className="p-3 rounded-lg border border-border/60 bg-background/50 space-y-1">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">Cliques</span>
                  <MousePointerClick className="w-3.5 h-3.5 text-muted-foreground/70" />
                </div>
                <div className="text-lg font-bold text-foreground">
                  {totals?.totalClicks ? totals.totalClicks.toLocaleString('pt-BR') : '0'}
                </div>
                <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-medium">
                  CTR: {totals?.ctrMedio || 0}%
                </span>
              </div>

              <div className="p-3 rounded-lg border border-border/60 bg-background/50 space-y-1">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">Leads Gerados</span>
                  <Users className="w-3.5 h-3.5 text-muted-foreground/70" />
                </div>
                <div className="text-lg font-bold text-foreground">
                  {totals?.totalLeadsTikTok ? totals.totalLeadsTikTok.toLocaleString('pt-BR') : '0'}
                </div>
                <span className="text-[10px] text-muted-foreground block truncate">
                  Formulários &amp; Bio
                </span>
              </div>

              <div className="p-3 rounded-lg border border-border/60 bg-background/50 space-y-1">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">Checkouts</span>
                  <CreditCard className="w-3.5 h-3.5 text-muted-foreground/70" />
                </div>
                <div className="text-lg font-bold text-foreground">
                  {totals?.totalCheckoutsIniciados
                    ? totals.totalCheckoutsIniciados.toLocaleString('pt-BR')
                    : '0'}
                </div>
                <span className="text-[10px] text-muted-foreground block truncate">
                  Iniciados via TikTok
                </span>
              </div>

              <div className="p-3 rounded-lg border border-border/60 bg-background/50 space-y-1">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">Matrículas</span>
                  <GraduationCap className="w-3.5 h-3.5 text-emerald-500" />
                </div>
                <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {totals?.totalMatriculas ? totals.totalMatriculas.toLocaleString('pt-BR') : '0'}
                </div>
                <span className="text-[10px] text-emerald-600/90 font-medium">
                  Conv: {totals?.taxaConversaoGeral || 0}%
                </span>
              </div>

              <div className="p-3 rounded-lg border border-border/60 bg-background/50 space-y-1">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span className="text-xs font-medium">Receita TikTok</span>
                  <TrendingUp className="w-3.5 h-3.5 text-cyan-500" />
                </div>
                <div className="text-lg font-bold text-foreground truncate">
                  {(totals?.receitaTotalBrl || 0).toLocaleString('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    maximumFractionDigits: 0,
                  })}
                </div>
                <span className="text-[10px] text-muted-foreground block truncate">
                  Últimos {days} dias
                </span>
              </div>
            </div>

            {/* Campanhas Atribuídas */}
            {campaigns.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <span>Performance por Campanha / Criativo TikTok</span>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <HelpCircle className="w-3 h-3 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="text-xs max-w-xs">
                          Cruzamento das tags UTM de campanhas do TikTok Ads (Spark Ads, In-Feed e
                          TopView) com leads, checkouts e matrículas pagas.
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {campaigns.length} {campaigns.length === 1 ? 'campanha' : 'campanhas'}
                  </span>
                </div>

                <div className="rounded-lg border border-border/60 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/50 text-muted-foreground font-medium border-b border-border/60">
                        <tr>
                          <th className="py-2 px-3">Campanha</th>
                          <th className="py-2 px-3">Origem</th>
                          <th className="py-2 px-3 text-right">Impressões</th>
                          <th className="py-2 px-3 text-right">Cliques (CTR)</th>
                          <th className="py-2 px-3 text-right">Leads</th>
                          <th className="py-2 px-3 text-right">Matrículas</th>
                          <th className="py-2 px-3 text-right">Receita (BRL)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {campaigns.map((c, idx) => (
                          <tr key={idx} className="hover:bg-muted/30 transition-colors">
                            <td className="py-2 px-3 font-medium text-foreground max-w-[200px] truncate">
                              {c.campaign}
                            </td>
                            <td className="py-2 px-3 text-muted-foreground font-mono text-[11px]">
                              {c.source}
                            </td>
                            <td className="py-2 px-3 text-right text-muted-foreground">
                              {c.impressions.toLocaleString('pt-BR')}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <span className="font-medium text-foreground">
                                {c.clicks.toLocaleString('pt-BR')}
                              </span>{' '}
                              <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-mono">
                                ({c.ctr}%)
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right text-muted-foreground">
                              {c.leads}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {c.matriculas}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right font-medium text-foreground">
                              {c.receitaBrl.toLocaleString('pt-BR', {
                                style: 'currency',
                                currency: 'BRL',
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
