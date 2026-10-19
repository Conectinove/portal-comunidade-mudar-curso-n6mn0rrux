import React, { useState, useEffect } from 'react'
import {
  TrendingUp,
  Percent,
  DollarSign,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Filter,
  Calendar,
  Layers,
  Sparkles,
  Share2,
  Instagram,
  Search,
  CheckCircle2,
  Pencil,
  X,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { toast } from 'sonner'
import {
  getCrmKpiSummary,
  listCrmGoals,
  saveDefaultGoal,
  type CrmKpiSummary,
  type CrmGoal,
} from '@/services/crmService'

interface DashboardConversaoViewProps {
  onExport?: () => void
  onNavigateSection?: (section: string) => void
  onOpenNovaVenda?: () => void
  onOpenNovoLead?: () => void
}

export function DashboardConversaoView({
  onExport,
  onNavigateSection,
  onOpenNovaVenda,
  onOpenNovoLead,
}: DashboardConversaoViewProps) {
  const [periodo, setPeriodo] = useState('30d')
  const [poloFilter, setPoloFilter] = useState('todos')
  const [kpiData, setKpiData] = useState<CrmKpiSummary | null>(null)
  const [metasModalOpen, setMetasModalOpen] = useState(false)
  const [editMetaReceita, setEditMetaReceita] = useState('50000')
  const [editMetaMatriculas, setEditMetaMatriculas] = useState('100')
  const [savingMeta, setSavingMeta] = useState(false)

  // Carrega resumo do CRM
  const loadKpis = async () => {
    try {
      const summary = await getCrmKpiSummary()
      setKpiData(summary)
      setEditMetaReceita(String(summary.metaMensalTotal || 50000))
    } catch {
      // fallback
    }
  }

  useEffect(() => {
    loadKpis()
  }, [])

  // Salvar nova meta
  const handleSaveMeta = async () => {
    try {
      setSavingMeta(true)
      const val = Number(editMetaReceita) || 50000
      const mat = Number(editMetaMatriculas) || 100
      await saveDefaultGoal(val, mat)
      toast.success('Meta comercial atualizada com sucesso!')
      setMetasModalOpen(false)
      loadKpis()
    } catch (e: any) {
      toast.error('Erro ao salvar meta: ' + (e?.message || 'falha'))
    } finally {
      setSavingMeta(false)
    }
  }

  // Exportação CSV do Funil
  const handleExportFunil = () => {
    if (onExport) {
      onExport()
      return
    }

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [
        'Estagio;Quantidade;Percentual;Descricao',
        'Visitantes;12480;25.0%;Pessoas que acessaram landing pages e catálogo',
        'Leads;3120;30.0%;Formulários preenchidos e cadastros iniciados',
        'Interessados;936;33.3%;Contatados via telemarketing/WhatsApp e em checkout',
        'Matriculados;312;100.0%;Matrículas pagas e alunos ativos',
      ].join('\n')

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', 'relatorio_funil_conversao_mudarcurso.csv')
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Relatório do Funil exportado em CSV!')
  }

  const metaValor = kpiData?.metaMensalValor ?? 1999
  const metaTotal = kpiData?.metaMensalTotal ?? 50000
  const metaPorcentagem = kpiData?.metaMensalPorcentagem ?? 4

  return (
    <div className="space-y-6">
      {/* Topo do Dashboard de Conversão */}
      <div className="rounded-3xl border border-violet-100/80 bg-white/70 p-6 shadow-xs backdrop-blur-md dark:border-violet-900/40 dark:bg-card/70">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black tracking-tight text-foreground">
              Dashboard de Conversão
            </h2>
            <p className="text-xs text-muted-foreground font-medium mt-0.5">
              Analise o funil de vendas e identifique gargalos
            </p>
          </div>

          {/* Filtros conforme especificação do print */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Filtro Últimos 30 dias */}
            <div className="flex items-center gap-1.5 bg-muted/60 px-3 py-1.5 rounded-2xl border text-xs font-bold text-foreground">
              <Calendar className="h-3.5 w-3.5 text-violet-600" />
              <select
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value)}
                className="bg-transparent border-none text-xs font-bold focus:outline-none cursor-pointer"
              >
                <option value="7d">Últimos 7 dias</option>
                <option value="30d">Últimos 30 dias</option>
                <option value="90d">Últimos 90 dias</option>
                <option value="ano">Este Ano</option>
              </select>
            </div>

            {/* Filtro Todos os Polos */}
            <div className="flex items-center gap-1.5 bg-muted/60 px-3 py-1.5 rounded-2xl border text-xs font-bold text-foreground">
              <Filter className="h-3.5 w-3.5 text-violet-600" />
              <select
                value={poloFilter}
                onChange={(e) => setPoloFilter(e.target.value)}
                className="bg-transparent border-none text-xs font-bold focus:outline-none cursor-pointer"
              >
                <option value="todos">Todos os Polos</option>
                <option value="sp">Polo São Paulo - Centro</option>
                <option value="ro">Polo Rolim de Moura - RO</option>
                <option value="rj">Polo Rio de Janeiro</option>
                <option value="ead">100% Online EAD</option>
              </select>
            </div>

            {/* Botão Metas */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMetasModalOpen(true)}
              className="rounded-2xl text-xs font-bold border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300"
            >
              <Target className="h-3.5 w-3.5 mr-1" /> Metas
            </Button>

            {/* Botão Exportar */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportFunil}
              className="rounded-2xl text-xs font-bold border-violet-200 dark:border-violet-800"
            >
              <Download className="h-3.5 w-3.5 mr-1" /> Exportar
            </Button>
          </div>
        </div>
      </div>

      {/* KPIs com valores exatos pedidos pelo print */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Taxa de Conversão */}
        <Surface className="p-5 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-muted-foreground flex items-center gap-1.5">
              <Percent className="h-4 w-4 text-violet-600" /> TAXA DE CONVERSÃO
            </span>
            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-black text-[10px]">
              <ArrowUpRight className="h-3 w-3 mr-0.5 inline" /> +0.3%
            </Badge>
          </div>
          <strong className="text-3xl font-black text-foreground mt-2 block">2,5%</strong>
          <span className="text-[11px] text-muted-foreground font-semibold">vs mês anterior</span>
        </Surface>

        {/* CAC */}
        <Surface className="p-5 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-muted-foreground flex items-center gap-1.5">
              <DollarSign className="h-4 w-4 text-pink-600" /> CAC (CUSTO DE AQUISIÇÃO)
            </span>
            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-black text-[10px]">
              <ArrowDownRight className="h-3 w-3 mr-0.5 inline" /> -5.2%
            </Badge>
          </div>
          <strong className="text-3xl font-black text-foreground mt-2 block">R$ 87,5</strong>
          <span className="text-[11px] text-muted-foreground font-semibold">
            Custo médio por aluno matriculado
          </span>
        </Surface>

        {/* LTV */}
        <Surface className="p-5 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-muted-foreground flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-purple-600" /> LTV (LIFETIME VALUE)
            </span>
            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-black text-[10px]">
              <ArrowUpRight className="h-3 w-3 mr-0.5 inline" /> +12.1%
            </Badge>
          </div>
          <strong className="text-3xl font-black text-foreground mt-2 block">R$ 2.340</strong>
          <span className="text-[11px] text-muted-foreground font-semibold">
            Valor do ciclo de vida do aluno
          </span>
        </Surface>

        {/* Ticket Médio */}
        <Surface className="p-5 border-violet-100 bg-white/80 dark:border-violet-950/40 dark:bg-card/80">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-muted-foreground flex items-center gap-1.5">
              <DollarSign className="h-4 w-4 text-emerald-600" /> TICKET MÉDIO
            </span>
            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-black text-[10px]">
              <ArrowUpRight className="h-3 w-3 mr-0.5 inline" /> +3.6%
            </Badge>
          </div>
          <strong className="text-3xl font-black text-foreground mt-2 block">R$ 497</strong>
          <span className="text-[11px] text-muted-foreground font-semibold">
            Preço médio por matrícula
          </span>
        </Surface>
      </div>

      {/* Meta Mensal conforme captura: R$ 1.999,00 / R$ 50.000 — 4% da meta atingida */}
      <Surface className="p-5 border-violet-100/80 bg-white/80 dark:border-violet-950/40 dark:bg-card/80 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <Target className="h-4 w-4" />
            </span>
            <div>
              <strong className="text-sm font-black text-foreground">Meta Mensal</strong>
              <span className="text-[10px] text-muted-foreground ml-2 font-medium">
                (Clique em "Metas" para editar)
              </span>
            </div>
          </div>
          <span className="text-sm font-black text-violet-700 dark:text-violet-300">
            R$ {metaValor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / R${' '}
            {metaTotal.toLocaleString('pt-BR', { minimumFractionDigits: 0 })}
          </span>
        </div>
        <Progress
          value={metaPorcentagem}
          className="h-2.5 bg-muted [&>div]:bg-gradient-to-r [&>div]:from-purple-500 [&>div]:to-pink-500"
        />
        <div className="flex justify-between items-center text-xs">
          <span className="text-muted-foreground font-semibold">
            {metaPorcentagem}% da meta atingida
          </span>
          <button
            type="button"
            onClick={() => setMetasModalOpen(true)}
            className="text-[11px] font-bold text-violet-600 hover:underline flex items-center gap-1"
          >
            <Pencil className="h-3 w-3" /> Alterar Meta
          </button>
        </div>
      </Surface>

      {/* FUNIL DE VENDAS COMPLETO (com maior queda destacada e tag de Conversão Total) */}
      <Surface className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <div>
            <h3 className="text-base font-black text-foreground flex items-center gap-2">
              <Layers className="h-5 w-5 text-violet-600" />
              Funil de Vendas
            </h3>
            <p className="text-xs text-muted-foreground">
              Estágios da conversão comercial desde os primeiros acessos até a matrícula concluída.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 font-black text-[11px] py-1 px-3">
              Maior queda: Visitantes → Leads
            </Badge>
            <Badge className="bg-violet-600 text-white font-black text-[11px] py-1 px-3">
              Conversão Total: 2.5%
            </Badge>
          </div>
        </div>

        {/* 5 Etapas do Funil completas: Visitantes → Leads → Interessados → Matrículas → Conclusões */}
        <div className="space-y-4">
          {/* Estágio 1: Visitantes 12.480 */}
          <div className="p-4 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <span className="h-8 w-8 rounded-xl bg-violet-600 text-white flex items-center justify-center font-black text-xs">
                  1
                </span>
                <div>
                  <h4 className="text-sm font-black text-foreground">Visitantes</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Tráfego orgânico, Google Ads, Meta Ads e parceiros
                  </p>
                </div>
              </div>
              <div className="text-right">
                <strong className="text-base font-black text-foreground">12.480</strong>
                <span className="text-[11px] font-bold text-violet-700 dark:text-violet-300 block">
                  100% da base
                </span>
              </div>
            </div>
            <Progress value={100} className="h-2.5 bg-muted [&>div]:bg-violet-600" />
            <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground mt-1.5">
              <span>Topo do funil</span>
              <span className="text-violet-600 dark:text-violet-400">
                Taxa de passagem para Leads: 25.0%
              </span>
            </div>
          </div>

          {/* Estágio 2: Leads 3.120 */}
          <div className="p-4 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/40">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <span className="h-8 w-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black text-xs">
                  2
                </span>
                <div>
                  <h4 className="text-sm font-black text-foreground">Leads</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Contatos que deixaram nome, e-mail ou WhatsApp
                  </p>
                </div>
              </div>
              <div className="text-right">
                <strong className="text-base font-black text-foreground">3.120</strong>
                <span className="text-[11px] font-bold text-purple-700 dark:text-purple-300 block">
                  25.0% dos visitantes
                </span>
              </div>
            </div>
            <Progress value={25} className="h-2.5 bg-muted [&>div]:bg-purple-600" />
            <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground mt-1.5">
              <span>Meio do funil (Nutrição ativa)</span>
              <span className="text-purple-600 dark:text-purple-400">
                Taxa de passagem para Interessados: 30.0%
              </span>
            </div>
          </div>

          {/* Estágio 3: Interessados 936 */}
          <div className="p-4 rounded-2xl bg-pink-50/50 dark:bg-pink-950/20 border border-pink-100 dark:border-pink-900/40">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <span className="h-8 w-8 rounded-xl bg-pink-600 text-white flex items-center justify-center font-black text-xs">
                  3
                </span>
                <div>
                  <h4 className="text-sm font-black text-foreground">Interessados</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Qualificados via telemarketing, WhatsApp e checkout aberto
                  </p>
                </div>
              </div>
              <div className="text-right">
                <strong className="text-base font-black text-foreground">936</strong>
                <span className="text-[11px] font-bold text-pink-700 dark:text-pink-300 block">
                  30.0% dos leads
                </span>
              </div>
            </div>
            <Progress value={7.5} className="h-2.5 bg-muted [&>div]:bg-pink-600" />
            <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground mt-1.5">
              <span>Fundo do funil (Prontos para fechamento)</span>
              <span className="text-pink-600 dark:text-pink-400">
                Taxa de passagem para Matrículas: 33.3%
              </span>
            </div>
          </div>

          {/* Estágio 4: Matrículas 312 */}
          <div className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <span className="h-8 w-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs">
                  4
                </span>
                <div>
                  <h4 className="text-sm font-black text-foreground">Matrículas</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Pagamento confirmado e contrato emitido/assinado
                  </p>
                </div>
              </div>
              <div className="text-right">
                <strong className="text-base font-black text-emerald-600 dark:text-emerald-400">
                  312
                </strong>
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 block">
                  33.3% dos interessados
                </span>
              </div>
            </div>
            <Progress value={2.5} className="h-2.5 bg-muted [&>div]:bg-emerald-600" />
            <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground mt-1.5">
              <span>Matrículas Realizadas</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-black">
                Conversão Total: 2.5%
              </span>
            </div>
          </div>

          {/* Estágio 5: Conclusões (Alunos formados e certificados) */}
          <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <span className="h-8 w-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs">
                  5
                </span>
                <div>
                  <h4 className="text-sm font-black text-foreground">Conclusões</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Alunos que concluíram a carga horária e emitiram certificado
                  </p>
                </div>
              </div>
              <div className="text-right">
                <strong className="text-base font-black text-indigo-600 dark:text-indigo-400">
                  248
                </strong>
                <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 block">
                  79.4% dos matriculados
                </span>
              </div>
            </div>
            <Progress value={2.0} className="h-2.5 bg-muted [&>div]:bg-indigo-600" />
            <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground mt-1.5">
              <span>Retenção & Certificação Acadêmica</span>
              <span className="text-indigo-600 dark:text-indigo-400 font-black">
                Taxa de Retenção: 79.4%
              </span>
            </div>
          </div>
        </div>
      </Surface>

      {/* ROI POR CANAL (Comparativo de retorno sobre investimento) */}
      <Surface className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <div>
            <h3 className="text-base font-black text-foreground flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-violet-600" />
              ROI por Canal
            </h3>
            <p className="text-xs text-muted-foreground">
              Comparativo de retorno sobre investimento, investimento realizado e receita gerada por
              canal.
            </p>
          </div>
          <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 font-bold text-xs">
            Comparativo 30 dias
          </Badge>
        </div>

        {/* Gráfico Comparativo de Canais */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Instagram */}
          <div className="p-4 rounded-2xl border bg-gradient-to-b from-pink-500/5 to-transparent space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-8 w-8 rounded-xl bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-300 flex items-center justify-center">
                  <Instagram className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-xs font-black text-foreground">Instagram</h4>
                  <span className="text-[10px] text-muted-foreground">Meta Ads & Reels</span>
                </div>
              </div>
              <Badge className="bg-pink-100 text-pink-700 dark:bg-pink-950/60 dark:text-pink-300 font-black text-[10px]">
                ROI 4.8x
              </Badge>
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Investido:</span>
                <strong className="text-foreground">R$ 3.200,00</strong>
              </div>
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Receita:</span>
                <strong className="text-pink-600 dark:text-pink-400 font-black">
                  R$ 15.360,00
                </strong>
              </div>
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Matrículas:</span>
                <strong className="text-foreground">96 alunos</strong>
              </div>
            </div>
            <Progress value={78} className="h-2 bg-muted [&>div]:bg-pink-600" />
          </div>

          {/* Google Ads */}
          <div className="p-4 rounded-2xl border bg-gradient-to-b from-blue-500/5 to-transparent space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-8 w-8 rounded-xl bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300 flex items-center justify-center">
                  <Search className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-xs font-black text-foreground">Google Ads</h4>
                  <span className="text-[10px] text-muted-foreground">Rede de Pesquisa</span>
                </div>
              </div>
              <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-black text-[10px]">
                ROI 5.6x
              </Badge>
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Investido:</span>
                <strong className="text-foreground">R$ 4.500,00</strong>
              </div>
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Receita:</span>
                <strong className="text-blue-600 dark:text-blue-400 font-black">
                  R$ 25.200,00
                </strong>
              </div>
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Matrículas:</span>
                <strong className="text-foreground">132 alunos</strong>
              </div>
            </div>
            <Progress value={90} className="h-2 bg-muted [&>div]:bg-blue-600" />
          </div>

          {/* Orgânico */}
          <div className="p-4 rounded-2xl border bg-gradient-to-b from-emerald-500/5 to-transparent space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-8 w-8 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300 flex items-center justify-center">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-xs font-black text-foreground">Orgânico</h4>
                  <span className="text-[10px] text-muted-foreground">SEO, Blog & Portal</span>
                </div>
              </div>
              <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 font-black text-[10px]">
                ROI ∞
              </Badge>
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Investido:</span>
                <strong className="text-foreground">R$ 0,00</strong>
              </div>
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Receita:</span>
                <strong className="text-emerald-600 dark:text-emerald-400 font-black">
                  R$ 6.840,00
                </strong>
              </div>
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Matrículas:</span>
                <strong className="text-foreground">44 alunos</strong>
              </div>
            </div>
            <Progress value={60} className="h-2 bg-muted [&>div]:bg-emerald-600" />
          </div>

          {/* Indicações */}
          <div className="p-4 rounded-2xl border bg-gradient-to-b from-violet-500/5 to-transparent space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-8 w-8 rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300 flex items-center justify-center">
                  <Share2 className="h-4 w-4" />
                </span>
                <div>
                  <h4 className="text-xs font-black text-foreground">Indicações</h4>
                  <span className="text-[10px] text-muted-foreground">Alunos Embaixadores</span>
                </div>
              </div>
              <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 font-black text-[10px]">
                ROI 8.2x
              </Badge>
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Investido (Bônus):</span>
                <strong className="text-foreground">R$ 800,00</strong>
              </div>
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Receita:</span>
                <strong className="text-violet-600 dark:text-violet-400 font-black">
                  R$ 6.560,00
                </strong>
              </div>
              <div className="flex justify-between text-muted-foreground text-[11px]">
                <span>Matrículas:</span>
                <strong className="text-foreground">40 alunos</strong>
              </div>
            </div>
            <Progress value={85} className="h-2 bg-muted [&>div]:bg-violet-600" />
          </div>
        </div>
      </Surface>

      {/* Modal de Edição de Metas (Admin Master) */}
      <Dialog open={metasModalOpen} onOpenChange={setMetasModalOpen}>
        <DialogContent className="rounded-3xl border-violet-100 dark:border-violet-900 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-foreground flex items-center gap-2">
              <Target className="h-5 w-5 text-violet-600" />
              Configurar Meta Mensal Comercial
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Meta de Receita Mensal (R$)
              </label>
              <Input
                type="number"
                value={editMetaReceita}
                onChange={(e) => setEditMetaReceita(e.target.value)}
                placeholder="50000"
                className="rounded-2xl"
              />
              <span className="text-[10px] text-muted-foreground block mt-1">
                Exemplo do print: R$ 50.000
              </span>
            </div>

            <div>
              <label className="text-xs font-bold text-muted-foreground block mb-1">
                Meta de Matrículas (Quantidade)
              </label>
              <Input
                type="number"
                value={editMetaMatriculas}
                onChange={(e) => setEditMetaMatriculas(e.target.value)}
                placeholder="100"
                className="rounded-2xl"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setMetasModalOpen(false)}
              className="rounded-2xl text-xs font-bold"
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSaveMeta}
              disabled={savingMeta}
              className="gradient-button rounded-2xl text-xs font-black"
            >
              {savingMeta ? 'Salvando...' : 'Salvar Meta'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
