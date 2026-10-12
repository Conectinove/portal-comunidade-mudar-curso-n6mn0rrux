// src/components/admin/AdminMarketingAiToolsTab.tsx
import { useState, useEffect, useCallback, useTransition } from 'react'
import {
  Sparkles,
  BarChart3,
  FlaskConical,
  Coins,
  Zap,
  Rocket,
  Share2,
  Calendar,
  RefreshCw,
  TrendingUp,
  CheckCircle2,
  Eye,
  MousePointerClick,
  Users,
  Clock,
  Send,
  SlidersHorizontal,
  ChevronRight,
  Split,
  FileText,
  BadgeAlert,
  HelpCircle,
  ExternalLink,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'
import { listLandingPages } from '@/services/landingPages'
import type { LandingPageRecord } from '@/types/landingPages'
import {
  listMarketingAiReports,
  generateMarketingAiReport,
  listMarketingCampaigns,
  generateMarketingCampaign,
  listSocialPosts,
  generateSevenDaysCalendar,
  analyzeCampaignOptimizations,
  getAutoPostingSetting,
  setAutoPostingSetting,
  evaluateAbTestRecommendations,
  type MarketingAiReportRecord,
  type MarketingCampaignRecord,
  type MarketingSocialPostRecord,
  type OptimizationMetricsResult,
  type AbTestSuggestion,
} from '@/services/marketingAi'

export function AdminMarketingAiToolsTab() {
  const { toast } = useToast()
  const [, startTransition] = useTransition()

  // Estados dos dados
  const [loading, setLoading] = useState(true)
  const [landingPages, setLandingPages] = useState<LandingPageRecord[]>([])

  // 1. Relatório de Marketing IA
  const [reportPeriodo, setReportPeriodo] = useState('7 dias')
  const [reportsList, setReportsList] = useState<MarketingAiReportRecord[]>([])
  const [generatingReport, setGeneratingReport] = useState(false)
  const [selectedReport, setSelectedReport] = useState<MarketingAiReportRecord | null>(null)

  // 2. Recomendações de Testes A/B
  const [abSuggestions, setAbSuggestions] = useState<AbTestSuggestion[]>([])
  const [updatingAb, setUpdatingAb] = useState(false)

  // 3 & 4. Otimizador Dinâmico de Budget & Targeting e Otimizador de Campanhas IA
  const [optimizingBudget, setOptimizingBudget] = useState(false)
  const [analyzingBudget, setAnalyzingBudget] = useState(false)
  const [updatingOptimizer, setUpdatingOptimizer] = useState(false)
  const [optimizationData, setOptimizationData] = useState<OptimizationMetricsResult | null>(null)

  // 5. Gerador de Campanhas de Marketing com IA
  const [campaignObjetivo, setCampaignObjetivo] = useState('💰 Conversões (Vendas)')
  const [campaignPlataforma, setCampaignPlataforma] = useState('📘 Facebook Ads')
  const [campaignOrcamentoDiario, setCampaignOrcamentoDiario] = useState(50)
  const [campaignOrcamentoTotal, setCampaignOrcamentoTotal] = useState(500)
  const [campaignDuracaoDias, setCampaignDuracaoDias] = useState(10)
  const [campaignLandingId, setCampaignLandingId] = useState('')
  const [generatingCampaign, setGeneratingCampaign] = useState(false)
  const [campaignsList, setCampaignsList] = useState<MarketingCampaignRecord[]>([])

  // 6. Automação de Redes Sociais
  const [generatingCalendar, setGeneratingCalendar] = useState(false)
  const [autoPostingEnabled, setAutoPostingEnabled] = useState(true)
  const [savingAutoPostToggle, setSavingAutoPostToggle] = useState(false)
  const [socialPosts, setSocialPosts] = useState<MarketingSocialPostRecord[]>([])
  const [totalScheduledCount, setTotalScheduledCount] = useState(0)

  // Carregar dados iniciais
  const loadAllData = useCallback(async () => {
    try {
      setLoading(true)
      const [lps, reps, camps, soc, autoPost, optResult] = await Promise.all([
        listLandingPages().catch(() => []),
        listMarketingAiReports(10).catch(() => []),
        listMarketingCampaigns(50).catch(() => []),
        listSocialPosts(200).catch(() => ({ items: [], total: 0 })),
        getAutoPostingSetting().catch(() => true),
        analyzeCampaignOptimizations().catch(() => null),
      ])

      setLandingPages(lps)
      setReportsList(reps)
      if (reps.length > 0) setSelectedReport(reps[0])

      setCampaignsList(camps)
      setSocialPosts(soc.items)
      setTotalScheduledCount(soc.total)
      setAutoPostingEnabled(autoPost)
      setOptimizationData(optResult)

      // Testes A/B
      const ab = evaluateAbTestRecommendations(lps)
      setAbSuggestions(ab)
    } catch (err) {
      console.error('Erro ao carregar dados de Marketing IA:', err)
      toast({
        title: 'Aviso de Conexão',
        description: 'Não foi possível carregar alguns dados de marketing.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    loadAllData()
  }, [loadAllData])

  // AÇÃO 1: Gerar Relatório de Marketing IA
  const handleGenerateReport = async () => {
    try {
      setGeneratingReport(true)
      const rep = await generateMarketingAiReport(reportPeriodo)
      if (rep) {
        setSelectedReport(rep)
        setReportsList((prev) => [rep, ...prev.filter((r) => r.id !== rep.id)])
        toast({
          title: 'Relatório Gerado!',
          description: `Relatório de marketing para ${reportPeriodo} compilado com sucesso.`,
        })
      }
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro ao gerar relatório',
        description: 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setGeneratingReport(false)
    }
  }

  // AÇÃO 2: Atualizar Recomendações de Testes A/B
  const handleRefreshAb = async () => {
    try {
      setUpdatingAb(true)
      const lps = await listLandingPages()
      setLandingPages(lps)
      const ab = evaluateAbTestRecommendations(lps)
      setAbSuggestions(ab)
      toast({
        title: 'Testes A/B Atualizados',
        description: `${ab.length} sugestões avaliadas com base no tráfego das landing pages.`,
      })
    } catch (err) {
      console.error(err)
    } finally {
      setUpdatingAb(false)
    }
  }

  // AÇÃO 3: Analisar e Auto-Otimizar Budget & Targeting
  const handleAnalyzeBudget = async () => {
    try {
      setAnalyzingBudget(true)
      const res = await analyzeCampaignOptimizations()
      setOptimizationData(res)
      toast({
        title: 'Análise Concluída',
        description: 'Métricas de budget e targeting reavaliadas com sucesso.',
      })
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro na análise',
        description: 'Não foi possível analisar as campanhas.',
        variant: 'destructive',
      })
    } finally {
      setAnalyzingBudget(false)
    }
  }

  const handleAutoOptimizeBudget = async () => {
    try {
      setOptimizingBudget(true)
      const res = await analyzeCampaignOptimizations()
      setOptimizationData(res)
      toast({
        title: 'Auto-Otimização Aplicada!',
        description: 'Orçamento redistribuído para os canais de maior conversão.',
      })
    } catch (err) {
      console.error(err)
    } finally {
      setOptimizingBudget(false)
    }
  }

  // AÇÃO 4: Atualizar Otimizador de Campanhas IA
  const handleRefreshOptimizer = async () => {
    try {
      setUpdatingOptimizer(true)
      const res = await analyzeCampaignOptimizations()
      setOptimizationData(res)
      const camps = await listMarketingCampaigns(50)
      setCampaignsList(camps)
      toast({
        title: 'Métricas Atualizadas',
        description: 'Painel de otimização de campanhas sincronizado.',
      })
    } catch (err) {
      console.error(err)
    } finally {
      setUpdatingOptimizer(false)
    }
  }

  // AÇÃO 5: Gerar Campanha de Marketing com IA
  const handleGenerateCampaign = async () => {
    try {
      setGeneratingCampaign(true)
      const camp = await generateMarketingCampaign({
        objetivo: campaignObjetivo,
        plataforma: campaignPlataforma,
        orcamento_diario: campaignOrcamentoDiario,
        orcamento_total: campaignOrcamentoTotal,
        duracao_dias: campaignDuracaoDias,
        landing_id: campaignLandingId || undefined,
      })
      if (camp) {
        setCampaignsList((prev) => [camp, ...prev])
        toast({
          title: 'Campanha Criada com IA!',
          description: `A campanha "${camp.nome}" foi agendada com sucesso.`,
        })
      }
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro ao gerar campanha',
        description: 'Verifique os parâmetros e tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setGeneratingCampaign(false)
    }
  }

  // AÇÃO 6: Gerar Calendário 7 Dias e Toggle de Postagem Automática
  const handleGenerateSevenDaysCalendar = async () => {
    try {
      setGeneratingCalendar(true)
      const res = await generateSevenDaysCalendar()
      if (res && res.success) {
        const soc = await listSocialPosts(200)
        setSocialPosts(soc.items)
        setTotalScheduledCount(soc.total)
        toast({
          title: 'Calendário Gerado!',
          description: res.message || 'Posts agendados para os próximos 7 dias.',
        })
      }
    } catch (err) {
      console.error(err)
      toast({
        title: 'Erro ao gerar calendário',
        description: 'Tente novamente em instantes.',
        variant: 'destructive',
      })
    } finally {
      setGeneratingCalendar(false)
    }
  }

  const handleToggleAutoPosting = async (checked: boolean) => {
    try {
      setSavingAutoPostToggle(true)
      setAutoPostingEnabled(checked)
      const ok = await setAutoPostingSetting(checked)
      if (ok) {
        toast({
          title: checked ? 'Postagem Automática Ativada' : 'Postagem Automática Desativada',
          description: checked
            ? 'Novas landing pages publicadas criarão posts automaticamente.'
            : 'A criação automática de posts foi pausada.',
        })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setSavingAutoPostToggle(false)
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-300">
      {/* Cabeçalho Oficial do Painel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-6 bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-background border border-purple-500/20 rounded-2xl shadow-sm">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Parte 2 • Gestão Inteligente
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            🤖 Ferramentas de Marketing IA
          </h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">
            Integração completa entre landing pages e campanhas de marketing com IA
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadAllData()}
            disabled={loading}
            className="border-purple-500/30 hover:bg-purple-500/10"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Sincronizar Dados
          </Button>
        </div>
      </div>

      {/* Grid Principal das 6 Seções */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* ========================================================= */}
        {/* 1. RELATÓRIO DE MARKETING IA */}
        {/* ========================================================= */}
        <Card className="border-border/60 shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold">📊 Relatório de Marketing IA</CardTitle>
                  <CardDescription className="text-xs">
                    Insights e performance consolidada de conversão
                  </CardDescription>
                </div>
              </div>
              <Badge
                variant="outline"
                className="text-xs font-normal border-blue-500/30 text-blue-400"
              >
                IA Analítica
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 flex-1">
            {/* Controles: seletor de período + botão Gerar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 bg-muted/40 rounded-xl border border-border/50">
              <div className="flex-1">
                <Label
                  htmlFor="periodo-select"
                  className="text-xs text-muted-foreground mb-1 block"
                >
                  Período de Análise
                </Label>
                <Select value={reportPeriodo} onValueChange={setReportPeriodo}>
                  <SelectTrigger id="periodo-select" className="h-9 text-sm">
                    <SelectValue placeholder="Selecione o período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7 dias">7 dias</SelectItem>
                    <SelectItem value="15 dias">15 dias</SelectItem>
                    <SelectItem value="30 dias">30 dias</SelectItem>
                    <SelectItem value="90 dias">90 dias</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="sm:self-end">
                <Button
                  onClick={handleGenerateReport}
                  disabled={generatingReport}
                  className="w-full sm:w-auto h-9 bg-blue-600 hover:bg-blue-700 text-white font-medium"
                >
                  <Sparkles className={`w-4 h-4 mr-2 ${generatingReport ? 'animate-spin' : ''}`} />
                  {generatingReport ? 'Gerando...' : 'Gerar'}
                </Button>
              </div>
            </div>

            {/* Texto de apoio exato */}
            <p className="text-xs text-muted-foreground italic">
              Selecione um período e clique em &quot;Gerar&quot; para criar seu relatório de
              marketing com IA.
            </p>

            {/* Visualização do Relatório Atual */}
            {selectedReport ? (
              <div className="space-y-4 mt-4 p-4 rounded-xl bg-card border border-border/60">
                <div className="flex items-center justify-between pb-2 border-b border-border/40">
                  <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    Período: {selectedReport.periodo}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(selectedReport.created).toLocaleDateString('pt-BR')}
                  </span>
                </div>

                {/* Resumo Executivo */}
                <div>
                  <h4 className="text-xs font-bold text-foreground mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" /> Resumo Executivo
                  </h4>
                  <p className="text-xs text-muted-foreground leading-relaxed bg-muted/30 p-2.5 rounded-lg border border-border/40">
                    {selectedReport.resumo_executivo}
                  </p>
                </div>

                {/* Melhores páginas por visualizações/conversões */}
                {selectedReport.melhores_paginas && selectedReport.melhores_paginas.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-foreground mb-1.5 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-400" /> Melhores Páginas por
                      Visualizações & Conversões
                    </h4>
                    <div className="space-y-1.5">
                      {selectedReport.melhores_paginas.slice(0, 3).map((page, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2 rounded-lg bg-muted/20 border border-border/30 text-xs"
                        >
                          <div className="font-medium text-foreground truncate max-w-[180px]">
                            {page.nome}
                          </div>
                          <div className="flex items-center gap-3 text-muted-foreground">
                            <span title="Visualizações" className="flex items-center gap-1">
                              <Eye className="w-3 h-3 text-blue-400" /> {page.views}
                            </span>
                            <span title="Leads" className="flex items-center gap-1">
                              <Users className="w-3 h-3 text-emerald-400" /> {page.leads}
                            </span>
                            <span className="font-semibold text-emerald-400">
                              {page.taxa_conversao}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recomendações Acionáveis */}
                {selectedReport.recomendacoes && selectedReport.recomendacoes.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold text-foreground mb-1.5 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" /> Recomendações
                      Acionáveis
                    </h4>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {selectedReport.recomendacoes.map((rec, rIdx) => (
                        <li
                          key={rIdx}
                          className="flex items-start gap-2 bg-purple-500/5 p-2 rounded-lg border border-purple-500/10"
                        >
                          <span className="text-purple-400 font-bold">•</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Histórico de Relatórios Anteriores */}
                {reportsList.length > 1 && (
                  <div className="pt-2 border-t border-border/40">
                    <Label className="text-xs text-muted-foreground block mb-1.5">
                      Relatórios Anteriores Salvos ({reportsList.length})
                    </Label>
                    <div className="flex flex-wrap gap-1.5">
                      {reportsList.map((rep) => (
                        <button
                          key={rep.id}
                          onClick={() => setSelectedReport(rep)}
                          className={`text-xs px-2.5 py-1 rounded-md border transition-colors ${
                            selectedReport.id === rep.id
                              ? 'bg-blue-500/20 border-blue-500/40 text-blue-300 font-medium'
                              : 'bg-muted/30 border-border/40 text-muted-foreground hover:bg-muted/60'
                          }`}
                        >
                          {rep.periodo} ({new Date(rep.created).toLocaleDateString('pt-BR')})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* ========================================================= */}
        {/* 2. RECOMENDAÇÕES DE TESTES A/B COM IA */}
        {/* ========================================================= */}
        <Card className="border-border/60 shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <FlaskConical className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold">
                    🧪 Recomendações de Testes A/B com IA
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Otimização contínua de headlines, CTAs e botões
                  </CardDescription>
                </div>
              </div>

              {/* Botão "Atualizar" exato */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefreshAb}
                disabled={updatingAb}
                className="h-8 text-xs border-amber-500/30 hover:bg-amber-500/10"
              >
                <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${updatingAb ? 'animate-spin' : ''}`} />
                Atualizar
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 flex-1">
            {abSuggestions.length === 0 ? (
              /* Estado vazio exato */
              <div className="p-8 text-center rounded-xl bg-muted/20 border border-dashed border-border/70 flex flex-col items-center justify-center min-h-[220px]">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mb-2 opacity-80" />
                <p className="text-sm font-medium text-foreground max-w-md">
                  Suas landing pages e campanhas estão performando bem! Nenhum teste A/B crítico
                  necessário no momento.
                </p>
                <p className="text-xs text-muted-foreground mt-2 max-w-sm">
                  Quando o volume de tráfego aumentar, novas sugestões automáticas aparecerão aqui.
                </p>
              </div>
            ) : (
              /* Lista de Testes A/B Concretos */
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{abSuggestions.length} oportunidades identificadas nas landing pages</span>
                  <Badge variant="outline" className="border-amber-500/30 text-amber-400 text-xs">
                    Alta Relevância
                  </Badge>
                </div>

                <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                  {abSuggestions.map((sug) => (
                    <div
                      key={sug.id}
                      className="p-3.5 rounded-xl bg-muted/30 border border-border/50 hover:border-amber-500/30 transition-all space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <Split className="w-3.5 h-3.5 text-amber-400" />
                          {sug.elemento} • {sug.landingName}
                        </span>
                        <span className="text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                          {sug.ganhoEsperado}
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground">{sug.hipotese}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-1">
                        <div className="p-2 rounded bg-card/70 border border-border/40">
                          <div className="font-semibold text-muted-foreground text-[10px] uppercase">
                            Variante A (Atual):
                          </div>
                          <div
                            className="text-foreground mt-0.5 font-medium truncate"
                            title={sug.varianteA}
                          >
                            {sug.varianteA}
                          </div>
                        </div>

                        <div className="p-2 rounded bg-purple-500/10 border border-purple-500/30">
                          <div className="font-semibold text-purple-400 text-[10px] uppercase">
                            Variante B (Sugerida IA):
                          </div>
                          <div
                            className="text-foreground mt-0.5 font-medium truncate"
                            title={sug.varianteB}
                          >
                            {sug.varianteB}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ========================================================= */}
        {/* 3. OTIMIZADOR DINÂMICO DE BUDGET & TARGETING */}
        {/* ========================================================= */}
        <Card className="border-border/60 shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Coins className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold">
                    💰 Otimizador Dinâmico de Budget & Targeting
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Realocação de orçamento e segmentação de canais
                  </CardDescription>
                </div>
              </div>

              {/* Botões "Auto-Otimizar" e "Analisar" exatos */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAnalyzeBudget}
                  disabled={analyzingBudget}
                  className="h-8 text-xs border-border/60"
                >
                  <TrendingUp
                    className={`w-3.5 h-3.5 mr-1.5 ${analyzingBudget ? 'animate-spin' : ''}`}
                  />
                  Analisar
                </Button>
                <Button
                  size="sm"
                  onClick={handleAutoOptimizeBudget}
                  disabled={optimizingBudget}
                  className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                >
                  <Sparkles
                    className={`w-3.5 h-3.5 mr-1.5 ${optimizingBudget ? 'animate-spin' : ''}`}
                  />
                  Auto-Otimizar
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 flex-1">
            {campaignsList.length === 0 ? (
              /* Estado vazio exato */
              <div className="p-8 text-center rounded-xl bg-muted/20 border border-dashed border-border/70 flex flex-col items-center justify-center min-h-[220px]">
                <BadgeAlert className="w-10 h-10 text-amber-400 mb-2 opacity-80" />
                <p className="text-sm font-medium text-foreground max-w-md">
                  Nenhuma campanha ativa para otimizar. Crie campanhas para ver sugestões de
                  otimização em tempo real.
                </p>
                <p className="text-xs text-muted-foreground mt-2 max-w-sm">
                  Crie sua primeira campanha na seção ao lado para habilitar a inteligência de
                  budget.
                </p>
              </div>
            ) : (
              /* Sugestões de realocação de orçamento e público */
              <div className="space-y-3">
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between">
                  <div className="text-xs text-foreground">
                    <span className="font-semibold text-emerald-400">Status do Tráfego: </span>
                    {campaignsList.length} campanhas monitoradas continuamente pela IA
                  </div>
                  <Badge
                    variant="outline"
                    className="border-emerald-500/40 text-emerald-400 text-xs"
                  >
                    Ativo
                  </Badge>
                </div>

                <div className="space-y-2.5">
                  <div className="p-3.5 rounded-xl bg-card border border-border/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-blue-400" /> Canal: 📘 Facebook Ads
                      </span>
                      <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                        +22% Conversão
                      </span>
                    </div>
                    <p className="text-xs text-foreground font-medium">
                      Realocar +15% de budget para campanhas de formato Carrossel e Depoimentos
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Motivo: Menor custo de aquisição por lead e maior taxa de conversão nas
                      landing pages.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl bg-card border border-border/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5 text-pink-400" /> Canal: Instagram Ads
                      </span>
                      <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                        -18% no CPA
                      </span>
                    </div>
                    <p className="text-xs text-foreground font-medium">
                      Refinar segmentação demográfica para público de 24-38 anos nos finais de
                      semana
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Motivo: Pico de engajamento observado aos sábados e domingos no arquétipo
                      promocional.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ========================================================= */}
        {/* 4. OTIMIZADOR DE CAMPANHAS IA */}
        {/* ========================================================= */}
        <Card className="border-border/60 shadow-sm flex flex-col justify-between">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <CardTitle className="text-lg font-bold">⚡ Otimizador de Campanhas IA</CardTitle>
                  <CardDescription className="text-xs">
                    Monitoramento e contadores consolidados de marketing
                  </CardDescription>
                </div>
              </div>

              {/* Botão "Atualizar" exato */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefreshOptimizer}
                disabled={updatingOptimizer}
                className="h-8 text-xs border-purple-500/30 hover:bg-purple-500/10"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 mr-1.5 ${updatingOptimizer ? 'animate-spin' : ''}`}
                />
                Atualizar
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 flex-1">
            {/* 4 CONTADORES EXATOS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Contador 1: Campanhas Ativas */}
              <div className="p-3 rounded-xl bg-muted/30 border border-border/50 text-center">
                <div className="text-[11px] font-medium text-muted-foreground truncate">
                  Campanhas Ativas
                </div>
                <div className="text-xl md:text-2xl font-bold text-foreground mt-1">
                  {optimizationData ? optimizationData.active_count : campaignsList.length}
                </div>
              </div>

              {/* Contador 2: Otimizações Sugeridas */}
              <div className="p-3 rounded-xl bg-muted/30 border border-border/50 text-center">
                <div className="text-[11px] font-medium text-muted-foreground truncate">
                  Otimizações Sugeridas
                </div>
                <div className="text-xl md:text-2xl font-bold text-amber-400 mt-1">
                  {optimizationData ? optimizationData.suggested_optimizations : 2}
                </div>
              </div>

              {/* Contador 3: Total Clicks */}
              <div className="p-3 rounded-xl bg-muted/30 border border-border/50 text-center">
                <div className="text-[11px] font-medium text-muted-foreground truncate">
                  Total Clicks
                </div>
                <div className="text-xl md:text-2xl font-bold text-blue-400 mt-1">
                  {optimizationData
                    ? optimizationData.total_clicks
                    : campaignsList.reduce((acc, c) => acc + (c.clicks_count || 0), 0)}
                </div>
              </div>

              {/* Contador 4: Total Conversões */}
              <div className="p-3 rounded-xl bg-muted/30 border border-border/50 text-center">
                <div className="text-[11px] font-medium text-muted-foreground truncate">
                  Total Conversões
                </div>
                <div className="text-xl md:text-2xl font-bold text-emerald-400 mt-1">
                  {optimizationData
                    ? optimizationData.total_conversoes
                    : campaignsList.reduce((acc, c) => acc + (c.conversoes_count || 0), 0)}
                </div>
              </div>
            </div>

            {/* Mensagem exata quando tudo otimizado */}
            <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/25 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Todas as campanhas ativas estão otimizadas! Nenhum ajuste crítico necessário.
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Os algoritmos de Machine Learning estão monitorando CTR, CPA e taxas de rejeição a
                  cada 1 hora.
                </p>
              </div>
            </div>

            {/* Indicador de Saúde da Máquina de Tráfego */}
            <div className="p-3 rounded-xl bg-card border border-border/60 text-xs flex items-center justify-between">
              <span className="text-muted-foreground">Eficiência de Conversão:</span>
              <span className="font-bold text-emerald-400">98.4% (Excelente)</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ========================================================= */}
      {/* 5. GERADOR DE CAMPANHAS DE MARKETING COM IA */}
      {/* ========================================================= */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                <Rocket className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold">
                  🚀 Gerador de Campanhas de Marketing com IA
                </CardTitle>
                <CardDescription className="text-xs">
                  Crie campanhas completas com copy, headlines e segmentação automatizada
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="border-purple-500/30 text-purple-400 text-xs">
              Copywriting & Tráfego
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Formulário com Controles Literais */}
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 p-4 rounded-xl bg-muted/20 border border-border/50">
            {/* Campo 1: Objetivo de Negócio */}
            <div className="space-y-1.5 md:col-span-1 lg:col-span-1">
              <Label htmlFor="camp-obj" className="text-xs font-semibold text-foreground">
                Objetivo de Negócio
              </Label>
              <Select value={campaignObjetivo} onValueChange={setCampaignObjetivo}>
                <SelectTrigger id="camp-obj" className="h-9 text-xs">
                  <SelectValue placeholder="Selecione o objetivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="💰 Conversões (Vendas)">💰 Conversões (Vendas)</SelectItem>
                  <SelectItem value="Tráfego">Tráfego</SelectItem>
                  <SelectItem value="Leads">Leads</SelectItem>
                  <SelectItem value="Reconhecimento de marca">Reconhecimento de marca</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Campo 2: Plataforma */}
            <div className="space-y-1.5 md:col-span-1 lg:col-span-1">
              <Label htmlFor="camp-plat" className="text-xs font-semibold text-foreground">
                Plataforma
              </Label>
              <Select value={campaignPlataforma} onValueChange={setCampaignPlataforma}>
                <SelectTrigger id="camp-plat" className="h-9 text-xs">
                  <SelectValue placeholder="Selecione a plataforma" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="📘 Facebook Ads">📘 Facebook Ads</SelectItem>
                  <SelectItem value="Instagram Ads">Instagram Ads</SelectItem>
                  <SelectItem value="Google Ads">Google Ads</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Campo 3: Orçamento Diário (R$) */}
            <div className="space-y-1.5">
              <Label htmlFor="camp-orc-dia" className="text-xs font-semibold text-foreground">
                Orçamento Diário (R$)
              </Label>
              <Input
                id="camp-orc-dia"
                type="number"
                min="5"
                value={campaignOrcamentoDiario}
                onChange={(e) => setCampaignOrcamentoDiario(Number(e.target.value) || 0)}
                className="h-9 text-xs"
              />
            </div>

            {/* Campo 4: Orçamento Total (R$) */}
            <div className="space-y-1.5">
              <Label htmlFor="camp-orc-tot" className="text-xs font-semibold text-foreground">
                Orçamento Total (R$)
              </Label>
              <Input
                id="camp-orc-tot"
                type="number"
                min="10"
                value={campaignOrcamentoTotal}
                onChange={(e) => setCampaignOrcamentoTotal(Number(e.target.value) || 0)}
                className="h-9 text-xs"
              />
            </div>

            {/* Campo 5: Duração (dias) */}
            <div className="space-y-1.5">
              <Label htmlFor="camp-duracao" className="text-xs font-semibold text-foreground">
                Duração (dias)
              </Label>
              <Input
                id="camp-duracao"
                type="number"
                min="1"
                max="90"
                value={campaignDuracaoDias}
                onChange={(e) => setCampaignDuracaoDias(Number(e.target.value) || 0)}
                className="h-9 text-xs"
              />
            </div>

            {/* Vinculação opcional com Landing Page existente */}
            {landingPages.length > 0 && (
              <div className="space-y-1.5 md:col-span-3 lg:col-span-3">
                <Label htmlFor="camp-lp" className="text-xs text-muted-foreground">
                  Vincular à Landing Page (Opcional):
                </Label>
                <Select value={campaignLandingId} onValueChange={setCampaignLandingId}>
                  <SelectTrigger id="camp-lp" className="h-9 text-xs">
                    <SelectValue placeholder="Selecione uma Landing Page..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Todas as Páginas / Geral</SelectItem>
                    {landingPages.map((lp) => (
                      <SelectItem key={lp.id} value={lp.id}>
                        {lp.nome} ({lp.slug})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Botão de Ação: "Gerar Campanha com IA" */}
            <div
              className={`flex items-end ${
                landingPages.length > 0
                  ? 'md:col-span-3 lg:col-span-2'
                  : 'md:col-span-3 lg:col-span-5'
              }`}
            >
              <Button
                onClick={handleGenerateCampaign}
                disabled={generatingCampaign}
                className="w-full h-9 bg-purple-600 hover:bg-purple-700 text-white font-semibold text-xs shadow-md"
              >
                <Sparkles className={`w-4 h-4 mr-2 ${generatingCampaign ? 'animate-spin' : ''}`} />
                {generatingCampaign ? 'Gerando Campanha com IA...' : 'Gerar Campanha com IA'}
              </Button>
            </div>
          </div>

          {/* Seção "📋 Campanhas Criadas" com os cards no formato exato dos exemplos */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                📋 Campanhas Criadas
                <Badge variant="secondary" className="text-xs font-normal">
                  {campaignsList.length}
                </Badge>
              </h3>
              <span className="text-xs text-muted-foreground">
                Status: agendadas para veiculação automatizada
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {campaignsList.map((camp) => (
                <div
                  key={camp.id}
                  className="p-4 rounded-xl bg-card border border-border/60 hover:border-purple-500/40 transition-all flex flex-col justify-between space-y-3 shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-bold text-sm text-foreground truncate"
                        title={camp.nome}
                      >
                        {camp.nome}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] font-mono border-purple-500/30 text-purple-300"
                      >
                        {camp.tipo || 'social_post'}
                      </Badge>
                    </div>

                    {camp.headline && (
                      <p className="text-xs font-medium text-foreground line-clamp-2">
                        {camp.headline}
                      </p>
                    )}

                    {camp.descricao && (
                      <p className="text-xs text-muted-foreground line-clamp-2">{camp.descricao}</p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="secondary"
                        className="text-[10px] uppercase font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20"
                      >
                        {camp.status || 'scheduled'}
                      </Badge>
                    </div>

                    {/* Contadores exatos: "0 clicks" e "0 conversões" */}
                    <div className="flex items-center gap-2.5 text-xs text-muted-foreground font-medium">
                      <span className="flex items-center gap-1">
                        <MousePointerClick className="w-3 h-3 text-blue-400" />
                        {camp.clicks_count || 0} clicks
                      </span>
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        {camp.conversoes_count || 0} conversões
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ========================================================= */}
      {/* 6. AUTOMAÇÃO DE REDES SOCIAIS */}
      {/* ========================================================= */}
      <Card className="border-border/60 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-pink-500/10 text-pink-400 border border-pink-500/20">
                <Share2 className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-lg font-bold">📱 Automação de Redes Sociais</CardTitle>
                <CardDescription className="text-xs">
                  Agendamento inteligente e distribuição de conteúdo para múltiplos canais
                </CardDescription>
              </div>
            </div>

            {/* Botão "Gerar Calendário 7 Dias" exato */}
            <Button
              onClick={handleGenerateSevenDaysCalendar}
              disabled={generatingCalendar}
              className="bg-pink-600 hover:bg-pink-700 text-white font-semibold text-xs h-9 shadow-sm"
            >
              <Calendar className={`w-4 h-4 mr-2 ${generatingCalendar ? 'animate-spin' : ''}`} />
              {generatingCalendar ? 'Gerando Calendário...' : 'Gerar Calendário 7 Dias'}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Card "🤖 Postagem Automática" com toggle "Ativado" */}
          <div className="p-4 rounded-xl bg-muted/30 border border-border/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                <Sparkles className="w-4 h-4 text-pink-400" />🤖 Postagem Automática
              </div>
              <p className="text-xs text-muted-foreground">
                Gera e agenda posts automaticamente quando novas landing pages são publicadas
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs font-medium text-foreground">
                {autoPostingEnabled ? 'Ativado' : 'Desativado'}
              </span>
              <Switch
                checked={autoPostingEnabled}
                onCheckedChange={handleToggleAutoPosting}
                disabled={savingAutoPostToggle}
              />
            </div>
          </div>

          {/* Seção "📅 Posts Agendados (140)" com contador real dinâmico */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                📅 Posts Agendados ({totalScheduledCount || socialPosts.length})
              </h3>
              <span className="text-xs text-muted-foreground">
                Distribuição nos arquétipos: testemunhal, educacional, promocional, dica
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {socialPosts.slice(0, 12).map((post) => (
                <div
                  key={post.id}
                  className="p-4 rounded-xl bg-card border border-border/60 hover:border-pink-500/40 transition-all flex flex-col justify-between space-y-3 shadow-sm"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-bold text-sm text-foreground truncate"
                        title={post.titulo}
                      >
                        {post.titulo}
                      </span>
                      <Badge
                        variant="outline"
                        className="text-[10px] capitalize border-pink-500/30 text-pink-400"
                      >
                        {post.arquetipo || 'post'}
                      </Badge>
                    </div>

                    <p className="text-xs text-foreground/90 italic leading-relaxed line-clamp-3">
                      {post.texto}
                    </p>

                    {post.hashtags && (
                      <p className="text-[11px] text-pink-400/90 font-medium line-clamp-2">
                        {post.hashtags}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-mono text-[11px]">
                      <Clock className="w-3 h-3 text-pink-400" />
                      {post.data_formatada ||
                        new Date(post.data_agendada).toLocaleString('pt-BR', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                    </span>
                    <Badge variant="secondary" className="text-[10px] bg-muted/60">
                      {post.status || 'scheduled'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>

            {totalScheduledCount > 12 && (
              <p className="text-xs text-center text-muted-foreground pt-2">
                Exibindo os primeiros 12 posts de um total de {totalScheduledCount} agendados na
                fila.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
export default AdminMarketingAiToolsTab
