import React, { useState, useEffect, useCallback } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  loadCampanhasDashboard,
  exportCampanhasCsv,
  type CampanhasDashboardData,
  type CampanhaMetricRow,
} from '@/services/campanhasDashboardService'
import {
  Loader2,
  RefreshCw,
  Download,
  Target,
  Eye,
  Users,
  MousePointerClick,
  Percent,
} from 'lucide-react'

// Dashboard de Campanhas por plataforma de anúncios (dados reais do rastreio UTM).
const PERIODS: Array<{ days: number; label: string }> = [
  { days: 7, label: '7 dias' },
  { days: 30, label: '30 dias' },
  { days: 90, label: '90 dias' },
  { days: 0, label: 'Todo o período' },
]

const PLATFORM_STYLES: Record<string, string> = {
  'Meta Ads': 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  'TikTok Ads': 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  'LinkedIn Ads': 'bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300',
  'Pinterest Ads': 'bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  'Google Ads': 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  Taboola: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  'Direto / Orgânico': 'bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300',
}

export const AdminCampanhasDashboardTab: React.FC = () => {
  const { toast } = useToast()
  const [days, setDays] = useState<number>(30)
  const [data, setData] = useState<CampanhasDashboardData | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (period: number) => {
    setLoading(true)
    setError(null)
    try {
      const res = await loadCampanhasDashboard(period)
      setData(res)
    } catch (err) {
      console.warn('[AdminCampanhasDashboardTab] Erro ao carregar campanhas:', err)
      setError('Não foi possível carregar as métricas de campanhas agora.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load(days)
  }, [days, load])

  const handleExport = (rows: CampanhaMetricRow[], kind: string) => {
    if (!rows.length) {
      toast({
        title: 'Nada para exportar',
        description: 'Não há linhas nesta tabela no período selecionado.',
        variant: 'destructive',
      })
      return
    }
    try {
      exportCampanhasCsv(rows, `campanhas-${kind}-${new Date().toISOString().slice(0, 10)}.csv`)
      toast({
        title: 'Exportação Concluída',
        description: `${rows.length} linhas exportadas em CSV (Excel).`,
      })
    } catch (err) {
      console.error('[AdminCampanhasDashboardTab] Erro ao exportar CSV:', err)
      toast({
        title: 'Falha na Exportação',
        description: 'Não foi possível gerar o arquivo CSV.',
        variant: 'destructive',
      })
    }
  }

  const stats = [
    {
      label: 'Visitas',
      value: data?.totalVisitas ?? 0,
      icon: Eye,
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-500/10',
    },
    {
      label: 'Leads',
      value: data?.totalLeads ?? 0,
      icon: Users,
      color: 'text-violet-600 dark:text-violet-400',
      bg: 'bg-violet-500/10',
    },
    {
      label: 'Cliques WhatsApp',
      value: data?.totalCliquesWhatsapp ?? 0,
      icon: MousePointerClick,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-500/10',
    },
    {
      label: 'Conversão',
      value: `${(data?.taxaConversao ?? 0).toFixed(1)}%`,
      icon: Percent,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-500/10',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Cabeçalho com seletor de período */}
      <Card className="shadow-sm border-border/80">
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-lg">
                <Target className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">Dashboard de Campanhas</CardTitle>
                <CardDescription className="text-xs">
                  Visitas, leads, conversão e cliques WhatsApp por plataforma de anúncios e campanha
                  (rastreamento UTM real do portal)
                </CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {PERIODS.map((p) => (
                <Button
                  key={p.days}
                  variant={days === p.days ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setDays(p.days)}
                  disabled={loading}
                  className="h-8 text-xs px-2.5"
                >
                  {p.label}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                onClick={() => void load(days)}
                disabled={loading}
                className="gap-1.5 h-8 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {loading && !data ? (
        <div className="py-12 flex flex-col items-center justify-center text-center text-muted-foreground gap-2">
          <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
          <p className="text-sm">Consolidando métricas de campanhas...</p>
        </div>
      ) : error && !data ? (
        <Card className="shadow-sm border-destructive/40">
          <CardContent className="py-8 text-center text-sm text-destructive">{error}</CardContent>
        </Card>
      ) : (
        <>
          {/* Resumo do período */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {stats.map((s) => (
              <div key={s.label} className="p-3.5 rounded-lg border bg-card/60">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-medium text-muted-foreground">{s.label}</span>
                  <span className={`p-1.5 rounded-md ${s.bg}`}>
                    <s.icon className={`h-4 w-4 ${s.color}`} />
                  </span>
                </div>
                <div className="text-2xl font-bold font-mono tracking-tight">
                  {typeof s.value === 'number' ? s.value.toLocaleString('pt-BR') : s.value}
                </div>
              </div>
            ))}
          </div>

          {/* Resumo por Plataforma */}
          <Card className="shadow-sm border-border/80">
            <CardHeader className="pb-3 border-b">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Resumo por Plataforma</CardTitle>
                  <CardDescription className="text-xs">
                    Identificação da plataforma pelo <span className="font-mono">utm_source</span>{' '}
                    dos links rastreados
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport(data?.porPlataforma || [], 'plataforma')}
                  className="gap-1.5 h-8 text-xs shrink-0 self-start sm:self-auto"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-600" />
                  Exportar Plataformas (CSV)
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4 p-0 sm:p-6">
              {(data?.porPlataforma?.length ?? 0) === 0 ? (
                <div className="py-10 px-6 text-center text-sm text-muted-foreground">
                  Nenhuma visita rastreada neste período. Use links com{' '}
                  <span className="font-mono">?utm_source=...</span> nas campanhas.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b">
                      <tr>
                        <th className="py-2.5 px-3">Plataforma</th>
                        <th className="py-2.5 px-3 text-right">Visitas</th>
                        <th className="py-2.5 px-3 text-right">Leads</th>
                        <th className="py-2.5 px-3 text-right">Cliques WhatsApp</th>
                        <th className="py-2.5 px-3 text-right">Conversão</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(data?.porPlataforma || []).map((row, idx) => (
                        <tr key={`${row.plataforma}-${idx}`} className="hover:bg-muted/30">
                          <td className="py-3 px-3">
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-semibold ${
                                PLATFORM_STYLES[row.plataforma] || ''
                              }`}
                            >
                              {row.plataforma}
                            </Badge>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-medium">
                            {row.visitas.toLocaleString('pt-BR')}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-primary">
                            {row.leads > 0 ? row.leads.toLocaleString('pt-BR') : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono">
                            {row.cliquesWhatsapp > 0 ? row.cliquesWhatsapp : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono">
                            {row.visitas > 0 && row.leads > 0
                              ? `${((row.leads / row.visitas) * 100).toFixed(1)}%`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Detalhamento por Campanha */}
          <Card className="shadow-sm border-border/80">
            <CardHeader className="pb-3 border-b">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <CardTitle className="text-base">Campanhas</CardTitle>
                  <CardDescription className="text-xs">
                    Agrupamento por <span className="font-mono">utm_campaign</span> e plataforma
                  </CardDescription>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport(data?.porCampanha || [], 'campanha')}
                  className="gap-1.5 h-8 text-xs shrink-0 self-start sm:self-auto"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-600" />
                  Exportar Campanhas (CSV)
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-4 p-0 sm:p-6">
              {(data?.porCampanha?.length ?? 0) === 0 ? (
                <div className="py-10 px-6 text-center text-sm text-muted-foreground">
                  Nenhuma campanha com tráfego neste período.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b">
                      <tr>
                        <th className="py-2.5 px-3">Campanha</th>
                        <th className="py-2.5 px-3">Plataforma</th>
                        <th className="py-2.5 px-3 text-right">Visitas</th>
                        <th className="py-2.5 px-3 text-right">Leads</th>
                        <th className="py-2.5 px-3 text-right">Cliques WhatsApp</th>
                        <th className="py-2.5 px-3 text-right">Conversão</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(data?.porCampanha || []).map((row, idx) => (
                        <tr
                          key={`${row.campanha}-${row.plataforma}-${idx}`}
                          className="hover:bg-muted/30"
                        >
                          <td className="py-3 px-3 font-semibold text-foreground max-w-[220px]">
                            <span className="truncate block">{row.campanha}</span>
                          </td>
                          <td className="py-3 px-3">
                            <Badge
                              variant="outline"
                              className={`text-[10px] font-mono ${
                                PLATFORM_STYLES[row.plataforma] || ''
                              }`}
                            >
                              {row.plataforma}
                            </Badge>
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-medium">
                            {row.visitas.toLocaleString('pt-BR')}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-primary">
                            {row.leads > 0 ? row.leads.toLocaleString('pt-BR') : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono">
                            {row.cliquesWhatsapp > 0 ? row.cliquesWhatsapp : '—'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono">
                            {row.visitas > 0 && row.leads > 0
                              ? `${((row.leads / row.visitas) * 100).toFixed(1)}%`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
