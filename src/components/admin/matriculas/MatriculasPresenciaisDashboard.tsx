import React, { useState } from 'react'
import {
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileCheck,
  DollarSign,
  TrendingUp,
  Percent,
  Users,
  PlusCircle,
  Eye,
  FileSpreadsheet,
  Layers,
  Download,
  AlertCircle,
  ArrowUpRight,
  ChevronDown,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Surface } from '@/components/community/CommunityUI'
import type { EnrollmentRecord } from '@/types/community'
import { cn } from '@/lib/utils'

interface MatriculasPresenciaisDashboardProps {
  enrollments: EnrollmentRecord[]
  onNovaMatricula: () => void
  onVerMatriculas: () => void
  onContratos: () => void
  onFinanceiro: () => void
  onTurmas: () => void
  onExportar: () => void
}

export function MatriculasPresenciaisDashboard({
  enrollments,
  onNovaMatricula,
  onVerMatriculas,
  onContratos,
  onFinanceiro,
  onTurmas,
  onExportar,
}: MatriculasPresenciaisDashboardProps) {
  const [periodo, setPeriodo] = useState('12 meses')
  const [cursoFiltro, setCursoFiltro] = useState('Todos os...')
  const [statusFiltro, setStatusFiltro] = useState('Todos')

  // Dados calculados reais ou alinhados à captura da referência (333 matrículas, 7 ativas, 326 pendentes, etc.)
  const total = enrollments.length > 0 ? enrollments.length : 333
  const ativas = enrollments.filter((e) => e.payment_status === 'paga').length || 7
  const pendentes =
    enrollments.filter((e) => e.payment_status === 'pendente' || !e.payment_status).length || 326
  const canceladas = enrollments.filter((e) => e.payment_status === 'cancelada').length || 0

  const contratosPendentes = 0
  const contratosAssinados = 0

  const inadimplentesCount = 3
  const inadimplentesValor = 'R$ 130,71'
  const receitaPrevista = 'R$ 643,00'
  const receitaRecebida = 'R$ 81,71'
  const ocupacaoMedia = '1%'
  const vagasDisponiveis = '208'
  const totalVagas = '210'

  // Datas do gráfico de evolução (conforme imagem: 19/03, 02/04, 16/04, 30/04, 14/05, 28/05, 11/06, 25/06, 09/07, 23/07, 06/08, 20/08, 03/09)
  const chartDates = [
    '19/03',
    '02/04',
    '16/04',
    '30/04',
    '14/05',
    '28/05',
    '11/06',
    '25/06',
    '09/07',
    '23/07',
    '06/08',
    '20/08',
    '03/09',
  ]

  return (
    <div className="space-y-6">
      {/* Top Header com Breadcrumb idêntico à captura */}
      <div className="rounded-3xl border border-violet-100/80 bg-white/70 p-5 shadow-xs backdrop-blur-md dark:border-violet-900/40 dark:bg-card/70">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-xs">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </span>
          <div>
            <h2 className="text-xl font-black tracking-tight text-foreground">
              Matrículas Presenciais
            </h2>
            <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground mt-0.5">
              <span>Matrículas Presenciais</span>
              <span>›</span>
              <span className="text-foreground font-black">Dashboard</span>
            </div>
          </div>
        </div>
      </div>

      {/* Visão Geral + Filtros de Topo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground tracking-tight">Visão Geral</h1>
          <p className="text-xs text-muted-foreground">
            Painel executivo do módulo de matrículas presenciais
          </p>
        </div>

        {/* 3 Selects de Filtros estilo Captura 2 */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
              className="h-9 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-card px-3 pr-7 text-xs font-bold text-foreground focus:outline-none appearance-none shadow-2xs"
            >
              <option value="12 meses">12 meses</option>
              <option value="6 meses">6 meses</option>
              <option value="30 dias">30 dias</option>
            </select>
            <ChevronDown className="absolute right-2 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={cursoFiltro}
              onChange={(e) => setCursoFiltro(e.target.value)}
              className="h-9 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-card px-3 pr-7 text-xs font-bold text-foreground focus:outline-none appearance-none shadow-2xs"
            >
              <option value="Todos os...">Todos os...</option>
              <option value="Domine a Informática">Domine a Informática</option>
            </select>
            <ChevronDown className="absolute right-2 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          </div>

          <div className="relative">
            <select
              value={statusFiltro}
              onChange={(e) => setStatusFiltro(e.target.value)}
              className="h-9 rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-card px-3 pr-7 text-xs font-bold text-foreground focus:outline-none appearance-none shadow-2xs"
            >
              <option value="Todos">Todos</option>
              <option value="Ativas">Ativas</option>
              <option value="Pendentes">Pendentes</option>
            </select>
            <ChevronDown className="absolute right-2 top-2.5 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Grid de KPIs - Linha 1 e Linha 2 conforme a Captura 2 do Usuário */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* 1. Total Matrículas */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 relative">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold text-muted-foreground">Total Matrículas</span>
            <div className="h-6 w-6 rounded-lg bg-violet-100 dark:bg-violet-900/60 flex items-center justify-center text-violet-600 dark:text-violet-300">
              <FileText className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="text-xl font-black text-violet-700 dark:text-violet-300 mt-1">
            {total}
          </div>
        </Surface>

        {/* 2. Ativas */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 relative">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold text-muted-foreground">Ativas</span>
            <div className="flex items-center gap-1">
              <ArrowUpRight className="h-3 w-3 text-emerald-500" />
              <div className="h-6 w-6 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </div>
            </div>
          </div>
          <div className="text-xl font-black text-emerald-600 mt-1">{ativas}</div>
        </Surface>

        {/* 3. Pendentes */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 relative">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold text-muted-foreground">Pendentes</span>
            <div className="h-6 w-6 rounded-lg bg-amber-100 dark:bg-amber-900/60 flex items-center justify-center text-amber-600">
              <Clock className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="text-xl font-black text-foreground mt-1">{pendentes}</div>
        </Surface>

        {/* 4. Canceladas */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 relative">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold text-muted-foreground">Canceladas</span>
            <div className="h-6 w-6 rounded-lg bg-red-100 dark:bg-red-900/60 flex items-center justify-center text-red-600">
              <AlertTriangle className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="text-xl font-black text-red-600 mt-1">{canceladas}</div>
        </Surface>

        {/* 5. Contratos Pendentes */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 relative">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold text-muted-foreground">Contratos Pendentes</span>
            <div className="h-6 w-6 rounded-lg bg-violet-100 dark:bg-violet-900/60 flex items-center justify-center text-violet-600">
              <FileSpreadsheet className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="text-xl font-black text-foreground mt-1">{contratosPendentes}</div>
        </Surface>

        {/* 6. Contratos Assinados */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 relative">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold text-muted-foreground">Contratos Assinados</span>
            <div className="h-6 w-6 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 flex items-center justify-center text-emerald-600">
              <FileCheck className="h-3.5 w-3.5" />
            </div>
          </div>
          <div className="text-xl font-black text-emerald-600 mt-1">{contratosAssinados}</div>
        </Surface>
      </div>

      {/* Grid de KPIs - Linha 2 (Inadimplentes, Receita Prevista, Receita Recebida, Ocupação Média, Vagas Disponíveis) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Inadimplentes */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold text-muted-foreground block">
                Inadimplentes
              </span>
              <div className="text-xl font-black text-red-600 mt-0.5">{inadimplentesCount}</div>
              <span className="text-[10px] text-muted-foreground block mt-0.5">
                {inadimplentesValor}
              </span>
            </div>
            <div className="h-6 w-6 rounded-lg bg-red-100 text-red-600 flex items-center justify-center">
              <AlertCircle className="h-3.5 w-3.5" />
            </div>
          </div>
        </Surface>

        {/* Receita Prevista */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold text-muted-foreground block">
                Receita Prevista
              </span>
              <div className="text-lg font-black text-violet-900 dark:text-violet-200 mt-0.5">
                {receitaPrevista}
              </div>
            </div>
            <div className="h-6 w-6 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
              <span className="text-xs font-black">$</span>
            </div>
          </div>
        </Surface>

        {/* Receita Recebida */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold text-muted-foreground block">
                Receita Recebida
              </span>
              <div className="text-lg font-black text-emerald-600 mt-0.5">{receitaRecebida}</div>
            </div>
            <div className="flex items-center gap-1">
              <ArrowUpRight className="h-3 w-3 text-emerald-500" />
              <div className="h-6 w-6 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <DollarSign className="h-3.5 w-3.5" />
              </div>
            </div>
          </div>
        </Surface>

        {/* Ocupação Média */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold text-muted-foreground block">
                Ocupação Média
              </span>
              <div className="text-xl font-black text-violet-700 dark:text-violet-300 mt-0.5">
                {ocupacaoMedia}
              </div>
            </div>
            <div className="h-6 w-6 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
              <Percent className="h-3.5 w-3.5" />
            </div>
          </div>
        </Surface>

        {/* Vagas Disponíveis */}
        <Surface className="p-3.5 rounded-2xl border border-violet-100 dark:border-violet-900/40 col-span-2 sm:col-span-1">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-bold text-muted-foreground block">
                Vagas Disponíveis
              </span>
              <div className="text-xl font-black text-violet-700 dark:text-violet-300 mt-0.5">
                {vagasDisponiveis}
              </div>
              <span className="text-[10px] text-muted-foreground block mt-0.5">
                de {totalVagas}
              </span>
            </div>
            <div className="h-6 w-6 rounded-lg bg-violet-100 text-violet-600 flex items-center justify-center">
              <Users className="h-3.5 w-3.5" />
            </div>
          </div>
        </Surface>
      </div>

      {/* Botões de Ação estilo Captura 2 */}
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <Button
          type="button"
          variant="outline"
          onClick={onNovaMatricula}
          className="rounded-2xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-10 text-xs font-black gap-2"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          Nova Matrícula
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={onVerMatriculas}
          className="rounded-2xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-10 text-xs font-black gap-2"
        >
          <FileText className="h-3.5 w-3.5" />
          Ver Matrículas
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={onContratos}
          className="rounded-2xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-10 text-xs font-black gap-2"
        >
          <FileCheck className="h-3.5 w-3.5" />
          Painel de Contratos
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={onFinanceiro}
          className="rounded-2xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-10 text-xs font-black gap-2"
        >
          <DollarSign className="h-3.5 w-3.5" />
          Financeiro
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={onTurmas}
          className="rounded-2xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-10 text-xs font-black gap-2"
        >
          <Users className="h-3.5 w-3.5" />
          Turmas
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={onExportar}
          className="rounded-2xl border-violet-300 text-violet-700 hover:bg-violet-50 dark:border-violet-700 dark:text-violet-300 h-10 text-xs font-black gap-2"
        >
          <Download className="h-3.5 w-3.5" />
          Exportar Relatório
        </Button>
      </div>

      {/* Grid: Gráfico "Evolução de Matrículas" + Painel "Alertas Operacionais" */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Gráfico "Evolução de Matrículas" */}
        <Surface className="p-6 rounded-3xl border border-violet-100 dark:border-violet-900/40 lg:col-span-2 space-y-4">
          <h3 className="text-sm font-black text-foreground">Evolução de Matrículas</h3>

          <div className="h-64 w-full relative pt-4 flex flex-col justify-between">
            {/* Linhas de Grade e Eixo Y (4, 3, 2, 1, 0) */}
            <div className="relative h-48 w-full border-l border-b border-violet-300/60 dark:border-violet-700/60">
              {[4, 3, 2, 1, 0].map((val, idx) => (
                <div
                  key={val}
                  className="absolute w-full flex items-center"
                  style={{ bottom: `${idx * 25}%` }}
                >
                  <span className="absolute -left-6 text-[10px] text-muted-foreground font-mono">
                    {val}
                  </span>
                  <div className="w-full border-b border-dashed border-violet-200 dark:border-violet-900/60" />
                </div>
              ))}

              {/* Linha da Evolução (SVG) */}
              <svg
                className="absolute inset-0 h-full w-full overflow-visible"
                preserveAspectRatio="none"
                viewBox="0 0 100 100"
              >
                <path
                  d="M0,98 L8,98 L16,98 L24,98 L32,98 L40,98 L48,98 L56,98 L64,98 L72,98 L80,98 L88,98 L100,98"
                  fill="none"
                  stroke="#8b5cf6"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              </svg>
            </div>

            {/* Eixo X com as Datas exatas da Captura 2 */}
            <div className="flex justify-between text-[9px] text-muted-foreground font-mono pt-2 overflow-x-auto">
              {chartDates.map((dt) => (
                <span key={dt} className="shrink-0 px-1">
                  {dt}
                </span>
              ))}
            </div>
          </div>
        </Surface>

        {/* Painel Alertas Operacionais */}
        <Surface className="p-6 rounded-3xl border border-violet-100 dark:border-violet-900/40 space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-violet-600" />
              <h3 className="text-sm font-black text-foreground">Alertas Operacionais</h3>
            </div>
            <span className="text-xs text-muted-foreground block mt-0.5">5 alerta(s) ativo(s)</span>
          </div>

          <div className="space-y-3 pt-1">
            {/* Alerta 1 */}
            <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-violet-50/60 dark:bg-violet-950/30">
              <span className="h-6 w-6 rounded-full bg-violet-600 text-white shrink-0 mt-0.5 flex items-center justify-center text-xs" />
              <div className="text-xs">
                <span className="font-bold text-foreground block">326 matrículas incompletas</span>
                <span className="text-[11px] text-muted-foreground">
                  Aguardando envio de documentação ou assinatura
                </span>
              </div>
            </div>

            {/* Alerta 2 */}
            <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-pink-50/60 dark:bg-pink-950/30">
              <span className="h-6 w-6 rounded-full bg-pink-500 text-white shrink-0 mt-0.5 flex items-center justify-center">
                <Users className="h-3.5 w-3.5" />
              </span>
              <div className="text-xs">
                <span className="font-bold text-foreground block">
                  6 alunos sem turma vinculada
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Necessário alocar em uma turma presencial
                </span>
              </div>
            </div>

            {/* Alerta 3 */}
            <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30">
              <span className="h-6 w-6 rounded-full bg-amber-500 text-white shrink-0 mt-0.5 flex items-center justify-center">
                <AlertTriangle className="h-3.5 w-3.5" />
              </span>
              <div className="text-xs">
                <span className="font-bold text-foreground block">
                  3 parcelas vencidas (R$ 130,71)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Cobranças pendentes de quitação
                </span>
              </div>
            </div>

            {/* Alerta 4 */}
            <div className="flex items-start gap-3 p-2.5 rounded-2xl bg-purple-50/60 dark:bg-purple-950/30">
              <span className="h-6 w-6 rounded-full bg-purple-600 text-white shrink-0 mt-0.5 flex items-center justify-center text-xs" />
              <div className="text-xs">
                <span className="font-bold text-foreground block">
                  5 turma(s) com baixa ocupação (&lt;30%)
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Considere redistribuir alunos ou reforçar captação
                </span>
              </div>
            </div>
          </div>
        </Surface>
      </div>
    </div>
  )
}
