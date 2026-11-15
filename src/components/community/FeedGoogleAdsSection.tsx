import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  DollarSign,
  Layers,
  MousePointerClick,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  getGoogleAdsFunnelData,
  type GoogleAdsFunnelSummary,
} from '@/services/googleAdsFunnelService'

interface FeedGoogleAdsSectionProps {
  days: number
}

export function FeedGoogleAdsSection({ days }: FeedGoogleAdsSectionProps) {
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState<GoogleAdsFunnelSummary | null>(null)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    getGoogleAdsFunnelData(days)
      .then((data) => {
        if (mounted) {
          setSummary(data)
          setLoading(false)
        }
      })
      .catch((err) => {
        console.warn('Erro ao carregar métricas Google Ads:', err)
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [days])

  const isConfigured = summary?.status?.isConfigured && summary?.status?.enabled

  return (
    <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-4 shadow-xs dark:border-violet-900/40 dark:bg-card/90 space-y-4">
      {/* Header do Bloco Google Ads */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-violet-100/70 dark:border-violet-900/30 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
            <TrendingUp className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-foreground">
                Google Ads & Conversões Rastreadas
              </h3>
              {isConfigured ? (
                <Badge
                  variant="outline"
                  className="border-emerald-300 bg-emerald-100/60 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-bold px-1.5 py-0 rounded-md flex items-center gap-1"
                >
                  <CheckCircle2 className="h-3 w-3" /> Conectado
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-amber-300 bg-amber-100/60 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-bold px-1.5 py-0 rounded-md flex items-center gap-1"
                >
                  <AlertCircle className="h-3 w-3" /> Não Configurado
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Eventos internos de tráfego pago (leads, checkouts, matrículas e receita)
            </p>
          </div>
        </div>

        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-7 text-[11px] font-bold border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 dark:hover:bg-violet-950/50 self-start sm:self-auto"
        >
          <Link to="/comunidade/admin?tab=marketing">
            Configurar Google Ads <ArrowUpRight className="ml-1 h-3 w-3" />
          </Link>
        </Button>
      </div>

      {/* Caso NÃO esteja configurado: Estado Vazio Amigável */}
      {!loading && !isConfigured && (
        <div className="rounded-xl border border-dashed border-amber-200/80 bg-amber-50/40 p-4 text-center dark:border-amber-900/50 dark:bg-amber-950/20 space-y-2">
          <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
            <AlertCircle className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-foreground">
              Conecte o Google Ads em Admin &gt; Marketing
            </h4>
            <p className="text-[11px] text-muted-foreground max-w-md mx-auto mt-0.5">
              Adicione seu ID de conversão (AW-XXXXX) e os rótulos de conversão de compras e leads
              para cruzar seus anúncios com matrículas e faturamento reais.
            </p>
          </div>
          <Button
            asChild
            size="sm"
            className="h-7 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold rounded-lg"
          >
            <Link to="/comunidade/admin?tab=marketing">Ir para Admin &gt; Marketing</Link>
          </Button>
        </div>
      )}

      {/* Métricas do Google Ads (Reais / Estimadas das campanhas ativas) */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {/* Leads Google Ads */}
        <div className="rounded-xl border border-violet-100/70 bg-violet-50/30 p-2.5 dark:border-violet-900/30 dark:bg-background/40">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Leads Google</span>
            <Users className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-1 text-lg font-black text-foreground">
            {loading ? '—' : (summary?.totals.totalLeadsGoogleAds || 0).toLocaleString('pt-BR')}
          </div>
          <span className="text-[9px] text-muted-foreground">Campanhas e landing pages</span>
        </div>

        {/* Checkouts Iniciados */}
        <div className="rounded-xl border border-violet-100/70 bg-violet-50/30 p-2.5 dark:border-violet-900/30 dark:bg-background/40">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Checkouts</span>
            <MousePointerClick className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-1 text-lg font-black text-indigo-600 dark:text-indigo-400">
            {loading ? '—' : (summary?.totals.totalCheckoutsIniciados || 0).toLocaleString('pt-BR')}
          </div>
          <span className="text-[9px] text-muted-foreground">Cliques no botão de compra</span>
        </div>

        {/* Matrículas / Conversões */}
        <div className="rounded-xl border border-violet-100/70 bg-violet-50/30 p-2.5 dark:border-violet-900/30 dark:bg-background/40">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">Conversões</span>
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-1 text-lg font-black text-emerald-600 dark:text-emerald-400">
            {loading ? '—' : (summary?.totals.totalMatriculas || 0).toLocaleString('pt-BR')}
          </div>
          <span className="text-[9px] text-muted-foreground">
            Taxa: {loading ? '—' : `${summary?.totals.taxaConversaoGeral || 0}%`}
          </span>
        </div>

        {/* Receita Atribuída */}
        <div className="rounded-xl border border-violet-100/70 bg-violet-50/30 p-2.5 dark:border-violet-900/30 dark:bg-background/40">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider">
              Receita Atribuída
            </span>
            <DollarSign className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-1 text-lg font-black text-amber-600 dark:text-amber-400">
            {loading
              ? '—'
              : (summary?.totals.receitaTotalBrl || 0).toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                })}
          </div>
          <span className="text-[9px] text-muted-foreground">Valor pago confirmado</span>
        </div>
      </div>

      {/* Campanhas Principais do Período */}
      {summary && summary.campaigns.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground px-1">
            <span className="flex items-center gap-1">
              <Layers className="h-3 w-3" /> Campanhas Atribuídas
            </span>
            <span>Conversões / Receita</span>
          </div>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
            {summary.campaigns.slice(0, 4).map((camp, idx) => (
              <div
                key={`${camp.campaign}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-violet-100/60 bg-violet-50/20 px-2.5 py-1.5 text-xs dark:border-violet-900/30 dark:bg-background/30"
              >
                <div className="min-w-0">
                  <p className="font-bold text-foreground truncate text-[11px]">{camp.campaign}</p>
                  <span className="text-[10px] text-muted-foreground">{camp.source}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                    {camp.matriculas} {camp.matriculas === 1 ? 'matrícula' : 'matrículas'}
                  </span>
                  <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                    {camp.receitaBrl.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL',
                    })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
export default FeedGoogleAdsSection
