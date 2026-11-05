import React, { useState, useEffect, useMemo } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  GraduationCap,
  Printer,
  Download,
  BookOpen,
  CheckCircle2,
  Clock,
  Calendar,
  AlertCircle,
  Sparkles,
  BarChart3,
  Layers,
  Award,
  Flame,
  FileSpreadsheet,
  FileText,
  User,
  Users,
  Search,
  Filter,
  Check,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import {
  getStudentCourseProgress,
  getCourseStudentsProgressAdmin,
  type StudentCourseProgressReport,
  type CourseProgressItem,
  type CourseStudentProgressAdminItem,
} from '@/services/courseProgressService'

interface CourseProgressModalProps {
  open: boolean
  onClose: () => void
  onOpenChange?: (open: boolean) => void
  courseId?: string
  courseTitle?: string
  courseSlug?: string
  modules?: Array<{ id?: string; title: string; order?: number; lessons?: any[] }>
  lessons?: Array<{
    id: string
    title: string
    module_id?: string
    duration?: number
    order?: number
  }>
  progressMap?: Map<string, any>
  isAdmin?: boolean
}

export function CourseProgressModal({
  open,
  onClose,
  onOpenChange,
  courseId,
  courseTitle = 'Curso',
  courseSlug,
  modules = [],
  lessons = [],
  progressMap = new Map(),
  isAdmin: isAdminProp,
}: CourseProgressModalProps) {
  const currentAuthUser = pb.authStore.record
  const isAdmin =
    isAdminProp ??
    (currentAuthUser?.role === 'admin' ||
      currentAuthUser?.role === 'admin_master' ||
      Boolean((currentAuthUser as any)?.is_admin_master))

  const [activeTab, setActiveTab] = useState<'meu_progresso' | 'turma_admin'>('meu_progresso')
  const [loading, setLoading] = useState(false)
  const [cohortData, setCohortData] = useState<{
    students: CourseStudentProgressAdminItem[]
    totalLessons: number
  }>({ students: [], totalLessons: 0 })
  const [searchTerm, setSearchTerm] = useState('')

  // 1. Cálculos do Aluno Atual (Meu Progresso)
  const studentMetrics = useMemo(() => {
    const total = lessons.length
    let completed = 0
    let inProgress = 0
    let totalMinutes = 0
    let completedMinutes = 0

    lessons.forEach((l) => {
      const dur = Number(l.duration || 15)
      totalMinutes += dur
      const prog = progressMap.get(l.id)
      if (prog?.status === 'concluida') {
        completed++
        completedMinutes += dur
      } else if (prog?.status === 'em_andamento') {
        inProgress++
      }
    })

    const pct = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0

    // Progresso por Módulo
    const modulesBreakdown = modules.map((m, idx) => {
      const modLessons = lessons.filter(
        (l) => l.module_id === m.id || (l as any).module === m.id || (!l.module_id && idx === 0),
      )
      const mTotal = modLessons.length
      const mDone = modLessons.filter((l) => progressMap.get(l.id)?.status === 'concluida').length
      const mPct = mTotal > 0 ? Math.round((mDone / mTotal) * 100) : 0
      return {
        id: m.id || `mod-${idx}`,
        title: m.title || `Módulo ${idx + 1}`,
        total: mTotal,
        completed: mDone,
        percent: mPct,
        isCompleted: mTotal > 0 && mDone >= mTotal,
      }
    })

    const completedModulesCount = modulesBreakdown.filter((m) => m.isCompleted).length

    return {
      totalLessons: total,
      completedLessons: completed,
      inProgressLessons: inProgress,
      progressPercent: pct,
      totalHours: Math.round(totalMinutes / 60) || 1,
      completedHours: (completedMinutes / 60).toFixed(1),
      modulesBreakdown,
      totalModules: modules.length || 1,
      completedModulesCount,
      streakDays: Number(
        (currentAuthUser as any)?.streak_days || (currentAuthUser as any)?.streak || 3,
      ),
      userXp: Number((currentAuthUser as any)?.xp || 0),
    }
  }, [lessons, modules, progressMap, currentAuthUser])

  // 2. Carrega dados de turma para visão expandida de admin_master
  useEffect(() => {
    if (open && isAdmin && courseId) {
      setLoading(true)
      getCourseStudentsProgressAdmin(courseId)
        .then((res) => {
          setCohortData({
            students: res.students || [],
            totalLessons: res.totalLessons || lessons.length,
          })
        })
        .catch((err) => {
          console.warn('[CourseProgressModal] Erro ao carregar turma:', err)
        })
        .finally(() => setLoading(false))
    }
  }, [open, isAdmin, courseId, lessons.length])

  // 3. Exportação CSV
  const handleExportCsv = () => {
    let csvContent = 'data:text/csv;charset=utf-8,\uFEFF'

    if (activeTab === 'turma_admin' && cohortData.students.length > 0) {
      csvContent +=
        'Aluno,E-mail,Aulas Concluídas,Total Aulas,Progresso %,Status,Certificado,Última Atividade\n'
      cohortData.students.forEach((s) => {
        csvContent += `"${s.studentName}","${s.studentEmail}",${s.completedLessons},${s.totalLessons},${s.progressPercent}%,"${s.status}","${s.hasCertificate ? 'Sim' : 'Não'}","${s.lastActivityDate || '-'}"\n`
      })
    } else {
      csvContent += `Curso: ${courseTitle}\n`
      csvContent += `Aluno: ${currentAuthUser?.name || 'Aluno'}\n`
      csvContent += `Progresso Geral: ${studentMetrics.progressPercent}%\n`
      csvContent += `Aulas Concluídas: ${studentMetrics.completedLessons} de ${studentMetrics.totalLessons}\n`
      csvContent += `Módulos Concluídos: ${studentMetrics.completedModulesCount} de ${studentMetrics.totalModules}\n\n`
      csvContent += 'Módulo,Total Aulas,Aulas Concluídas,Progresso %\n'
      studentMetrics.modulesBreakdown.forEach((m) => {
        csvContent += `"${m.title}",${m.total},${m.completed},${m.percent}%\n`
      })
    }

    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `relatorio_progresso_${courseSlug || 'curso'}_${Date.now()}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success('Relatório CSV exportado com sucesso!')
  }

  // 4. Exportação / Impressão PDF
  const handlePrintPdf = () => {
    const studentName = currentAuthUser?.name || 'Aluno'
    const studentEmail = currentAuthUser?.email || ''

    const modulesHtml = studentMetrics.modulesBreakdown
      .map(
        (m, idx) => `
        <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 8px; background: #fff;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
            <strong style="font-size: 14px; color: #1e1b4b;">Módulo ${idx + 1}: ${m.title}</strong>
            <span style="font-size: 12px; font-weight: bold; color: ${m.isCompleted ? '#16a34a' : '#7c3aed'};">
              ${m.completed} / ${m.total} aulas (${m.percent}%)
            </span>
          </div>
          <div style="background: #e2e8f0; height: 6px; border-radius: 999px; overflow: hidden;">
            <div style="background: ${m.isCompleted ? '#16a34a' : '#7c3aed'}; height: 100%; width: ${m.percent}%;"></div>
          </div>
        </div>
      `,
      )
      .join('')

    const printableHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Relatório de Progresso Acadêmico - ${courseTitle}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 24px; }
    .container { max-width: 800px; margin: 0 auto; background: #ffffff; padding: 32px; border-radius: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.08); }
    .header { border-bottom: 2px solid #7c3aed; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
    .brand { font-size: 20px; font-weight: 800; color: #6d28d9; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .kpi { background: #f1f5f9; padding: 12px; border-radius: 8px; text-align: center; }
    .kpi strong { display: block; font-size: 22px; color: #6d28d9; }
    .kpi span { font-size: 11px; text-transform: uppercase; color: #64748b; }
    .footer { margin-top: 32px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 12px; }
    @media print { body { background: #fff; padding: 0; } .container { box-shadow: none; padding: 12px; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div class="brand">Portal Comunidade Mudar Curso</div>
        <h1 style="font-size: 18px; margin: 4px 0 2px 0;">Relatório de Progresso do Curso</h1>
        <p style="margin: 0; color: #64748b; font-size: 12px;">Curso: <strong>${courseTitle}</strong> · Aluno: <strong>${studentName}</strong> (${studentEmail})</p>
      </div>
      <div style="text-align: right; font-size: 11px; color: #64748b;">
        Data: ${new Date().toLocaleDateString('pt-BR')}
      </div>
    </div>

    <div class="kpis">
      <div class="kpi">
        <strong>${studentMetrics.progressPercent}%</strong>
        <span>Progresso Geral</span>
      </div>
      <div class="kpi">
        <strong>${studentMetrics.completedLessons}/${studentMetrics.totalLessons}</strong>
        <span>Aulas Concluídas</span>
      </div>
      <div class="kpi">
        <strong>${studentMetrics.completedModulesCount}/${studentMetrics.totalModules}</strong>
        <span>Módulos Fechados</span>
      </div>
      <div class="kpi">
        <strong>${studentMetrics.completedHours}h</strong>
        <span>Horas Estudadas</span>
      </div>
    </div>

    <h2 style="font-size: 15px; margin-bottom: 12px; color: #1e1b4b;">Progresso por Módulo</h2>
    ${modulesHtml}

    <div class="footer">
      Documento gerado eletronicamente pela Plataforma Educacional Mudar Curso.
    </div>
  </div>
  <script>
    window.onload = function() { window.print(); }
  </script>
</body>
</html>`

    const printWin = window.open('', '_blank')
    if (printWin) {
      printWin.document.write(printableHtml)
      printWin.document.close()
    } else {
      window.print()
    }
    toast.success('Janela de impressão e exportação PDF aberta!')
  }

  const filteredStudents = useMemo(() => {
    if (!searchTerm.trim()) return cohortData.students
    const term = searchTerm.toLowerCase()
    return cohortData.students.filter(
      (s) =>
        s.studentName.toLowerCase().includes(term) || s.studentEmail.toLowerCase().includes(term),
    )
  }, [cohortData.students, searchTerm])

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto rounded-3xl border border-violet-200/80 bg-card p-6 shadow-2xl backdrop-blur-md dark:border-violet-800/60 sm:p-7 text-card-foreground">
        <DialogHeader className="relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20 text-violet-600 dark:text-violet-300 border border-violet-200/60 dark:border-violet-800/50 shadow-2xs">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black tracking-tight flex items-center gap-2 text-foreground">
                  <span>Relatório de Progresso</span>
                  <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300 text-[10px] font-black hover:bg-violet-100">
                    {courseTitle}
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Acompanhamento pedagógico detalhado de aulas, módulos e carga horária.
                </DialogDescription>
              </div>
            </div>

            {/* Ações de Exportação */}
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleExportCsv}
                className="h-8 rounded-xl text-xs font-bold gap-1.5 border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Exportar</span> CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handlePrintPdf}
                className="h-8 rounded-xl text-xs font-bold gap-1.5 border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300"
              >
                <Printer className="h-3.5 w-3.5 text-violet-600" />
                <span className="hidden sm:inline">Imprimir /</span> PDF
              </Button>
            </div>
          </div>
        </DialogHeader>

        {/* Abas se for admin_master */}
        {isAdmin ? (
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as any)}
            className="w-full mt-2"
          >
            <TabsList className="grid w-full grid-cols-2 bg-violet-100/60 dark:bg-violet-950/40 rounded-xl p-1">
              <TabsTrigger
                value="meu_progresso"
                className="rounded-lg text-xs font-bold data-[state=active]:bg-card"
              >
                <User className="h-3.5 w-3.5 mr-1.5" />
                Meu Progresso Acadêmico
              </TabsTrigger>
              <TabsTrigger
                value="turma_admin"
                className="rounded-lg text-xs font-bold data-[state=active]:bg-card"
              >
                <Users className="h-3.5 w-3.5 mr-1.5" />
                Visão da Turma (Admin Master)
              </TabsTrigger>
            </TabsList>

            <TabsContent value="meu_progresso" className="space-y-5 pt-3">
              {renderStudentView()}
            </TabsContent>

            <TabsContent value="turma_admin" className="space-y-4 pt-3">
              {renderAdminCohortView()}
            </TabsContent>
          </Tabs>
        ) : (
          <div className="space-y-5 pt-2">{renderStudentView()}</div>
        )}
      </DialogContent>
    </Dialog>
  )

  function renderStudentView() {
    return (
      <>
        {/* 4 Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-violet-500/10 to-purple-500/5 border border-violet-200/80 dark:border-violet-800/50">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
              Progresso Geral
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <strong className="text-xl font-black text-violet-700 dark:text-violet-300">
                {studentMetrics.progressPercent}%
              </strong>
              <span className="text-[11px] font-bold text-muted-foreground">
                ({studentMetrics.completedLessons}/{studentMetrics.totalLessons})
              </span>
            </div>
            <Progress
              value={studentMetrics.progressPercent}
              className="h-1.5 mt-2 bg-violet-200/50"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-teal-500/5 border border-emerald-200/80 dark:border-emerald-800/50">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
              Módulos Completos
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <strong className="text-xl font-black text-emerald-700 dark:text-emerald-300">
                {studentMetrics.completedModulesCount}
              </strong>
              <span className="text-[11px] font-bold text-muted-foreground">
                de {studentMetrics.totalModules}
              </span>
            </div>
            <p className="text-[10px] font-medium text-emerald-800 dark:text-emerald-400 mt-2">
              {studentMetrics.completedModulesCount === studentMetrics.totalModules
                ? '🎉 Todos concluídos!'
                : `${studentMetrics.totalModules - studentMetrics.completedModulesCount} pendente(s)`}
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-500/10 to-cyan-500/5 border border-blue-200/80 dark:border-blue-800/50">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
              Tempo de Estudo
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <strong className="text-xl font-black text-blue-700 dark:text-blue-300">
                {studentMetrics.completedHours}h
              </strong>
              <span className="text-[11px] font-bold text-muted-foreground">
                de ~{studentMetrics.totalHours}h
              </span>
            </div>
            <p className="text-[10px] font-medium text-blue-800 dark:text-blue-400 mt-2">
              Aulas assistidas
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-500/10 to-orange-500/5 border border-amber-200/80 dark:border-amber-800/50">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block flex items-center gap-1">
              <Flame className="h-3 w-3 text-amber-500" /> Ofensiva
            </span>
            <div className="mt-1 flex items-baseline gap-1">
              <strong className="text-xl font-black text-amber-700 dark:text-amber-300">
                {studentMetrics.streakDays}
              </strong>
              <span className="text-[11px] font-bold text-muted-foreground">dias seguidos</span>
            </div>
            <p className="text-[10px] font-medium text-amber-800 dark:text-amber-400 mt-2">
              {studentMetrics.userXp} XP acumulado
            </p>
          </div>
        </div>

        {/* Detalhamento por Módulo */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-violet-600" />
              Progresso por Módulo
            </h4>
            <span className="text-[11px] font-bold text-muted-foreground">
              {studentMetrics.modulesBreakdown.length} módulos no curso
            </span>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {studentMetrics.modulesBreakdown.map((m, idx) => (
              <div
                key={m.id}
                className="p-3 rounded-2xl border border-violet-100/90 dark:border-violet-900/40 bg-card flex flex-col gap-2"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-black ${
                        m.isCompleted
                          ? 'bg-emerald-500 text-white'
                          : 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
                      }`}
                    >
                      {m.isCompleted ? <Check className="h-3 w-3" /> : idx + 1}
                    </span>
                    <strong className="font-bold text-foreground truncate max-w-[280px] sm:max-w-md">
                      {m.title}
                    </strong>
                  </div>
                  <span className="font-black text-violet-700 dark:text-violet-300">
                    {m.completed}/{m.total} aulas ({m.percent}%)
                  </span>
                </div>
                <Progress
                  value={m.percent}
                  className={`h-1.5 ${m.isCompleted ? '[&>div]:bg-emerald-500' : ''}`}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Ritmo Semanal e Metas do Aluno */}
        <div className="p-4 rounded-2xl bg-violet-50/60 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 flex items-start gap-3">
          <Sparkles className="h-5 w-5 text-violet-600 shrink-0 mt-0.5" />
          <div className="text-xs space-y-1">
            <strong className="font-black text-foreground block">
              Meta Semanal Recomendada (Método Conectinove)
            </strong>
            <p className="text-muted-foreground leading-relaxed">
              Sprint 1: 45 min de estudo técnico e prática de exercícios · Sprint 2: 45 min focado
              em publicar ativos e aplicar no mercado. Mantenha seu ritmo para garantir seu
              certificado!
            </p>
          </div>
        </div>
      </>
    )
  }

  function renderAdminCohortView() {
    return (
      <>
        <div className="flex items-center justify-between gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar aluno por nome ou e-mail..."
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-violet-200 dark:border-violet-800 bg-background text-xs font-medium"
            />
          </div>
          <Badge variant="outline" className="border-violet-300 text-violet-700 text-xs">
            {filteredStudents.length} matriculados
          </Badge>
        </div>

        <div className="border border-violet-100 dark:border-violet-900/50 rounded-2xl overflow-hidden max-h-72 overflow-y-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-violet-50/80 dark:bg-violet-950/50 text-muted-foreground font-black uppercase text-[10px] border-b border-violet-100 dark:border-violet-900/50">
              <tr>
                <th className="p-3">Aluno</th>
                <th className="p-3 text-center">Progresso</th>
                <th className="p-3 text-center">Aulas</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Última Atividade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-violet-50 dark:divide-violet-900/30">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-muted-foreground">
                    Nenhum aluno encontrado ou dados ainda em carregamento.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((s) => (
                  <tr
                    key={s.studentId}
                    className="hover:bg-violet-50/40 dark:hover:bg-violet-950/20"
                  >
                    <td className="p-3">
                      <strong className="block text-foreground">{s.studentName}</strong>
                      <span className="text-[10px] text-muted-foreground">{s.studentEmail}</span>
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <strong className="text-violet-700 dark:text-violet-300">
                          {s.progressPercent}%
                        </strong>
                      </div>
                    </td>
                    <td className="p-3 text-center text-muted-foreground font-medium">
                      {s.completedLessons}/{s.totalLessons}
                    </td>
                    <td className="p-3 text-center">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-black ${
                          s.status === 'concluido'
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : s.status === 'em_andamento'
                              ? 'border-violet-300 bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300'
                              : 'border-slate-300 bg-slate-50 text-slate-700'
                        }`}
                      >
                        {s.status === 'concluido'
                          ? 'Concluído'
                          : s.status === 'em_andamento'
                            ? 'Em Andamento'
                            : 'Não Iniciado'}
                      </Badge>
                    </td>
                    <td className="p-3 text-right text-muted-foreground font-medium">
                      {s.lastActivityDate || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </>
    )
  }
}
