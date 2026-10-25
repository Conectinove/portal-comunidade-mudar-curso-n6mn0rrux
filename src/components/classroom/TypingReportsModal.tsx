// src/components/classroom/TypingReportsModal.tsx
import { useState, useEffect, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Keyboard,
  Printer,
  Download,
  Users,
  BookOpen,
  Layers,
  Milestone,
  Trophy,
  Activity,
  Flame,
  Clock,
  TrendingUp,
  Loader2,
  Calendar,
  Search,
} from 'lucide-react'
import {
  fetchTypingReport,
  type TypingGroupingType,
  type TypingGroupSummary,
} from '@/services/typingReportsService'
import { toast } from 'sonner'

export interface TypingReportsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialGroupType?: TypingGroupingType
}

export function TypingReportsModal({
  open,
  onOpenChange,
  initialGroupType = 'turma',
}: TypingReportsModalProps) {
  const [groupType, setGroupType] = useState<TypingGroupingType>(initialGroupType)
  const [periodDays, setPeriodDays] = useState<number>(30)
  const [loading, setLoading] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedGroupId, setSelectedGroupId] = useState<string>('')
  const [reportData, setReportData] = useState<{
    groups: TypingGroupSummary[]
    overallAvgWpm: number
    overallAvgAccuracy: number
    overallTotalMinutes: number
    overallTotalSessions: number
    overallBestWpm: number
  } | null>(null)

  useEffect(() => {
    if (!open) return
    let active = true
    setLoading(true)

    fetchTypingReport({ groupType, periodDays })
      .then((res) => {
        if (!active) return
        setReportData(res)
        if (res.groups.length > 0 && !selectedGroupId) {
          setSelectedGroupId(res.groups[0].id)
        }
      })
      .catch((err) => {
        console.error('Erro ao buscar relatório:', err)
        toast.error('Não foi possível gerar o relatório de digitação.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [open, groupType, periodDays])

  // Grupo atualmente em foco
  const currentGroup = useMemo(() => {
    if (!reportData || reportData.groups.length === 0) return null
    return reportData.groups.find((g) => g.id === selectedGroupId) || reportData.groups[0]
  }, [reportData, selectedGroupId])

  // Alunos filtrados por busca
  const filteredStudents = useMemo(() => {
    if (!currentGroup) return []
    if (!searchTerm.trim()) return currentGroup.students
    const term = searchTerm.toLowerCase()
    return currentGroup.students.filter(
      (s) => s.userName.toLowerCase().includes(term) || s.userEmail.toLowerCase().includes(term),
    )
  }, [currentGroup, searchTerm])

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadHtml = () => {
    if (!currentGroup) return
    const htmlContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Relatório de Digitação — ${currentGroup.name}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 32px; color: #1e293b; background: #fff; }
    h1 { font-size: 24px; margin-bottom: 4px; color: #6d28d9; }
    .meta { font-size: 13px; color: #64748b; margin-bottom: 24px; }
    .kpis { display: flex; gap: 16px; margin-bottom: 32px; }
    .kpi { border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; flex: 1; background: #f8fafc; }
    .kpi .num { font-size: 28px; font-weight: bold; color: #0f172a; }
    .kpi .label { font-size: 12px; text-transform: uppercase; color: #64748b; font-weight: 600; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th { text-align: left; background: #f1f5f9; padding: 10px 14px; font-size: 12px; font-weight: bold; color: #475569; border-bottom: 2px solid #cbd5e1; }
    td { padding: 10px 14px; font-size: 13px; border-bottom: 1px solid #e2e8f0; }
    tr:nth-child(even) { background: #fafafa; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: bold; background: #ede9fe; color: #6d28d9; }
  </style>
</head>
<body>
  <h1>Relatório de Proficiência em Digitação · CtLabs</h1>
  <div class="meta">
    Agrupamento: <strong>${groupType.toUpperCase()}</strong> — ${currentGroup.name} | Período: últimos ${periodDays} dias | Emitido em: ${new Date().toLocaleDateString('pt-BR')}
  </div>
  <div class="kpis">
    <div class="kpi">
      <div class="num">${currentGroup.avgWpm} WPM</div>
      <div class="label">Velocidade Média</div>
    </div>
    <div class="kpi">
      <div class="num">${currentGroup.bestWpm} WPM</div>
      <div class="label">Pico Máximo</div>
    </div>
    <div class="kpi">
      <div class="num">${currentGroup.avgAccuracy}%</div>
      <div class="label">Precisão Média</div>
    </div>
    <div class="kpi">
      <div class="num">${currentGroup.totalMinutes} min</div>
      <div class="label">Tempo Praticado</div>
    </div>
    <div class="kpi">
      <div class="num">${currentGroup.sessionsCount}</div>
      <div class="label">Sessões Concluídas</div>
    </div>
  </div>
  <h2>Quadro de Desempenho dos Alunos (${currentGroup.students.length})</h2>
  <table>
    <thead>
      <tr>
        <th>Posição</th>
        <th>Aluno(a)</th>
        <th>Email</th>
        <th>Sessões</th>
        <th>Melhor WPM</th>
        <th>Média WPM</th>
        <th>Precisão</th>
        <th>Tempo</th>
        <th>XP</th>
      </tr>
    </thead>
    <tbody>
      ${currentGroup.students
        .map(
          (st, idx) => `
        <tr>
          <td><span class="badge">#${idx + 1}</span></td>
          <td><strong>${st.userName}</strong></td>
          <td>${st.userEmail}</td>
          <td>${st.sessionsCount}</td>
          <td><strong>${st.bestWpm} WPM</strong></td>
          <td>${st.avgWpm} WPM</td>
          <td>${st.avgAccuracy}%</td>
          <td>${st.totalMinutes}m</td>
          <td>+${st.totalXp} XP</td>
        </tr>`,
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-digitacao-${groupType}-${currentGroup.id}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast.success('Relatório HTML baixado com sucesso!')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[92vh] flex flex-col p-0 overflow-hidden border-violet-100 dark:border-neutral-800">
        {/* Topo do Modal */}
        <DialogHeader className="p-6 pb-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-900/40">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-violet-600 text-white">
                  <Keyboard className="w-5 h-5" />
                </div>
                <div>
                  <DialogTitle className="text-lg font-black text-neutral-900 dark:text-white flex items-center gap-2">
                    Relatório Pedagógico de Digitação
                    <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300 border-0 font-bold text-[10px]">
                      CtLabs Analytics
                    </Badge>
                  </DialogTitle>
                  <DialogDescription className="text-xs text-neutral-500">
                    Consolidação analítica de sessões, WPM, precisão e evolução por turma, curso,
                    pacote ou trilha.
                  </DialogDescription>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="text-xs font-semibold h-8 rounded-xl gap-1.5 border-neutral-200 dark:border-neutral-700"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir</span>
              </Button>
              <Button
                size="sm"
                onClick={handleDownloadHtml}
                className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold h-8 rounded-xl gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar HTML</span>
              </Button>
            </div>
          </div>

          {/* Filtros de Agrupamento e Período */}
          <div className="pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200/60 dark:border-neutral-800 mt-4">
            <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-xs">
              <button
                type="button"
                onClick={() => setGroupType('turma')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1.5 ${
                  groupType === 'turma'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-750'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Por Turma
              </button>
              <button
                type="button"
                onClick={() => setGroupType('curso')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1.5 ${
                  groupType === 'curso'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-750'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Por Curso
              </button>
              <button
                type="button"
                onClick={() => setGroupType('pacote')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1.5 ${
                  groupType === 'pacote'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-750'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Por Pacote
              </button>
              <button
                type="button"
                onClick={() => setGroupType('trilha')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition flex items-center gap-1.5 ${
                  groupType === 'trilha'
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-750'
                }`}
              >
                <Milestone className="w-3.5 h-3.5" />
                Por Trilha
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-neutral-500 font-medium">
                <Calendar className="w-3.5 h-3.5" />
                <span>Período:</span>
              </div>
              <Select
                value={String(periodDays)}
                onValueChange={(val) => setPeriodDays(Number(val))}
              >
                <SelectTrigger className="w-32 h-8 text-xs rounded-xl bg-white dark:bg-neutral-800">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Últimos 7 dias</SelectItem>
                  <SelectItem value="30">Últimos 30 dias</SelectItem>
                  <SelectItem value="90">Últimos 90 dias</SelectItem>
                  <SelectItem value="180">Últimos 180 dias</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </DialogHeader>

        {/* Corpo com Navegação do Agrupamento + Detalhes */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-violet-600" />
              <p className="text-xs text-neutral-500 font-medium">
                Consolidando sessões de digitação do período...
              </p>
            </div>
          ) : !reportData || reportData.groups.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto text-neutral-400">
                <Keyboard className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">
                Nenhuma sessão registrada no período selecionado.
              </p>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                Pratique lições no Typing Lab para ver a consolidação de turmas, cursos e trilhas.
              </p>
            </div>
          ) : (
            <>
              {/* Cards KPIs Gerais do Período */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-violet-600" />
                    WPM Médio
                  </div>
                  <div className="text-xl font-black text-neutral-900 dark:text-white mt-1">
                    {reportData.overallAvgWpm || '—'}{' '}
                    <span className="text-xs font-normal text-neutral-400">ppm</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    Pico Máximo
                  </div>
                  <div className="text-xl font-black text-amber-600 dark:text-amber-400 mt-1">
                    {reportData.overallBestWpm || '—'}{' '}
                    <span className="text-xs font-normal text-neutral-400">ppm</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-emerald-500" />
                    Precisão Média
                  </div>
                  <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                    {reportData.overallAvgAccuracy}%
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-500" />
                    Tempo Total
                  </div>
                  <div className="text-xl font-black text-neutral-900 dark:text-white mt-1">
                    {reportData.overallTotalMinutes}{' '}
                    <span className="text-xs font-normal text-neutral-400">min</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xs col-span-2 sm:col-span-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                    <Keyboard className="w-3.5 h-3.5 text-pink-500" />
                    Sessões
                  </div>
                  <div className="text-xl font-black text-neutral-900 dark:text-white mt-1">
                    {reportData.overallTotalSessions}
                  </div>
                </div>
              </div>

              {/* Seletor do Grupo Específico */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
                  {reportData.groups.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGroupId(g.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap border shrink-0 ${
                        currentGroup?.id === g.id
                          ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                          : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:border-violet-300'
                      }`}
                    >
                      {g.name}
                      <span className="ml-1.5 text-[10px] opacity-75 font-normal">
                        ({g.studentsCount} alunos)
                      </span>
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar aluno por nome ou email..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 focus:outline-hidden focus:border-violet-500"
                  />
                </div>
              </div>

              {/* Resumo do Grupo Selecionado */}
              {currentGroup && (
                <div className="rounded-2xl border border-violet-100 dark:border-violet-900/30 bg-violet-50/40 dark:bg-violet-950/20 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-neutral-900 dark:text-white flex items-center gap-2">
                        {currentGroup.name}
                        <Badge
                          variant="outline"
                          className="text-[10px] font-bold border-violet-200 text-violet-700"
                        >
                          {currentGroup.type.toUpperCase()}
                        </Badge>
                      </h3>
                      <p className="text-xs text-neutral-500">
                        {currentGroup.studentsCount} aluno(s) praticando &bull;{' '}
                        {currentGroup.sessionsCount} sessões &bull; {currentGroup.totalMinutes}{' '}
                        minutos acumulados
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-bold">
                      <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <TrendingUp className="w-4 h-4" />
                        <span>
                          Evolução:{' '}
                          {currentGroup.evolutionWpmPct >= 0
                            ? `+${currentGroup.evolutionWpmPct}%`
                            : `${currentGroup.evolutionWpmPct}%`}
                        </span>
                      </div>
                      <div className="text-neutral-700 dark:text-neutral-300">
                        Média:{' '}
                        <span className="font-black text-violet-600">
                          {currentGroup.avgWpm} WPM
                        </span>
                      </div>
                      <div className="text-neutral-700 dark:text-neutral-300">
                        Pico:{' '}
                        <span className="font-black text-amber-600">
                          {currentGroup.bestWpm} WPM
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tabela de Alunos do Grupo */}
              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden shadow-xs">
                <div className="p-3 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-850 flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300">
                    Ranking e Desempenho Individual ({filteredStudents.length})
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    Ordenado por maior velocidade (WPM)
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/30 text-neutral-500 font-bold">
                        <th className="py-2.5 px-4 w-12">#</th>
                        <th className="py-2.5 px-4">Aluno(a)</th>
                        <th className="py-2.5 px-4">Sessões</th>
                        <th className="py-2.5 px-4">Melhor WPM</th>
                        <th className="py-2.5 px-4">WPM Médio</th>
                        <th className="py-2.5 px-4">Precisão</th>
                        <th className="py-2.5 px-4">Tempo</th>
                        <th className="py-2.5 px-4 text-right">XP Ganho</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/60">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-neutral-400">
                            Nenhum aluno encontrado para os filtros aplicados.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((st, idx) => (
                          <tr
                            key={st.userId}
                            className="hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40 transition"
                          >
                            <td className="py-2.5 px-4">
                              <span
                                className={`inline-flex items-center justify-center w-6 h-6 rounded-lg text-[10px] font-black ${
                                  idx === 0
                                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                    : idx === 1
                                      ? 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                                      : idx === 2
                                        ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-400'
                                        : 'text-neutral-400'
                                }`}
                              >
                                #{idx + 1}
                              </span>
                            </td>
                            <td className="py-2.5 px-4">
                              <div className="font-bold text-neutral-900 dark:text-white">
                                {st.userName}
                              </div>
                              <div className="text-[10px] text-neutral-400 font-mono">
                                {st.userEmail}
                              </div>
                            </td>
                            <td className="py-2.5 px-4 font-semibold text-neutral-700 dark:text-neutral-300">
                              {st.sessionsCount}
                            </td>
                            <td className="py-2.5 px-4">
                              <span className="font-black text-violet-600 dark:text-violet-400">
                                {st.bestWpm} WPM
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-neutral-600 dark:text-neutral-400">
                              {st.avgWpm} WPM
                            </td>
                            <td className="py-2.5 px-4 font-semibold text-emerald-600 dark:text-emerald-400">
                              {st.avgAccuracy}%
                            </td>
                            <td className="py-2.5 px-4 text-neutral-500">{st.totalMinutes} min</td>
                            <td className="py-2.5 px-4 text-right font-black text-amber-600 dark:text-amber-400">
                              +{st.totalXp} XP
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
