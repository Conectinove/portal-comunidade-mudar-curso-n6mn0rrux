import React, { useState, useEffect, useMemo } from 'react'
import {
  Users,
  Search,
  Download,
  Flame,
  GraduationCap,
  MessageSquare,
  MessagesSquare,
  Clock,
  Sparkles,
  Phone,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  BarChart2,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  BookOpen,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { DONNA_WHATSAPP_NUMBER, DONNA_WHATSAPP_DISPLAY } from '@/constants/donna'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import {
  getStudentsEngagementReports,
  exportEngagementReportsToCsv,
  type StudentEngagementSummary,
  type EngagementRiskLevel,
} from '@/services/studentEngagementReportService'
import { StudentIndividualReportModal } from '@/components/student/StudentIndividualReportModal'

export function AdminRelatoriosAlunoTab() {
  const [reports, setReports] = useState<StudentEngagementSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState('')
  const [riskFilter, setRiskFilter] = useState<'todos' | EngagementRiskLevel>('todos')

  // Modal Individual
  const [selectedStudent, setSelectedStudent] = useState<StudentEngagementSummary | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  // Modal legado desativado: a ficha individual (StudentIndividualReportModal) é a fonte única.
  const legacyStudentModalEnabled: boolean = false

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true)
    else setRefreshing(true)

    try {
      const data = await getStudentsEngagementReports()
      setReports(data)
    } catch (err) {
      console.error('Erro ao carregar relatórios de aluno:', err)
      toast.error('Não foi possível carregar os dados de engajamento.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Métricas do Topo
  const stats = useMemo(() => {
    const total = reports.length
    const engajados = reports.filter((r) => r.riskLevel === 'engajado').length
    const mornos = reports.filter((r) => r.riskLevel === 'morno').length
    const emRisco = reports.filter((r) => r.riskLevel === 'em_risco').length
    const criticos = reports.filter((r) => r.riskLevel === 'critico').length
    const mediaScore =
      total > 0 ? Math.round(reports.reduce((acc, r) => acc + r.engagementScore, 0) / total) : 0

    return { total, engajados, mornos, emRisco, criticos, mediaScore }
  }, [reports])

  // Filtragem da Lista
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (riskFilter !== 'todos' && r.riskLevel !== riskFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        return r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)
      }
      return true
    })
  }, [reports, riskFilter, search])

  // Exportação CSV
  const handleExportCsv = () => {
    if (reports.length === 0) {
      toast.error('Nenhum dado disponível para exportar')
      return
    }

    try {
      const csvContent = exportEngagementReportsToCsv(filteredReports)
      const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.setAttribute('href', url)
      link.setAttribute(
        'download',
        `relatorio_engajamento_alunos_${new Date().toISOString().slice(0, 10)}.csv`,
      )
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      toast.success('Relatório CSV exportado com sucesso!')
    } catch (err) {
      console.error('Erro ao exportar CSV:', err)
      toast.error('Erro ao gerar arquivo CSV.')
    }
  }

  // Abertura do WhatsApp Oficial da Donna
  const handleOpenWhatsApp = (student: StudentEngagementSummary) => {
    const rawNumber = DONNA_WHATSAPP_NUMBER
    const message = encodeURIComponent(
      `Olá ${student.name.split(' ')[0]}! Tudo bem? Aqui é da coordenação da Comunidade MudarCurso. Notamos seu progresso e gostaríamos de saber como podemos te apoiar nos seus estudos hoje! 🚀`,
    )
    window.open(`https://wa.me/${rawNumber}?text=${message}`, '_blank')
  }

  const getRiskChip = (level: EngagementRiskLevel, label: string) => {
    switch (level) {
      case 'engajado':
        return (
          <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-black">
            <CheckCircle2 className="h-3 w-3 mr-1" /> {label}
          </Badge>
        )
      case 'morno':
        return (
          <Badge className="bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-black">
            <Clock className="h-3 w-3 mr-1" /> {label}
          </Badge>
        )
      case 'em_risco':
        return (
          <Badge className="bg-orange-100 text-orange-800 border-orange-300 dark:bg-orange-950 dark:text-orange-300 text-[10px] font-black">
            <AlertTriangle className="h-3 w-3 mr-1" /> {label}
          </Badge>
        )
      case 'critico':
        return (
          <Badge className="bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300 text-[10px] font-black">
            <AlertTriangle className="h-3 w-3 mr-1" /> {label}
          </Badge>
        )
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-violet-100/90 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 p-6 text-white shadow-sm dark:border-violet-900/40">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/20 backdrop-blur-xs">
              <BarChart2 className="h-4 w-4 text-emerald-300" />
            </span>
            <h2 className="text-xl font-black tracking-tight">
              Relatórios de Engajamento do Aluno
            </h2>
            <Badge className="bg-emerald-400 text-stone-900 font-black text-[10px] px-2 py-0.5">
              Score 0-100 & Risco
            </Badge>
          </div>
          <p className="text-xs text-violet-100 max-w-xl">
            Acompanhe o termômetro de estudo de cada aluno combinando frequência, aulas concluídas
            (14d), ofensiva, participações no feed e dias sem acesso.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(true)}
            disabled={refreshing}
            className="rounded-xl bg-white/10 text-white border-white/20 hover:bg-white/20 text-xs font-bold"
          >
            <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', refreshing && 'animate-spin')} />
            Atualizar
          </Button>

          <Button
            size="sm"
            onClick={handleExportCsv}
            className="rounded-xl bg-white text-violet-900 hover:bg-white/90 text-xs font-black shadow-xs"
          >
            <Download className="h-4 w-4 mr-1.5 text-violet-600" />
            Exportar CSV
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-violet-100 bg-white p-3.5 shadow-2xs dark:border-violet-900/40 dark:bg-card">
          <span className="text-[10px] font-bold text-muted-foreground uppercase">Base Total</span>
          <div className="text-xl font-black text-foreground mt-0.5">{stats.total}</div>
          <span className="text-[10px] text-muted-foreground">Alunos analisados</span>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3.5 shadow-2xs dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase">
            Engajados (70+)
          </span>
          <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
            {stats.engajados}
          </div>
          <span className="text-[10px] text-emerald-600/80">Estudando a pleno</span>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-3.5 shadow-2xs dark:border-amber-900/40 dark:bg-amber-950/20">
          <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 uppercase">
            Mornos (45-69)
          </span>
          <div className="text-xl font-black text-amber-700 dark:text-amber-300 mt-0.5">
            {stats.mornos}
          </div>
          <span className="text-[10px] text-amber-600/80">Atenção preventiva</span>
        </div>

        <div className="rounded-2xl border border-orange-100 bg-orange-50/40 p-3.5 shadow-2xs dark:border-orange-900/40 dark:bg-orange-950/20">
          <span className="text-[10px] font-bold text-orange-700 dark:text-orange-300 uppercase">
            Em Risco (20-44)
          </span>
          <div className="text-xl font-black text-orange-700 dark:text-orange-300 mt-0.5">
            {stats.emRisco}
          </div>
          <span className="text-[10px] text-orange-600/80">Foco pedagógico</span>
        </div>

        <div className="rounded-2xl border border-rose-100 bg-rose-50/40 p-3.5 shadow-2xs dark:border-rose-900/40 dark:bg-rose-950/20 col-span-2 sm:col-span-1">
          <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 uppercase">
            Críticos (&lt;20)
          </span>
          <div className="text-xl font-black text-rose-700 dark:text-rose-300 mt-0.5">
            {stats.criticos}
          </div>
          <span className="text-[10px] text-rose-600/80">Intervenção urgente</span>
        </div>
      </div>

      {/* Barra de Filtro e Busca */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome ou e-mail do aluno..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 rounded-xl text-xs h-9 bg-white dark:bg-card border-violet-100 dark:border-violet-900/60"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select value={riskFilter} onValueChange={(val: any) => setRiskFilter(val)}>
            <SelectTrigger className="w-full sm:w-44 rounded-xl text-xs h-9 bg-white dark:bg-card">
              <SelectValue placeholder="Nível de Risco" />
            </SelectTrigger>
            <SelectContent className="rounded-xl text-xs">
              <SelectItem value="todos">Todos os Níveis</SelectItem>
              <SelectItem value="engajado">🟢 Engajado</SelectItem>
              <SelectItem value="morno">🟡 Morno</SelectItem>
              <SelectItem value="em_risco">🟠 Em Risco</SelectItem>
              <SelectItem value="critico">🔴 Crítico</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tabela de Alunos */}
      <div className="rounded-3xl border border-violet-100/90 bg-white shadow-xs dark:border-violet-900/40 dark:bg-card overflow-hidden">
        {loading ? (
          <div className="p-6">
            <SkeletonCardRows rows={8} />
          </div>
        ) : filteredReports.length === 0 ? (
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="Nenhum aluno encontrado"
            description={
              reports.length === 0
                ? 'Ainda não há dados de engajamento para exibir. Volte quando houver atividade registrada.'
                : 'Nenhum aluno corresponde aos filtros aplicados. Ajuste a busca ou o nível de risco.'
            }
            action={
              reports.length > 0 ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-xl text-xs font-bold"
                  onClick={() => {
                    setSearch('')
                    setRiskFilter('todos')
                  }}
                >
                  Limpar filtros
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-violet-50/60 dark:bg-violet-950/40 text-muted-foreground font-bold border-b border-violet-100 dark:border-violet-900/40">
                <tr>
                  <th className="py-3 px-4">Aluno</th>
                  <th className="py-3 px-3 text-center">Score</th>
                  <th className="py-3 px-3 text-center">Nível</th>
                  <th className="py-3 px-3 text-center">Aulas (14d)</th>
                  <th className="py-3 px-3 text-center">Ofensiva</th>
                  <th className="py-3 px-3 text-center">Feed (Posts/Coment.)</th>
                  <th className="py-3 px-3 text-center">Dias sem Acesso</th>
                  <th className="py-3 px-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-violet-100/70 dark:divide-violet-900/30">
                {filteredReports.map((r) => (
                  <tr
                    key={r.userId}
                    className="hover:bg-violet-50/40 dark:hover:bg-violet-950/30 transition-colors group"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-8 w-8 rounded-full bg-violet-100 dark:bg-violet-900/60 grid place-items-center font-bold text-violet-700 dark:text-violet-300 text-xs shrink-0">
                          {r.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <strong className="block truncate font-black text-foreground group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                            {r.name}
                          </strong>
                          <span className="block truncate text-[11px] text-muted-foreground">
                            {r.email}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center">
                      <div className="inline-flex flex-col items-center">
                        <span className="font-black text-foreground text-xs">
                          {r.engagementScore}
                        </span>
                        <div className="w-12 mt-1">
                          <Progress
                            value={r.engagementScore}
                            className={cn(
                              'h-1.5',
                              r.engagementScore >= 70
                                ? '[&>div]:bg-emerald-500'
                                : r.engagementScore >= 45
                                  ? '[&>div]:bg-amber-500'
                                  : r.engagementScore >= 20
                                    ? '[&>div]:bg-orange-500'
                                    : '[&>div]:bg-rose-500',
                            )}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-center">
                      {getRiskChip(r.riskLevel, r.riskLabel)}
                    </td>

                    <td className="py-3 px-3 text-center font-bold text-foreground">
                      {r.lessonsCompletedLast14d}{' '}
                      <span className="text-[10px] text-muted-foreground font-normal">
                        ({r.lessonsCompletedTotal} total)
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span className="inline-flex items-center gap-1 font-bold text-orange-600 dark:text-orange-400">
                        <Flame className="h-3 w-3" /> {r.streak}d
                      </span>
                    </td>

                    <td className="py-3 px-3 text-center text-muted-foreground">
                      <span className="font-bold text-foreground">{r.postsCount}</span>p /{' '}
                      <span className="font-bold text-foreground">{r.commentsCount}</span>c
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span
                        className={cn(
                          'font-bold',
                          r.daysInactive > 14
                            ? 'text-rose-600 dark:text-rose-400'
                            : r.daysInactive > 7
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-emerald-600 dark:text-emerald-400',
                        )}
                      >
                        {r.daysInactive === 0 ? 'Hoje' : `${r.daysInactive}d atrás`}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Ver detalhes de ${r.name}`}
                        onClick={() => {
                          setSelectedStudent(r)
                          setModalOpen(true)
                        }}
                        className="h-8 rounded-xl text-xs font-bold text-violet-600 hover:text-violet-700 hover:bg-violet-100/60 dark:hover:bg-violet-950"
                      >
                        Ver Detalhes <ChevronRight className="h-3 w-3 ml-0.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Ficha Individual do Aluno: mesma fonte de dados real usada no dashboard do aluno */}
      {selectedStudent && (
        <StudentIndividualReportModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          studentId={selectedStudent.userId}
          studentName={selectedStudent.name}
          studentEmail={selectedStudent.email}
        />
      )}
      {/* Modal legado (substituído pela ficha individual acima); mantido desativado */}
      {legacyStudentModalEnabled && (
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-2xl rounded-3xl p-6 max-h-[90vh] flex flex-col">
            {selectedStudent && (
              <>
                <DialogHeader className="shrink-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white font-black grid place-items-center text-sm shadow-xs">
                        {selectedStudent.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <DialogTitle className="text-base font-black text-foreground">
                          {selectedStudent.name}
                        </DialogTitle>
                        <p className="text-xs text-muted-foreground">{selectedStudent.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {getRiskChip(selectedStudent.riskLevel, selectedStudent.riskLabel)}
                      <span className="text-xs font-black px-2 py-0.5 rounded-lg bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300">
                        Score: {selectedStudent.engagementScore}/100
                      </span>
                    </div>
                  </div>
                </DialogHeader>

                <div className="overflow-y-auto space-y-5 pt-3 pr-1 flex-1">
                  {/* Métricas Chave do Aluno */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="rounded-2xl border border-violet-100 bg-violet-50/30 p-3 dark:border-violet-900/40 dark:bg-card">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <GraduationCap className="h-3 w-3 text-violet-600" /> Aulas Concluídas
                      </span>
                      <div className="text-base font-black text-foreground mt-0.5">
                        {selectedStudent.lessonsCompletedTotal} aulas
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {selectedStudent.lessonsCompletedLast14d} nos últimos 14d
                      </span>
                    </div>

                    <div className="rounded-2xl border border-violet-100 bg-violet-50/30 p-3 dark:border-violet-900/40 dark:bg-card">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <Clock className="h-3 w-3 text-indigo-600" /> Tempo Assistido
                      </span>
                      <div className="text-base font-black text-foreground mt-0.5">
                        {Math.round(selectedStudent.totalWatchTimeMinutes / 60)}h{' '}
                        {selectedStudent.totalWatchTimeMinutes % 60}m
                      </div>
                      <span className="text-[10px] text-muted-foreground">Estimado em aula</span>
                    </div>

                    <div className="rounded-2xl border border-violet-100 bg-violet-50/30 p-3 dark:border-violet-900/40 dark:bg-card">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <Flame className="h-3 w-3 text-orange-500" /> Ofensiva
                      </span>
                      <div className="text-base font-black text-orange-600 dark:text-orange-400 mt-0.5">
                        {selectedStudent.streak} dias seguidos
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        Recorde: {selectedStudent.streakRecord} dias
                      </span>
                    </div>

                    <div className="rounded-2xl border border-violet-100 bg-violet-50/30 p-3 dark:border-violet-900/40 dark:bg-card">
                      <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                        <MessageSquare className="h-3 w-3 text-pink-500" /> Comunidade
                      </span>
                      <div className="text-base font-black text-foreground mt-0.5">
                        {selectedStudent.postsCount}p / {selectedStudent.commentsCount}c
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {selectedStudent.quizzesCount} simulados feitos
                      </span>
                    </div>
                  </div>

                  {/* Gráfico de Atividade Semanal (Últimas 8 semanas) */}
                  <div className="rounded-2xl border border-violet-100 p-4 bg-white dark:border-violet-900/40 dark:bg-card space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black text-foreground flex items-center gap-1.5">
                        <TrendingUp className="h-4 w-4 text-violet-600" />
                        Atividade nas Últimas 8 Semanas (Aulas assistidas por semana)
                      </h4>
                      <span className="text-[10px] text-muted-foreground">
                        Consistência de estudo
                      </span>
                    </div>

                    <div className="grid grid-cols-8 gap-1.5 items-end h-28 pt-4 px-2 border-b border-violet-100 dark:border-violet-900/40">
                      {selectedStudent.weeklyActivity.map((w, idx) => {
                        const maxWatched = Math.max(
                          1,
                          ...selectedStudent.weeklyActivity.map((item) => item.lessonsWatched),
                        )
                        const barHeight = Math.max(
                          10,
                          Math.round((w.lessonsWatched / maxWatched) * 100),
                        )

                        return (
                          <div
                            key={idx}
                            className="flex flex-col items-center gap-1 h-full justify-end"
                          >
                            <span className="text-[9px] font-bold text-muted-foreground">
                              {w.lessonsWatched}
                            </span>
                            <div
                              style={{ height: `${barHeight}%` }}
                              className={cn(
                                'w-full max-w-[28px] rounded-t-md transition-all',
                                w.lessonsWatched > 0
                                  ? 'bg-gradient-to-t from-violet-600 to-indigo-500 shadow-2xs'
                                  : 'bg-muted/60',
                              )}
                            />
                            <span className="text-[8px] text-muted-foreground truncate w-full text-center">
                              S{w.weekIndex}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* Cursos em Andamento */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-black text-foreground flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-violet-600" />
                      Cursos Matriculados & Progresso
                    </h4>

                    {selectedStudent.coursesInProgress.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-violet-100 p-4 text-center text-xs text-muted-foreground">
                        Nenhuma matrícula ativa registrada.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {selectedStudent.coursesInProgress.map((c) => (
                          <div
                            key={c.courseId}
                            className="flex items-center justify-between gap-3 p-3 rounded-xl border border-violet-100/80 bg-violet-50/20 dark:border-violet-900/30 text-xs"
                          >
                            <div className="min-w-0">
                              <strong className="block truncate font-black text-foreground">
                                {c.courseTitle}
                              </strong>
                              <span className="text-[10px] text-muted-foreground">
                                Última atividade:{' '}
                                {c.lastWatchedAt
                                  ? new Date(c.lastWatchedAt).toLocaleDateString('pt-BR')
                                  : 'Sem registro'}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <div className="w-20">
                                <Progress value={c.progressPct} className="h-1.5" />
                              </div>
                              <span className="font-bold text-violet-700 dark:text-violet-300 w-10 text-right">
                                {c.progressPct}%
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <DialogFooter className="pt-4 border-t shrink-0 flex sm:items-center sm:justify-between gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleOpenWhatsApp(selectedStudent)}
                    className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs flex items-center gap-1.5"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Chamar no WhatsApp ({DONNA_WHATSAPP_DISPLAY})
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setModalOpen(false)}
                    className="rounded-xl text-xs font-bold"
                  >
                    Fechar Relatório
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

export default AdminRelatoriosAlunoTab
