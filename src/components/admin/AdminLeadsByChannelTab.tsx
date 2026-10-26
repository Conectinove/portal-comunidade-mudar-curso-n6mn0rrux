import React, { useState, useEffect, useMemo } from 'react'
import {
  Users,
  TrendingUp,
  Download,
  Calendar,
  Search,
  Filter,
  BarChart3,
  Layers,
  Sparkles,
  RefreshCw,
  Building2,
  FileSpreadsheet,
  Globe2,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/hooks/use-toast'
import {
  fetchLeadsByChannelReport,
  type LeadsByChannelReport,
} from '@/services/leadsByChannelService'
import {
  getScoreTierBadgeStyle,
  notifyAdminMasterHotLead,
  type LeadScoreTier,
} from '@/services/leadScoringService'

export function AdminLeadsByChannelTab() {
  const [loading, setLoading] = useState(true)
  const [daysRange, setDaysRange] = useState<7 | 14 | 30>(30)
  const [report, setReport] = useState<LeadsByChannelReport | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [channelFilter, setChannelFilter] = useState('all')
  const [scoreTierFilter, setScoreTierFilter] = useState('all')

  const loadData = async () => {
    setLoading(true)
    try {
      const data = await fetchLeadsByChannelReport({ daysRange })
      setReport(data)
    } catch {
      toast({
        title: 'Erro ao carregar relatório',
        description: 'Não foi possível consolidar os leads por canal.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [daysRange])

  // Filtragem dos leads da tabela
  const filteredLeads = useMemo(() => {
    if (!report) return []
    return report.leads.filter((item) => {
      const matchesSearch =
        !searchTerm.trim() ||
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.campaign.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.materialFormat.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.channelLabel.toLowerCase().includes(searchTerm.toLowerCase())

      const matchesChannel = channelFilter === 'all' || item.channel === channelFilter
      const matchesScoreTier = scoreTierFilter === 'all' || item.scoreTier === scoreTierFilter

      return matchesSearch && matchesChannel && matchesScoreTier
    })
  }, [report, searchTerm, channelFilter, scoreTierFilter])

  // Pipeline de leads (contagem por faixa e lead mais quente)
  const allLeads = report?.leads || []
  const pipelineCounts = {
    muitoQuente: allLeads.filter((l) => l.scoreTier === 'Muito Quente').length,
    quente: allLeads.filter((l) => l.scoreTier === 'Quente').length,
    morno: allLeads.filter((l) => l.scoreTier === 'Morno').length,
    frio: allLeads.filter((l) => l.scoreTier === 'Frio').length,
  }
  const topHottestLead = [...allLeads].sort((a, b) => (b.score || 0) - (a.score || 0))[0] || null

  // Exportação CSV com WhatsApp Mascarado
  const handleExportCsv = () => {
    if (!report || report.leads.length === 0) {
      toast({ title: 'Nenhum lead para exportar' })
      return
    }

    const headers = [
      'Tipo',
      'Nome/Contato',
      'WhatsApp (Mascarado)',
      'E-mail (Mascarado)',
      'Canal de Origem',
      'Mídia (UTM Medium)',
      'Campanha (UTM Campaign)',
      'Formato / Material',
      'Data de Captura',
    ]

    const rows = filteredLeads.map((l) => [
      `"${l.typeLabel}"`,
      `"${l.name.replace(/"/g, '""')}"`,
      `"${l.maskedPhone}"`,
      `"${l.emailMasked}"`,
      `"${l.channelLabel}"`,
      `"${l.medium}"`,
      `"${l.campaign}"`,
      `"${l.materialFormat}"`,
      `"${new Date(l.created).toLocaleString('pt-BR')}"`,
    ])

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `relatorio_leads_por_canal_${daysRange}dias.csv`
    link.click()
    URL.revokeObjectURL(url)

    toast({
      title: 'CSV Exportado com sucesso!',
      description: 'Telefones e e-mails foram preservados com máscara de proteção de dados.',
    })
  }

  return (
    <div className="space-y-6">
      {/* Topo / Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-pink-500 text-white shadow-sm">
              <Globe2 className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-foreground">
                  Relatório de Leads por Canal de Origem
                </h2>
                <Badge className="bg-violet-600 text-white font-bold text-[10px]">B2C + B2B</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Segmentação de <code className="font-mono">creative_leads</code> e{' '}
                <code className="font-mono">company_registrations</code> por UTMs e canais de
                tráfego.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {/* Seletor 7/14/30 dias */}
          <div className="flex items-center bg-muted/70 p-1 rounded-xl text-xs font-bold border border-border">
            <button
              onClick={() => setDaysRange(7)}
              className={`px-3 py-1 rounded-lg transition-all ${
                daysRange === 7
                  ? 'bg-background text-foreground shadow-xs font-black'
                  : 'text-muted-foreground'
              }`}
            >
              7 dias
            </button>
            <button
              onClick={() => setDaysRange(14)}
              className={`px-3 py-1 rounded-lg transition-all ${
                daysRange === 14
                  ? 'bg-background text-foreground shadow-xs font-black'
                  : 'text-muted-foreground'
              }`}
            >
              14 dias
            </button>
            <button
              onClick={() => setDaysRange(30)}
              className={`px-3 py-1 rounded-lg transition-all ${
                daysRange === 30
                  ? 'bg-background text-foreground shadow-xs font-black'
                  : 'text-muted-foreground'
              }`}
            >
              30 dias
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={loading || !report || report.leads.length === 0}
            className="rounded-xl text-xs font-bold gap-1.5 h-9"
          >
            <Download className="h-3.5 w-3.5 text-muted-foreground" />
            Exportar CSV
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="rounded-xl text-xs font-bold gap-1.5 h-9"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="p-12 text-center space-y-3 bg-card border-border/70">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-violet-600" />
          <p className="text-xs text-muted-foreground font-bold">
            Consolidando leads por canal de origem e campanhas...
          </p>
        </Card>
      ) : report ? (
        <>
          {/* PAINEL RESUMO PIPELINE DE LEADS (FRENTE 2) */}
          <Card className="p-5 rounded-2xl border bg-gradient-to-br from-card via-card to-violet-500/5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">
                    Pipeline de Lead Scoring
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Classificação 0–100 baseada em sinais reais (campanhas pagas, navegação no
                    portal, eventos e B2B).
                  </p>
                </div>
              </div>
              {topHottestLead && (
                <div className="flex items-center gap-2 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 px-3 py-1.5 rounded-xl">
                  <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                    🔥 Lead Mais Quente:
                  </span>
                  <span className="text-xs font-black text-foreground">{topHottestLead.name}</span>
                  <Badge className="bg-rose-600 text-white font-black text-[10px] h-5">
                    {topHottestLead.score || 95} pts
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      const ok = await notifyAdminMasterHotLead({
                        id: topHottestLead.id,
                        name: topHottestLead.name,
                        score: topHottestLead.score || 95,
                        source: topHottestLead.channelLabel,
                      })
                      if (ok) {
                        toast({
                          title: 'Notificação enviada! 🔥',
                          description: 'Admin Master foi alertado sobre este lead no portal.',
                        })
                      }
                    }}
                    className="h-6 px-2 text-[10px] font-bold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 rounded-lg"
                  >
                    Notificar Admin
                  </Button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div
                onClick={() =>
                  setScoreTierFilter(scoreTierFilter === 'Muito Quente' ? 'all' : 'Muito Quente')
                }
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  scoreTierFilter === 'Muito Quente'
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 ring-1 ring-rose-500'
                    : 'bg-card/70 hover:bg-card border-border'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-700 dark:text-rose-400">
                    Muito Quente (90+)
                  </span>
                  <span className="h-2 w-2 rounded-full bg-rose-600 animate-pulse" />
                </div>
                <div className="text-2xl font-black text-foreground mt-1">
                  {pipelineCounts.muitoQuente}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  Prontos para fechamento
                </div>
              </div>

              <div
                onClick={() => setScoreTierFilter(scoreTierFilter === 'Quente' ? 'all' : 'Quente')}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  scoreTierFilter === 'Quente'
                    ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 ring-1 ring-orange-500'
                    : 'bg-card/70 hover:bg-card border-border'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-orange-700 dark:text-orange-400">
                    Quente (70–89)
                  </span>
                  <span className="h-2 w-2 rounded-full bg-orange-500" />
                </div>
                <div className="text-2xl font-black text-foreground mt-1">
                  {pipelineCounts.quente}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Alto engajamento</div>
              </div>

              <div
                onClick={() => setScoreTierFilter(scoreTierFilter === 'Morno' ? 'all' : 'Morno')}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  scoreTierFilter === 'Morno'
                    ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 ring-1 ring-amber-500'
                    : 'bg-card/70 hover:bg-card border-border'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
                    Morno (40–69)
                  </span>
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                </div>
                <div className="text-2xl font-black text-foreground mt-1">
                  {pipelineCounts.morno}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Interesse moderado</div>
              </div>

              <div
                onClick={() => setScoreTierFilter(scoreTierFilter === 'Frio' ? 'all' : 'Frio')}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  scoreTierFilter === 'Frio'
                    ? 'border-slate-500 bg-slate-50 dark:bg-slate-950/40 ring-1 ring-slate-500'
                    : 'bg-card/70 hover:bg-card border-border'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-400">
                    Frio (0–39)
                  </span>
                  <span className="h-2 w-2 rounded-full bg-slate-400" />
                </div>
                <div className="text-2xl font-black text-foreground mt-1">
                  {pipelineCounts.frio}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">Nutrição inicial</div>
              </div>
            </div>
          </Card>

          {/* 1. KPIS NO TOPO */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Total de Leads
                </span>
                <Users className="h-4 w-4 text-violet-600" />
              </div>
              <div className="text-2xl font-black text-foreground">{report.totalLeads}</div>
              <p className="text-[10px] text-muted-foreground font-medium">
                Base histórica unificada
              </p>
            </Card>

            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Leads no Período
                </span>
                <Calendar className="h-4 w-4 text-pink-600" />
              </div>
              <div className="text-2xl font-black text-foreground">{report.leadsInPeriod}</div>
              <p className="text-[10px] text-pink-600 font-bold">Últimos {daysRange} dias</p>
            </Card>

            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">Canal Líder</span>
                <Sparkles className="h-4 w-4 text-amber-500" />
              </div>
              <div
                className="text-lg font-black text-foreground truncate"
                title={report.topChannel.name}
              >
                {report.topChannel.name}
              </div>
              <p className="text-[10px] text-amber-600 font-bold">
                {report.topChannel.count} leads ({report.topChannel.percentage}%)
              </p>
            </Card>

            <Card className="p-4 rounded-2xl border-violet-200 dark:border-violet-900 bg-gradient-to-br from-violet-50/50 to-pink-50/30 dark:from-violet-950/20 dark:to-pink-950/10 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-violet-700 dark:text-violet-300">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Conversão Estimada
                </span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {report.channelsBreakdown[0]?.conversionRateEstimated || 0}%
              </div>
              <p className="text-[10px] text-muted-foreground font-medium">
                Taxa média de preenchimento
              </p>
            </Card>
          </div>

          {/* 2. GRÁFICO DE TENDÊNCIA DIÁRIA */}
          <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs space-y-4 bg-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-foreground flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-violet-600" />
                  Evolução Diária de Captação ({daysRange} dias)
                </h3>
                <p className="text-xs text-muted-foreground">
                  Novos cadastros de Carreiras e Parcerias B2B capturados a cada dia
                </p>
              </div>
              <span className="text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/60 px-3 py-1 rounded-full border border-violet-200/50 self-start sm:self-auto">
                Pico diário: {Math.max(...report.dailyTrend.map((t) => t.count), 0)} leads
              </span>
            </div>

            <div className="h-40 flex items-end gap-1 sm:gap-2 pt-6 pb-2 border-b border-border/60">
              {report.dailyTrend.map((item, idx) => (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center gap-1 group relative h-full justify-end"
                >
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-slate-900 text-white text-[10px] font-bold py-0.5 px-1.5 rounded pointer-events-none whitespace-nowrap z-20">
                    {item.displayDate}: {item.count} leads
                  </div>
                  <div
                    style={{ height: `${Math.max(6, item.heightPct)}%` }}
                    className="w-full rounded-t-md bg-gradient-to-t from-violet-600 to-pink-500 hover:from-violet-700 hover:to-pink-600 transition-all cursor-pointer shadow-xs"
                  />
                  <span className="text-[9px] text-muted-foreground hidden sm:block truncate w-full text-center">
                    {item.displayDate}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {/* 3. DOIS BLOCOS: DESEMPENHO POR CANAL (%) & DRILL-DOWN POR CAMPANHA */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Canais com % do Total */}
            <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs space-y-4 bg-card">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-sm font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                  <Layers className="h-4 w-4 text-violet-600" />
                  Distribuição de Leads por Canal
                </h3>
                <span className="text-xs font-bold text-muted-foreground">
                  {report.channelsBreakdown.length} canais
                </span>
              </div>

              {report.channelsBreakdown.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  Nenhum lead com canal registrado no período.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {report.channelsBreakdown.map((ch, i) => (
                    <div key={ch.channelKey} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="w-5 text-[11px] font-black text-muted-foreground">
                            #{i + 1}
                          </span>
                          <strong className="text-foreground">{ch.label}</strong>
                        </div>
                        <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
                          {ch.leadsCount} leads ({ch.percentageOfTotal}%)
                        </span>
                      </div>
                      <Progress value={ch.percentageOfTotal} className="h-2 rounded-full" />
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Drill-down por Campanha (utm_campaign) */}
            <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs space-y-4 bg-card">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="text-sm font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-pink-600" />
                  Drill-Down por Campanha (utm_campaign)
                </h3>
                <span className="text-xs font-bold text-muted-foreground">Top Campanhas</span>
              </div>

              {report.campaignsBreakdown.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center">
                  Nenhuma campanha UTM identificada nos leads.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-[290px] overflow-y-auto pr-1">
                  {report.campaignsBreakdown.map((camp, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border bg-card/60 flex items-center justify-between text-xs"
                    >
                      <div className="space-y-0.5">
                        <span className="font-mono font-bold text-foreground block">
                          {camp.campaign}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Canal: {camp.channel}
                        </span>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="font-bold text-xs">
                          {camp.leadsCount} leads
                        </Badge>
                        <span className="text-[10px] text-muted-foreground block mt-0.5">
                          {camp.percentage}% do período
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* 4. TABELA DE LEADS DETALHADA COM WHATSAPP MASCARADO */}
          <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs space-y-4 bg-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="text-base font-black text-foreground flex items-center gap-2">
                  <Users className="h-4 w-4 text-purple-600" />
                  Listagem Detalhada de Leads Capturados
                </h3>
                <p className="text-xs text-muted-foreground">
                  WhatsApp mascarado no formato <code className="font-mono">
                    (XX) 98***-**12
                  </code>{' '}
                  para conformidade e segurança.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Filtro por Faixa de Score */}
                <Select value={scoreTierFilter} onValueChange={setScoreTierFilter}>
                  <SelectTrigger className="w-40 h-8 text-xs font-bold rounded-xl">
                    <SelectValue placeholder="Faixa de Score" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as Faixas</SelectItem>
                    <SelectItem value="Muito Quente">🔥 Muito Quente (90+)</SelectItem>
                    <SelectItem value="Quente">Quente (70–89)</SelectItem>
                    <SelectItem value="Morno">Morno (40–69)</SelectItem>
                    <SelectItem value="Frio">Frio (0–39)</SelectItem>
                  </SelectContent>
                </Select>

                {/* Filtro por Canal */}
                <Select value={channelFilter} onValueChange={setChannelFilter}>
                  <SelectTrigger className="w-44 h-8 text-xs font-bold rounded-xl">
                    <SelectValue placeholder="Todos os Canais" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Canais</SelectItem>
                    {report.channelsBreakdown.map((ch) => (
                      <SelectItem key={ch.channelKey} value={ch.channelKey}>
                        {ch.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Busca */}
                <div className="relative w-48 sm:w-56">
                  <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Buscar nome, campanha..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 h-8 text-xs rounded-xl"
                  />
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b text-[11px] font-bold text-muted-foreground uppercase">
                    <th className="py-2.5 px-3">Lead / Contato</th>
                    <th className="py-2.5 px-3">Score & Faixa</th>
                    <th className="py-2.5 px-3">WhatsApp Mascarado</th>
                    <th className="py-2.5 px-3">Canal de Origem</th>
                    <th className="py-2.5 px-3">Campanha</th>
                    <th className="py-2.5 px-3">Formato / Tipo</th>
                    <th className="py-2.5 px-3">Data</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredLeads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        Nenhum lead encontrado com os filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredLeads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-muted/40 transition">
                        <td className="py-3 px-3">
                          <strong className="block text-foreground">{lead.name}</strong>
                          <span className="text-[10px] text-muted-foreground">
                            {lead.emailMasked}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          {(() => {
                            const tier = (lead.scoreTier || 'Frio') as LeadScoreTier
                            const style = getScoreTierBadgeStyle(tier)
                            const scoreVal = lead.score !== undefined ? lead.score : 35
                            return (
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs font-black text-foreground min-w-[24px]">
                                  {scoreVal}
                                </span>
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] px-1.5 py-0.5 rounded-lg border ${style.badgeClass}`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full mr-1 ${style.dotClass}`}
                                  />
                                  {tier}
                                </Badge>
                              </div>
                            )
                          })()}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-foreground">
                          {lead.maskedPhone}
                        </td>
                        <td className="py-3 px-3">
                          <Badge
                            variant="outline"
                            className="text-[10px] font-bold border-violet-200"
                          >
                            {lead.channelLabel}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 font-mono text-[11px] text-muted-foreground">
                          {lead.campaign}
                        </td>
                        <td className="py-3 px-3">
                          <span className="text-[11px] font-medium text-foreground">
                            {lead.materialFormat}
                          </span>
                          <span className="block text-[9px] text-muted-foreground">
                            {lead.typeLabel}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-muted-foreground whitespace-nowrap">
                          {new Date(lead.created).toLocaleDateString('pt-BR')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : null}
    </div>
  )
}

export default AdminLeadsByChannelTab
