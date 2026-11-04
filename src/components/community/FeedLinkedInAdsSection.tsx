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
} from 'lucide-react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { getLinkedInAdsMetrics, LinkedInAdsMetrics } from '@/services/linkedinAdsFunnelService'

export function FeedLinkedInAdsSection() {
  const [metrics, setMetrics] = useState<LinkedInAdsMetrics | null>(null)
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
