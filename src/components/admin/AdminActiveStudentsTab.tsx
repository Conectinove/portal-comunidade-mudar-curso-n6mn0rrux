import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  Users,
  UserCheck,
  Clock,
  AlertTriangle,
  TrendingUp,
  Download,
  Printer,
  Search,
  Filter,
  Flame,
  Award,
  BookOpen,
  Calendar,
  Send,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  BarChart3,
  Layers,
  GraduationCap,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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
  fetchActiveStudentsReport,
  sendReengagementReminder,
  type ActiveStudentsReport,
  type ActiveStudentItem,
  type StudentEngagementStatus,
} from '@/services/activeStudentsReportService'

export function AdminActiveStudentsTab() {
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState<ActiveStudentsReport | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedTrack, setSelectedTrack] = useState<string>('all')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [sendingReminderId, setSendingReminderId] = useState<string | null>(null)
  const printAreaRef = useRef<HTMLDivElement>(null)

  const loadData = async () => {
    setLoading(true)
    try {
      const data = await fetchActiveStudentsReport()
      setReport(data)
    } catch {
      toast({
        title: 'Erro ao carregar dados',
        description: 'Não foi possível compilar o relatório de alunos ativos.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  // Filtragem da tabela
  const filteredStudents = useMemo(() => {
    if (!report) return []
    return report.allStudents.filter((s) => {
      const matchSearch =
        !searchTerm.trim() ||
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.courseName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.track.toLowerCase().includes(searchTerm.toLowerCase())
      const matchTrack = selectedTrack === 'all' || s.track === selectedTrack
      const matchStatus = selectedStatus === 'all' || s.status === selectedStatus
      return matchSearch && matchTrack && matchStatus
    })
  }, [report, searchTerm, selectedTrack, selectedStatus])

  // Lembrete de reengajamento
  const handleSendReminder = async (student: ActiveStudentItem) => {
    setSendingReminderId(student.id)
    try {
      const res = await sendReengagementReminder(student)
      toast({
        title: 'Lembrete enviado com sucesso! 🚀',
        description: res.whatsappSent
          ? `Notificação in-app criada e WhatsApp entregue para ${student.name}.`
          : `Notificação in-app gravada no portal para ${student.name}.`,
      })
    } catch {
      toast({
        title: 'Erro ao enviar lembrete',
        description: 'Não foi possível disparar a ação.',
        variant: 'destructive',
      })
    } finally {
      setSendingReminderId(null)
    }
  }

  // Exportar CSV Mascarado
  const handleExportCsv = () => {
    if (!report || report.allStudents.length === 0) {
      toast({ title: 'Nenhum aluno para exportar' })
      return
    }

    const headers = [
      'Nome do Aluno',
      'E-mail (Mascarado)',
      'WhatsApp (Mascarado)',
      'Curso / Trilha',
      'Status de Engajamento',
      'Aulas Assistidas',
      'Quizzes Feitos',
      'Posts Comunidade',
      'Ofensiva (Dias)',
      'Progresso (%)',
      'Último Acesso',
      'Dias Sem Acesso',
    ]

    const rows = filteredStudents.map((s) => [
      `"${s.name.replace(/"/g, '""')}"`,
      `"${s.maskedEmail}"`,
      `"${s.maskedPhone}"`,
      `"${s.courseName} - ${s.track}"`,
      `"${s.status}"`,
      s.lessonsWatchedCount,
      s.quizzesCompletedCount,
      s.postsCreatedCount,
      s.streakDays,
      `${s.progressPct}%`,
      `"${s.lastActivityDisplay}"`,
      s.daysInactive,
    ])

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `relatorio_alunos_ativos_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)

    toast({
      title: 'CSV Mascarado baixado!',
      description: 'Telefones e e-mails preservados com máscara de proteção de dados.',
    })
  }

  const handlePrint = () => {
    window.print()
  }

  const getStatusBadge = (status: StudentEngagementStatus) => {
    switch (status) {
      case 'Ativo':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300'
      case 'Em risco':
        return 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950 dark:text-rose-300'
      case 'Inativo':
        return 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-900 dark:text-slate-300'
      case 'Nunca logou':
      default:
        return 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950 dark:text-amber-300'
    }
  }

  return (
    <div className="space-y-6" ref={printAreaRef}>
      {/* Topo / Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 via-indigo-600 to-pink-500 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-foreground">
                  Relatório Avançado de Alunos Ativos
                </h2>
                <Badge className="bg-emerald-600 text-white font-bold text-[10px]">
                  Tempo Real
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Métricas de retenção, tempo de estudo, engajamento e detecção de alunos em risco com
                reengajamento WhatsApp.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrint}
            className="rounded-xl text-xs font-bold gap-1.5 h-9"
          >
            <Printer className="h-3.5 w-3.5 text-muted-foreground" />
            Imprimir
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={loading || !report || report.allStudents.length === 0}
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
            Consolidando dados pedagógicos e frequência dos alunos...
          </p>
        </Card>
      ) : report ? (
        <>
          {/* 1. KPIS PRINCIPAIS */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">Ativos Hoje</span>
                <UserCheck className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-foreground">{report.kpis.activeToday}</div>
              <p className="text-[10px] text-emerald-600 font-bold">Acessaram hoje</p>
            </Card>

            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Ativos (7 Dias)
                </span>
                <Users className="h-4 w-4 text-violet-600" />
              </div>
              <div className="text-2xl font-black text-foreground">{report.kpis.active7d}</div>
              <p className="text-[10px] text-violet-600 font-bold">Frequência semanal</p>
            </Card>

            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Ativos (30 Dias)
                </span>
                <Calendar className="h-4 w-4 text-pink-600" />
              </div>
              <div className="text-2xl font-black text-foreground">{report.kpis.active30d}</div>
              <p className="text-[10px] text-muted-foreground font-medium">
                De {report.kpis.totalEnrolled} matriculados
              </p>
            </Card>

            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Taxa Retenção
                </span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                {report.kpis.retentionRate}%
              </div>
              <p className="text-[10px] text-muted-foreground font-medium">Ativos ÷ Matriculados</p>
            </Card>

            <Card className="p-4 rounded-2xl border-rose-200 dark:border-rose-900 bg-rose-50/40 dark:bg-rose-950/20 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-rose-700 dark:text-rose-300">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Em Risco (14d+)
                </span>
                <AlertTriangle className="h-4 w-4 text-rose-600" />
              </div>
              <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
                {report.kpis.atRiskCount}
              </div>
              <p className="text-[10px] text-rose-600 font-bold">Sem atividade recente</p>
            </Card>

            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">Tempo Médio</span>
                <Clock className="h-4 w-4 text-amber-500" />
              </div>
              <div className="text-2xl font-black text-foreground">
                {report.kpis.averageStudyHours}h
              </div>
              <p className="text-[10px] text-amber-600 font-bold">Estudo acumulado</p>
            </Card>
          </div>

          {/* 2. GRÁFICOS: LINHA DE ATIVOS 30 DIAS & ATIVIDADE POR DIA DA SEMANA */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Gráfico 30 dias */}
            <Card className="lg:col-span-2 p-5 rounded-2xl border-border/80 shadow-xs space-y-4 bg-card">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-violet-600" />
                  <h3 className="text-sm font-extrabold text-foreground">
                    Evolução dos Alunos Ativos Diários (Últimos 30 dias)
                  </h3>
                </div>
                <span className="text-xs font-bold text-violet-600">
                  Média: {Math.round(report.kpis.active30d / 30) || 1} alunos/dia
                </span>
              </div>

              <div className="h-44 flex items-end gap-1 sm:gap-2 pt-6 pb-2 border-b border-border/60">
                {report.chartDaily30d.map((item, idx) => {
                  const maxDaily = Math.max(...report.chartDaily30d.map((d) => d.activeCount), 1)
                  const heightPct = Math.round((item.activeCount / maxDaily) * 100)
                  return (
                    <div
                      key={idx}
                      className="flex-1 flex flex-col items-center gap-1 group relative h-full justify-end"
                    >
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-8 bg-slate-900 text-white text-[10px] font-bold py-0.5 px-1.5 rounded pointer-events-none whitespace-nowrap z-20">
                        {item.displayDate}: {item.activeCount} alunos
                      </div>
                      <div
                        style={{ height: `${Math.max(10, heightPct)}%` }}
                        className="w-full rounded-t-md bg-gradient-to-t from-violet-600 to-indigo-500 hover:from-violet-700 hover:to-indigo-600 transition-all cursor-pointer shadow-xs"
                      />
                      <span className="text-[9px] text-muted-foreground hidden sm:block truncate w-full text-center">
                        {item.displayDate}
                      </span>
                    </div>
                  )
                })}
              </div>
            </Card>

            {/* Atividade por dia da semana */}
            <Card className="p-5 rounded-2xl border-border/80 shadow-xs space-y-4 bg-card">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-pink-600" />
                  <h3 className="text-sm font-extrabold text-foreground">
                    Dia da Semana com Maior Atividade
                  </h3>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                {report.chartWeekdayActivity.map((w) => (
                  <div key={w.dayName} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <strong className="text-foreground">{w.dayName}</strong>
                      <span className="text-xs font-bold text-violet-700 dark:text-violet-300">
                        {w.count} interações
                      </span>
                    </div>
                    <Progress value={w.percentage} className="h-2 rounded-full" />
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* 3. SEGMENTAÇÃO POR CURSO/TRILHA & CATEGORIAS */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Segmentação de Trilhas */}
            <Card className="lg:col-span-2 p-5 rounded-2xl border-border/80 shadow-xs space-y-4 bg-card">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-violet-600" />
                  <h3 className="text-sm font-extrabold text-foreground">
                    Progresso Médio por Curso e Trilha
                  </h3>
                </div>
                <span className="text-xs font-bold text-muted-foreground">
                  {report.trackSegmentation.length} trilhas
                </span>
              </div>

              <div className="space-y-3.5">
                {report.trackSegmentation.map((track) => (
                  <div key={track.trackName} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <strong className="text-foreground">{track.trackName}</strong>
                        <Badge variant="outline" className="text-[10px]">
                          {track.studentsCount} alunos ({track.activeCount} ativos)
                        </Badge>
                      </div>
                      <span className="text-xs font-black text-violet-700 dark:text-violet-300">
                        {track.averageProgressPct}% médio
                      </span>
                    </div>
                    <Progress value={track.averageProgressPct} className="h-2.5 rounded-full" />
                  </div>
                ))}
              </div>
            </Card>

            {/* Categorias de Engajamento */}
            <Card className="p-5 rounded-2xl border-border/80 shadow-xs space-y-4 bg-card">
              <div className="flex items-center justify-between border-b pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  <h3 className="text-sm font-extrabold text-foreground">Diagnóstico de Turma</h3>
                </div>
              </div>

              <div className="space-y-3">
                <div
                  onClick={() =>
                    setSelectedStatus(selectedStatus === 'Nunca logou' ? 'all' : 'Nunca logou')
                  }
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    selectedStatus === 'Nunca logou'
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40'
                      : 'bg-card/70 hover:bg-card border-border'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Nunca Logaram</span>
                    <Badge variant="outline" className="text-amber-700 border-amber-300">
                      {report.segmentCounts.neverLoggedIn} alunos
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Matriculados que ainda não acessaram a plataforma.
                  </p>
                </div>

                <div
                  onClick={() =>
                    setSelectedStatus(selectedStatus === 'Em risco' ? 'all' : 'Em risco')
                  }
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    selectedStatus === 'Em risco'
                      ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40'
                      : 'bg-card/70 hover:bg-card border-border'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Alunos em Risco</span>
                    <Badge variant="outline" className="text-rose-700 border-rose-300">
                      {report.segmentCounts.atRisk} alunos
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Sem nenhuma atividade há mais de 14 dias.
                  </p>
                </div>

                <div
                  onClick={() => setSelectedStatus(selectedStatus === 'Ativo' ? 'all' : 'Ativo')}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    selectedStatus === 'Ativo'
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                      : 'bg-card/70 hover:bg-card border-border'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground">Ativos & Engajados</span>
                    <Badge variant="outline" className="text-emerald-700 border-emerald-300">
                      {report.segmentCounts.active} alunos
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Assistindo aulas e pontuando na comunidade.
                  </p>
                </div>
              </div>
            </Card>
          </div>

          {/* 4. RANKING TOP 20 ALUNOS POR ATIVIDADE */}
          <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs space-y-4 bg-card">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-amber-500" />
                <h3 className="text-base font-black text-foreground">
                  Top 20 Alunos Mais Engajados
                </h3>
              </div>
              <span className="text-xs font-bold text-muted-foreground">
                Baseado em aulas assistidas, simulados e postagens
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {report.top20Students.slice(0, 8).map((st, idx) => (
                <div
                  key={st.id}
                  className="p-3.5 rounded-xl border bg-card/60 flex items-start gap-3 hover:bg-card transition shadow-2xs"
                >
                  <div className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white font-black text-xs shrink-0">
                    #{idx + 1}
                  </div>
                  <div className="space-y-1 min-w-0 flex-1">
                    <strong className="text-xs font-extrabold text-foreground block truncate">
                      {st.name}
                    </strong>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-0.5">
                        <BookOpen className="h-3 w-3 text-violet-500" />
                        {st.lessonsWatchedCount} aulas
                      </span>
                      <span className="flex items-center gap-0.5">
                        <Flame className="h-3 w-3 text-orange-500" />
                        {st.streakDays}d
                      </span>
                    </div>
                    <Progress value={st.progressPct} className="h-1.5 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* 5. TABELA COMPLETA COM FILTROS, MÁSCARA E AÇÃO DE REENGAJAMENTO */}
          <Card className="p-5 sm:p-6 rounded-2xl border-border/80 shadow-xs space-y-4 bg-card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="text-base font-black text-foreground flex items-center gap-2">
                  <Users className="h-4 w-4 text-violet-600" />
                  Listagem Detalhada de Alunos Matriculados
                </h3>
                <p className="text-xs text-muted-foreground">
                  Telefones mascarados no formato <code className="font-mono">
                    (XX) 98***-**12
                  </code>{' '}
                  com ação direta de reengajamento.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Filtro Status */}
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-36 h-8 text-xs font-bold rounded-xl">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos Status</SelectItem>
                    <SelectItem value="Ativo">Ativo</SelectItem>
                    <SelectItem value="Em risco">Em risco</SelectItem>
                    <SelectItem value="Inativo">Inativo</SelectItem>
                    <SelectItem value="Nunca logou">Nunca logou</SelectItem>
                  </SelectContent>
                </Select>

                {/* Filtro Trilha */}
                <Select value={selectedTrack} onValueChange={setSelectedTrack}>
                  <SelectTrigger className="w-44 h-8 text-xs font-bold rounded-xl">
                    <SelectValue placeholder="Todas as Trilhas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas as Trilhas</SelectItem>
                    {report.trackSegmentation.map((t) => (
                      <SelectItem key={t.trackName} value={t.trackName}>
                        {t.trackName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Busca */}
                <div className="relative w-48 sm:w-56">
                  <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <Input
                    placeholder="Buscar aluno..."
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
                    <th className="py-2.5 px-3">Aluno / Contato</th>
                    <th className="py-2.5 px-3">WhatsApp Mascarado</th>
                    <th className="py-2.5 px-3">Curso / Trilha</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Aulas</th>
                    <th className="py-2.5 px-3">Último Acesso</th>
                    <th className="py-2.5 px-3 text-right">Ação de Reengajamento</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground">
                        Nenhum aluno encontrado com os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((st) => (
                      <tr key={st.id} className="hover:bg-muted/40 transition">
                        <td className="py-3 px-3">
                          <strong className="block text-foreground">{st.name}</strong>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {st.maskedEmail}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-foreground">
                          {st.maskedPhone}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-foreground block">
                            {st.courseName}
                          </span>
                          <span className="text-[10px] text-muted-foreground">{st.track}</span>
                        </td>
                        <td className="py-3 px-3">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-bold border ${getStatusBadge(st.status)}`}
                          >
                            {st.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-bold text-foreground">
                            {st.lessonsWatchedCount}
                          </span>
                          <span className="text-[10px] text-muted-foreground ml-1">
                            ({st.progressPct}%)
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap text-muted-foreground">
                          {st.lastActivityDisplay}
                          {st.daysInactive < 900 && (
                            <span className="block text-[10px]">
                              {st.daysInactive === 0 ? 'Hoje' : `há ${st.daysInactive} dias`}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <Button
                            variant={st.status === 'Em risco' ? 'default' : 'outline'}
                            size="sm"
                            disabled={sendingReminderId === st.id}
                            onClick={() => handleSendReminder(st)}
                            className={`h-7 px-2.5 text-[11px] font-bold rounded-xl gap-1 ${
                              st.status === 'Em risco'
                                ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xs'
                                : 'border-violet-200 text-violet-700 hover:bg-violet-50 dark:hover:bg-violet-950/40'
                            }`}
                          >
                            {sendingReminderId === st.id ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              <Send className="h-3 w-3" />
                            )}
                            Reengajar
                          </Button>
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

export default AdminActiveStudentsTab
