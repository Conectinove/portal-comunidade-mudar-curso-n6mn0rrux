import { useState, useMemo } from 'react'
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
} from 'lucide-react'
import { toast } from 'sonner'
import { StudentCourseProgressReport, CourseProgressItem } from '@/services/courseProgressService'

interface CourseProgressReportModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  report: StudentCourseProgressReport | null
  loading?: boolean
}

export function CourseProgressReportModal({
  open,
  onOpenChange,
  report,
  loading = false,
}: CourseProgressReportModalProps) {
  const [filterStatus, setFilterStatus] = useState<
    'todos' | 'em_andamento' | 'concluido' | 'nao_iniciado'
  >('todos')

  const filteredCourses = useMemo(() => {
    if (!report?.courses) return []
    if (filterStatus === 'todos') return report.courses
    return report.courses.filter((c) => c.status === filterStatus)
  }, [report, filterStatus])

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadHtml = () => {
    if (!report) return

    const coursesHtml = report.courses
      .map(
        (c) => `
        <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 12px; background: #fff;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <strong style="font-size: 16px; color: #1e1b4b;">${c.courseTitle}</strong>
            <span style="font-size: 12px; padding: 4px 8px; border-radius: 9999px; font-weight: bold; ${
              c.status === 'concluido'
                ? 'background: #dcfce7; color: #15803d;'
                : c.status === 'em_andamento'
                  ? 'background: #ede9fe; color: #6d28d9;'
                  : 'background: #f1f5f9; color: #64748b;'
            }">
              ${c.status === 'concluido' ? 'Concluído' : c.status === 'em_andamento' ? 'Em Andamento' : 'Não Iniciado'}
            </span>
          </div>
          <div style="display: flex; gap: 20px; font-size: 13px; color: #475569; margin-bottom: 10px;">
            <span>Aulas: <strong>${c.completedLessons} de ${c.totalLessons}</strong></span>
            <span>Progresso: <strong>${c.progressPercent}%</strong></span>
            <span>Carga horária: <strong>${Math.round(c.completedDurationMinutes / 60)}h de ${Math.round(c.totalDurationMinutes / 60)}h</strong></span>
            ${c.lastActivityDate ? `<span>Última atividade: <strong>${c.lastActivityDate}</strong></span>` : ''}
          </div>
          <div style="background: #e2e8f0; height: 8px; border-radius: 4px; overflow: hidden;">
            <div style="background: #8b5cf6; height: 100%; width: ${c.progressPercent}%;"></div>
          </div>
          ${
            c.nextLessons.length > 0 && c.status !== 'concluido'
              ? `
            <div style="margin-top: 10px; font-size: 12px; color: #64748b;">
              <strong>Próximas aulas a concluir:</strong>
              <ul style="margin: 4px 0 0 16px; padding: 0;">
                ${c.nextLessons.map((l) => `<li>${l.title} (${l.durationMinutes || 15} min)</li>`).join('')}
              </ul>
            </div>`
              : ''
          }
        </div>
      `,
      )
      .join('')

    const fullHtml = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Relatório de Progresso de Cursos - ${report.studentName}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px; }
    .container { max-width: 860px; margin: 0 auto; background: #ffffff; padding: 32px; border-radius: 12px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
    .header { border-bottom: 2px solid #8b5cf6; padding-bottom: 20px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; }
    .brand { font-size: 22px; font-weight: bold; color: #6d28d9; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
    .kpi-card { background: #f1f5f9; border-radius: 8px; padding: 12px; text-align: center; }
    .kpi-val { font-size: 22px; font-weight: bold; color: #7c3aed; }
    .kpi-lbl { font-size: 11px; text-transform: uppercase; color: #64748b; margin-top: 4px; }
    .footer { margin-top: 32px; text-align: center; font-size: 11px; color: #94a3b8; border-top: 1px solid #e2e8f0; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div class="brand">Portal Comunidade MudarCurso</div>
        <h1 style="font-size: 20px; margin: 6px 0 2px 0;">Relatório de Progresso Acadêmico</h1>
        <p style="margin: 0; color: #64748b; font-size: 13px;">Aluno(a): <strong>${report.studentName}</strong> ${report.studentEmail ? `(${report.studentEmail})` : ''}</p>
      </div>
      <div style="text-align: right; font-size: 12px; color: #64748b;">
        Emissão: ${new Date().toLocaleDateString('pt-BR')}<br>
        Hora: ${new Date().toLocaleTimeString('pt-BR')}
      </div>
    </div>

    <div class="kpis">
      <div class="kpi-card">
        <div class="kpi-val">${report.totalEnrolledCourses}</div>
        <div class="kpi-lbl">Cursos Matriculados</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-val">${report.averageProgressPercent}%</div>
        <div class="kpi-lbl">Progresso Médio</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-val">${report.totalCompletedCourses}</div>
        <div class="kpi-lbl">Cursos Concluídos</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-val">${Math.round(report.totalTimeDedicatedMinutes / 60)}h</div>
        <div class="kpi-lbl">Tempo Dedicado</div>
      </div>
    </div>

    <h2 style="font-size: 16px; margin: 20px 0 12px 0; color: #334155;">Detalhamento por Curso</h2>
    ${coursesHtml || '<p style="color: #64748b;">Nenhum curso matriculado no momento.</p>'}

    <div class="footer">
      MudarCurso • Portal de Educação e Comunidade • Documento oficial de acompanhamento pedagógico.
    </div>
  </div>
</body>
</html>`

    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `progresso-cursos-${report.studentName.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.html`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Relatório HTML baixado com sucesso!')
  }

  const getStatusBadge = (status: CourseProgressItem['status']) => {
    switch (status) {
      case 'concluido':
        return (
          <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
            Concluído
          </Badge>
        )
      case 'em_andamento':
        return (
          <Badge className="bg-violet-500/20 text-violet-300 border-violet-500/30">
            Em Andamento
          </Badge>
        )
      default:
        return (
          <Badge variant="outline" className="border-slate-700 text-slate-400">
            Não Iniciado
          </Badge>
        )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[92vh] flex flex-col p-0 gap-0 overflow-hidden bg-slate-950 border-violet-900/40 text-slate-100">
        <DialogHeader className="p-6 pb-4 border-b border-violet-900/30 bg-gradient-to-r from-violet-950/50 via-slate-950 to-slate-950">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-400 shrink-0">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                  Progresso de Cursos
                  <Sparkles className="h-4 w-4 text-violet-400" />
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-400">
                  {report ? (
                    <span>
                      Acompanhamento pedagógico de{' '}
                      <strong className="text-violet-300">{report.studentName}</strong>
                    </span>
                  ) : (
                    'Carregando dados dos cursos...'
                  )}
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-2 print:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="h-8 text-xs border-violet-800/40 bg-slate-900/60 hover:bg-slate-800 text-slate-200"
              >
                <Printer className="h-3.5 w-3.5 mr-1" />
                Imprimir
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadHtml}
                disabled={!report || report.courses.length === 0}
                className="h-8 text-xs border-violet-800/40 bg-slate-900/60 hover:bg-slate-800 text-slate-200"
              >
                <Download className="h-3.5 w-3.5 mr-1" />
                Baixar HTML
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="py-16 text-center text-slate-400 space-y-3">
              <div className="h-8 w-8 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm">Consolidando grade de aulas e progresso...</p>
            </div>
          ) : !report || report.courses.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              <BookOpen className="h-10 w-10 text-slate-600 mx-auto" />
              <p className="text-sm">Nenhum curso matriculado localizado.</p>
              <p className="text-xs text-slate-500">
                O aluno precisa estar matriculado ou o catálogo de cursos precisa ter itens
                publicados.
              </p>
            </div>
          ) : (
            <>
              {/* KPIs de topo */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-violet-950/30 border border-violet-800/30 text-center">
                  <div className="text-2xl font-bold text-violet-300">
                    {report.totalEnrolledCourses}
                  </div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wide mt-1">
                    Cursos
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-violet-950/30 border border-violet-800/30 text-center">
                  <div className="text-2xl font-bold text-violet-300">
                    {report.averageProgressPercent}%
                  </div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wide mt-1">
                    Progresso Médio
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-violet-950/30 border border-violet-800/30 text-center">
                  <div className="text-2xl font-bold text-emerald-400">
                    {report.totalCompletedCourses}
                  </div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wide mt-1">
                    Concluídos
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-violet-950/30 border border-violet-800/30 text-center">
                  <div className="text-2xl font-bold text-amber-400">
                    {Math.round(report.totalTimeDedicatedMinutes / 60)}h
                  </div>
                  <div className="text-[11px] text-slate-400 uppercase tracking-wide mt-1">
                    Tempo Dedicado
                  </div>
                </div>
              </div>

              {/* Filtro de status */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Cursos Matriculados ({filteredCourses.length})
                </span>
                <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-xs">
                  {(['todos', 'em_andamento', 'concluido', 'nao_iniciado'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setFilterStatus(st)}
                      className={`px-2.5 py-1 rounded capitalize transition-colors ${
                        filterStatus === st
                          ? 'bg-violet-600 text-white font-medium'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {st === 'todos' ? 'Todos' : st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Lista de cursos */}
              <div className="space-y-4">
                {filteredCourses.map((course) => (
                  <div
                    key={course.courseId}
                    className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-violet-800/40 transition-colors space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="space-y-0.5">
                        <h4 className="font-semibold text-base text-white">{course.courseTitle}</h4>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <BookOpen className="h-3 w-3 text-violet-400" />
                            {course.completedLessons} de {course.totalLessons} aulas concluídas
                          </span>
                          {course.completedDurationMinutes > 0 && (
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3 text-violet-400" />
                              {Math.round(course.completedDurationMinutes / 60)}h dedicadas
                            </span>
                          )}
                          {course.lastActivityDate && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-slate-500" />
                              Última aula: {course.lastActivityDate}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(course.status)}
                        <span className="font-bold text-sm text-violet-300">
                          {course.progressPercent}%
                        </span>
                      </div>
                    </div>

                    {/* Barra de progresso */}
                    <div className="space-y-1">
                      <Progress value={course.progressPercent} className="h-2 bg-slate-800" />
                    </div>

                    {/* Próximas aulas pendentes */}
                    {course.nextLessons.length > 0 && course.status !== 'concluido' && (
                      <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1.5">
                        <div className="text-[11px] font-semibold text-violet-300 uppercase tracking-wider flex items-center gap-1.5">
                          <AlertCircle className="h-3.5 w-3.5 text-violet-400" />
                          Próximas aulas na grade:
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                          {course.nextLessons.map((l) => (
                            <div
                              key={l.id}
                              className="flex items-center justify-between p-1.5 rounded bg-slate-900 border border-slate-800/60 text-slate-300"
                            >
                              <span className="truncate pr-2">
                                #{l.order} {l.title}
                              </span>
                              <span className="text-[10px] text-slate-500 shrink-0">
                                {l.durationMinutes || 15}m
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {course.status === 'concluido' && (
                      <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-950/20 p-2 rounded border border-emerald-900/40">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Todas as aulas da grade deste curso foram concluídas!</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
