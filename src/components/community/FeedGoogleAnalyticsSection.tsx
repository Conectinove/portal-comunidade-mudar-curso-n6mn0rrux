import { useState, useEffect } from 'react'
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Eye,
  ExternalLink,
  Flame,
  Globe,
  Radio,
  RefreshCw,
  Sliders,
  TrendingUp,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  getGoogleAnalyticsReport,
  type GoogleAnalyticsSummary,
} from '@/services/googleAnalyticsReportService'

interface FeedGoogleAnalyticsSectionProps {
  days?: number
  dateLabel?: string
}

export function FeedGoogleAnalyticsSection({
  days = 30,
  dateLabel = 'Últimos 30 dias',
}: FeedGoogleAnalyticsSectionProps) {
  const [data, setData] = useState<GoogleAnalyticsSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'metrics' | 'pages' | 'events'>('metrics')

  const loadData = async () => {
    setLoading(true)
    try {
      const report = await getGoogleAnalyticsReport(days)
      setData(report)
    } catch (err) {
      console.warn('[FeedGoogleAnalyticsSection] Erro ao carregar GA:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [days])

  // Se não houver dados ainda e carregando
  if (loading && !data) {
    return (
      <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-5 shadow-xs dark:border-violet-900/40 dark:bg-card/90 animate-pulse">
        <div className="flex items-center justify-between pb-3 border-b border-border/40">
          <div className="h-5 w-48 bg-muted rounded-md" />
          <div className="h-4 w-24 bg-muted rounded-md" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-20 bg-muted/60 rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  const isConfigured = data?.status.isConfigured
  const isEnabled = data?.status.enabled

  return (
    <div className="rounded-2xl border border-violet-100/90 bg-white/95 p-5 shadow-xs dark:border-violet-900/40 dark:bg-card/90 space-y-4">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-violet-100/80 dark:border-violet-900/40">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-foreground">Google Analytics 4</h3>
              {isConfigured && isEnabled ? (
                <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white text-[10px] h-5 gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Conectado
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="text-[10px] h-5 border-amber-300 text-amber-700 dark:text-amber-400"
                >
                  {isConfigured ? 'Pausado' : 'Não configurado'}
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground">
              {isConfigured
                ? `Fluxo de medição ${data?.status.measurementIdMasked} • Período: ${dateLabel}`
                : 'Integração de tráfego orgânico, visualizações e sessões'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={loadData}
            disabled={loading}
            className="h-8 text-xs font-semibold gap-1 text-muted-foreground hover:text-foreground"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>

          <Button
            asChild
            size="sm"
            variant="outline"
            className="h-8 text-xs font-semibold gap-1.5 border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
          >
            <Link to="/comunidade/admin?tab=integracoes">
              <Sliders className="h-3.5 w-3.5" />
              Configurar GA
            </Link>
          </Button>
        </div>
      </div>

      {/* Estado Vazio: se não houver GA ID configurado em app_settings */}
      {!isConfigured && (
        <div className="p-6 rounded-2xl border border-dashed border-amber-200 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/20 text-center space-y-3">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-amber-100 text-amber-600 dark:bg-amber-900/40 dark:text-amber-400">
            <Globe className="h-6 w-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h4 className="text-xs font-black text-foreground">
              ID de Medição do Google Analytics não configurado
            </h4>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              O portal está pronto para enviar eventos automaticamente (visualizações de página,
              acesso a cursos, aulas concluídas e simulados). Informe seu ID no formato{' '}
              <code className="text-amber-700 dark:text-amber-300 font-mono text-[10px]">
                G-XXXXXXXXXX
              </code>{' '}
              em <strong>Admin &gt; Marketing / Integrações</strong> para cruzar relatórios
              oficiais.
            </p>
          </div>
          <Button
            asChild
            size="sm"
            className="h-8 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold gap-1.5 shadow-xs"
          >
            <Link to="/comunidade/admin?tab=integracoes">
              Configurar em Admin &gt; Integrações <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}

      {/* Estado Conectado: Apresentação das Métricas GA */}
      {isConfigured && data && (
        <div className="space-y-4">
          {/* 4 Cards Principais de Métricas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {/* Usuários Ativos */}
            <div className="p-3.5 rounded-xl border border-violet-100/90 bg-gradient-to-br from-violet-50/60 to-white dark:from-violet-950/30 dark:to-card dark:border-violet-900/40">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 text-violet-700 dark:text-violet-300">
                  <Users className="h-3 w-3" /> Usuários Ativos
                </span>
                <Flame className="h-3.5 w-3.5 text-amber-500" />
              </div>
              <div className="mt-2 text-xl font-black text-foreground">
                {data.metrics.activeUsers.toLocaleString('pt-BR')}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Visitantes únicos no período
              </p>
            </div>

            {/* Sessões */}
            <div className="p-3.5 rounded-xl border border-sky-100/90 bg-gradient-to-br from-sky-50/60 to-white dark:from-sky-950/30 dark:to-card dark:border-sky-900/40">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 text-sky-700 dark:text-sky-300">
                  <Activity className="h-3 w-3" /> Sessões
                </span>
                <TrendingUp className="h-3.5 w-3.5 text-sky-500" />
              </div>
              <div className="mt-2 text-xl font-black text-foreground">
                {data.metrics.totalSessions.toLocaleString('pt-BR')}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Média de{' '}
                {(data.metrics.pageViews / Math.max(1, data.metrics.totalSessions)).toFixed(1)}{' '}
                págs/sessão
              </p>
            </div>

            {/* Visualizações de Página */}
            <div className="p-3.5 rounded-xl border border-emerald-100/90 bg-gradient-to-br from-emerald-50/60 to-white dark:from-emerald-950/30 dark:to-card dark:border-emerald-900/40">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                  <Eye className="h-3 w-3" /> Visualizações
                </span>
                <Radio className="h-3.5 w-3.5 text-emerald-500" />
              </div>
              <div className="mt-2 text-xl font-black text-foreground">
                {data.metrics.pageViews.toLocaleString('pt-BR')}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                Hits de page_view registrados
              </p>
            </div>

            {/* Duração Média da Sessão */}
            <div className="p-3.5 rounded-xl border border-fuchsia-100/90 bg-gradient-to-br from-fuchsia-50/60 to-white dark:from-fuchsia-950/30 dark:to-card dark:border-fuchsia-900/40">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 text-fuchsia-700 dark:text-fuchsia-300">
                  <Clock className="h-3 w-3" /> Duração Média
                </span>
                <span className="text-[10px] font-black text-fuchsia-600 dark:text-fuchsia-400">
                  {data.metrics.bounceRate}% rej.
                </span>
              </div>
              <div className="mt-2 text-xl font-black text-foreground">
                {data.metrics.avgDurationFormatted}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">Tempo médio de retenção</p>
            </div>
          </div>

          {/* Abas Secundárias: Páginas Mais Visitadas / Eventos Mapeados */}
          <div className="rounded-xl border border-violet-100/80 bg-violet-50/30 dark:bg-violet-950/20 dark:border-violet-900/30 p-3 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('metrics')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    activeTab === 'metrics'
                      ? 'bg-white dark:bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Páginas Mais Acessadas
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('events')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                    activeTab === 'events'
                      ? 'bg-white dark:bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Eventos Mapeados ({data.eventsBreakdown.length})
                </button>
              </div>

              <span className="text-[10px] text-muted-foreground font-semibold flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                Tag ativa no frontend
              </span>
            </div>

            {activeTab === 'metrics' ? (
              <div className="space-y-2">
                {data.topPages.map((page) => (
                  <div
                    key={page.path}
                    className="flex items-center justify-between p-2 rounded-lg bg-white/80 dark:bg-card/80 border border-violet-100/60 dark:border-violet-900/30 text-xs"
                  >
                    <div className="flex items-center gap-2 truncate pr-2">
                      <span className="font-bold text-foreground truncate">{page.title}</span>
                      <code className="text-[10px] text-muted-foreground font-mono">
                        {page.path}
                      </code>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-20 bg-muted/60 h-2 rounded-full overflow-hidden hidden sm:block">
                        <div
                          className="bg-amber-500 h-full rounded-full"
                          style={{ width: `${page.percentage}%` }}
                        />
                      </div>
                      <span className="font-black text-foreground">
                        {page.views.toLocaleString('pt-BR')} views
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {data.eventsBreakdown.map((ev) => (
                  <div
                    key={ev.eventName}
                    className="p-2.5 rounded-lg bg-white/80 dark:bg-card/80 border border-violet-100/60 dark:border-violet-900/30 flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-bold text-foreground">{ev.label}</p>
                      <code className="text-[10px] text-muted-foreground font-mono">
                        {ev.eventName}
                      </code>
                    </div>
                    <Badge variant="secondary" className="font-mono font-bold text-xs">
                      {ev.count.toLocaleString('pt-BR')}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
export default FeedGoogleAnalyticsSection
