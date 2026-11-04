import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Linkedin,
  TrendingUp,
  MousePointerClick,
  Eye,
  CheckCircle2,
  ExternalLink,
  Settings,
  HelpCircle,
  RefreshCw,
  AlertCircle,
  Flame,
  Award,
  UserCheck,
  GraduationCap,
  Calendar,
  BarChart3,
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getLinkedInAdsMetrics, LinkedInAdsMetrics } from '@/services/linkedinAdsFunnelService'

export function FeedLinkedInAdsSection() {
  const [metrics, setMetrics] = useState<LinkedInAdsMetrics | null>(null)
  const [activeTab, setActiveTab] = useState<'metricas' | 'eventos' | 'evolucao'>('metricas')
  const [isLoading, setIsLoading] = useState(true)

  const loadData = async () => {
    setIsLoading(true)
    try {
      const data = await getLinkedInAdsMetrics()
      setMetrics(data)
    } catch (e) {
      console.warn('Erro ao carregar métricas do LinkedIn Ads:', e)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  if (isLoading) {
    return (
      <Card className="border border-sky-200/80 dark:border-sky-900/60 bg-card/60 backdrop-blur-sm shadow-xs">
        <CardContent className="p-6 text-center text-xs text-muted-foreground">
          Carregando métricas do LinkedIn Ads...
        </CardContent>
      </Card>
    )
  }

  // Estado Vazio Amigável caso o Partner ID não esteja configurado
  if (!metrics || !metrics.isConfigured) {
    return (
      <Card className="border border-dashed border-sky-300 dark:border-sky-800 bg-sky-50/40 dark:bg-sky-950/20 shadow-xs">
        <CardContent className="p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-sky-900/60 text-sky-600 dark:text-sky-400 mx-auto flex items-center justify-center">
            <Linkedin className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-sm text-foreground">LinkedIn Ads Não Conectado</h4>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Configure o seu <strong>Partner ID</strong> do LinkedIn Campaign Manager no Admin &gt;
              Marketing para rastrear conversões profissionais (B2B, carreiras e matrículas).
            </p>
          </div>
          <div className="pt-2 flex items-center justify-center gap-2">
            <Button
              asChild
              size="sm"
              variant="default"
              className="bg-sky-600 hover:bg-sky-700 text-white text-xs h-8"
            >
              <Link to="/comunidade/admin?tab=marketing">
                <Settings className="w-3.5 h-3.5 mr-1.5" />
                Configurar no Admin
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border border-sky-200/80 dark:border-sky-900/60 bg-card/70 backdrop-blur-sm shadow-xs">
      <CardHeader className="p-4 sm:p-5 pb-2 flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-xs">
            <Linkedin className="w-5 h-5" />
          </div>
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              LinkedIn Ads Funnel
              <Badge
                variant="outline"
                className="text-[10px] text-sky-700 border-sky-300 dark:text-sky-300 dark:border-sky-800"
              >
                Ativo
              </Badge>
            </CardTitle>
            <p className="text-[11px] text-muted-foreground">
              Partner ID:{' '}
              {metrics.partnerId ? `${metrics.partnerId.slice(0, 4)}***` : 'Configurado'}
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={loadData}
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          title="Recarregar métricas"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </Button>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 pt-2 space-y-4">
        {/* Destaque do Evento com Melhor Conversão */}
        {metrics.topPerformingEvent && (
          <div className="p-3 rounded-2xl bg-gradient-to-r from-sky-500/10 via-indigo-500/10 to-emerald-500/10 border border-sky-300/60 dark:border-sky-800/60 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-black tracking-wider text-sky-700 dark:text-sky-300 block">
                  Top Conversão do Funil
                </span>
                <span className="font-bold text-foreground">{metrics.topPerformingEvent.name}</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-base font-black text-foreground block">
                {metrics.topPerformingEvent.count} conv.
              </span>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                {metrics.topPerformingEvent.conversionRate}% do tráfego
              </span>
            </div>
          </div>
        )}

        {/* Abas de Visualização: Métricas Principais | Distribuição por Eventos | Evolução Temporal */}
        <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('metricas')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                activeTab === 'metricas'
                  ? 'bg-sky-600 text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Métricas
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('eventos')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                activeTab === 'eventos'
                  ? 'bg-sky-600 text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Eventos ({metrics.eventsBreakdown?.length || 4})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('evolucao')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                activeTab === 'evolucao'
                  ? 'bg-sky-600 text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Evolução (7D)
            </button>
          </div>

          <span className="text-[10px] text-muted-foreground font-semibold hidden sm:inline">
            Janela de conversão 30d
          </span>
        </div>

        {/* Conteúdo da Aba Ativa */}
        {activeTab === 'metricas' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-muted/40 border border-border/60">
              <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                <Eye className="w-3 h-3 text-sky-500" /> Impressões
              </span>
              <p className="text-base sm:text-lg font-black text-foreground mt-1">
                {metrics.impressions.toLocaleString('pt-BR')}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-muted/40 border border-border/60">
              <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                <MousePointerClick className="w-3 h-3 text-sky-500" /> Cliques
              </span>
              <p className="text-base sm:text-lg font-black text-foreground mt-1">
                {metrics.clicks.toLocaleString('pt-BR')}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-muted/40 border border-border/60">
              <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3 h-3 text-emerald-500" /> Conversões
              </span>
              <p className="text-base sm:text-lg font-black text-foreground mt-1">
                {metrics.conversions.toLocaleString('pt-BR')}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-muted/40 border border-border/60">
              <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                <TrendingUp className="w-3 h-3 text-sky-500" /> CTR / Tx. Conv.
              </span>
              <p className="text-base sm:text-lg font-black text-foreground mt-1">
                {metrics.ctr}%{' '}
                <span className="text-[10px] text-muted-foreground font-normal">
                  ({metrics.conversionRate}%)
                </span>
              </p>
            </div>
          </div>
        )}

        {activeTab === 'eventos' && (
          <div className="space-y-2">
            {(metrics.eventsBreakdown || []).map((ev) => {
              const maxCount = Math.max(...(metrics.eventsBreakdown?.map((e) => e.count) || [1]), 1)
              const percent = Math.min(Math.round((ev.count / maxCount) * 100), 100)

              return (
                <div
                  key={ev.id}
                  className="p-2.5 rounded-xl border border-border/60 bg-muted/30 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-foreground">{ev.name}</span>
                      <span className="text-[10px] text-muted-foreground">({ev.label})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-foreground">{ev.count}</span>
                      <Badge
                        variant="outline"
                        className="text-[9px] px-1.5 py-0 text-sky-600 border-sky-300"
                      >
                        {ev.conversionRate}%
                      </Badge>
                    </div>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-sky-500 to-indigo-600 rounded-full transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {activeTab === 'evolucao' && (
          <div className="space-y-2">
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {(metrics.timeline || []).map((pt, idx) => (
                <div
                  key={idx}
                  className="p-2 rounded-xl bg-muted/40 border border-border/60 flex flex-col justify-between"
                >
                  <span className="text-[10px] text-muted-foreground font-bold">{pt.date}</span>
                  <div className="my-1.5 space-y-0.5">
                    <span className="text-xs font-black text-foreground block">
                      {pt.conversions}
                    </span>
                    <span className="text-[9px] text-muted-foreground block">{pt.clicks} cliq</span>
                  </div>
                  <span className="text-[9px] text-sky-600 dark:text-sky-400 font-semibold">
                    {pt.impressions} imp
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground text-center pt-1">
              Evolução diária estimada baseada no ritmo de conversão e rastreamento da Insight Tag.
            </p>
          </div>
        )}

        <div className="pt-1 flex items-center justify-between text-[11px] text-muted-foreground border-t border-border/60">
          <span>Insight Tag v2 (lintrk.js) ativo</span>
          <Link
            to="/comunidade/admin?tab=marketing"
            className="text-sky-600 dark:text-sky-400 font-bold hover:underline flex items-center gap-1"
          >
            Gerenciar no Admin
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
