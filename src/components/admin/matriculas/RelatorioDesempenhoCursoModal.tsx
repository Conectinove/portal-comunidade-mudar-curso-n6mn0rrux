import { useEffect, useMemo, useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { pb } from '@/lib/pocketbase/client'
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  HeartHandshake,
  Layers,
  Loader2,
  Printer,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { toast } from 'sonner'
import { StudentIndividualReportModal } from '@/components/student/StudentIndividualReportModal'

export interface RelatorioDesempenhoCursoModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  courseId: string | null
  courseTitle?: string
  onOpenClassReport?: (classId: string) => void
}

interface TurmaStat {
  id: string
  name: string
  status: string
  studentsCount: number
  avgAttendance: number
  avgProgress: number
  totalXp: number
  lessonsCount: number
  finishedLessonsCount: number
}

interface AlunoRisco {
  userId: string
  name: string
  email?: string
  className: string
  classId: string
  attendanceRate: number
  progressPct: number
  reason: string
}

type PeriodOption = '7' | '30' | '90' | '180'

export function RelatorioDesempenhoCursoModal({
  open,
  onOpenChange,
  courseId,
  courseTitle,
  onOpenClassReport,
}: RelatorioDesempenhoCursoModalProps) {
  const [period, setPeriod] = useState<PeriodOption>('30')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [resolvedCourseTitle, setResolvedCourseTitle] = useState(courseTitle || '')
  const [turmas, setTurmas] = useState<TurmaStat[]>([])
  const [alunosRisco, setAlunosRisco] = useState<AlunoRisco[]>([])
  const [totalStudents, setTotalStudents] = useState(0)
  const [avgAttendanceCourse, setAvgAttendanceCourse] = useState(0)
  const [avgProgressCourse, setAvgProgressCourse] = useState(0)
  const [totalXpCourse, setTotalXpCourse] = useState(0)
  const [npsCourse, setNpsCourse] = useState<{ avg: number; count: number; score: number }>({
    avg: 0,
    count: 0,
    score: 0,
  })
  const [slaAdherenceRate, setSlaAdherenceRate] = useState(100)

  // Modal de aluno individual em risco
  const [selectedStudent, setSelectedStudent] = useState<{
    id: string
    name: string
    email?: string
  } | null>(null)

  useEffect(() => {
    if (!open || !courseId) return

    let cancelled = false
    async function loadData() {
      setLoading(true)
      setError(null)
      try {
        const periodDays = parseInt(period, 10)
        const periodStartDate = new Date(
          Date.now() - periodDays * 24 * 60 * 60 * 1000,
        ).toISOString()

        // 1. Dados do Curso
        let cName = courseTitle || ''
        try {
          const cRec = await pb.collection('courses').getOne(courseId)
          if (cRec?.title) {
            cName = cRec.title
            setResolvedCourseTitle(cRec.title)
          }
        } catch {
          /* intentionally ignored */
        }

        // 2. Turmas do Curso (course_classes)
        const classes = await pb
          .collection('course_classes')
          .getFullList({
            filter: `course = "${courseId}"`,
            sort: 'name',
          })
          .catch(() => [] as any[])

        const classIds = classes.map((c: any) => c.id)

        // 3. Aulas do Curso na grade principal (classroom_lessons)
        const courseLessons = await pb
          .collection('classroom_lessons')
          .getFullList({
            filter: `course_id = "${courseId}" && published = true`,
          })
          .catch(() => [] as any[])
        const totalCourseLessonsCount = courseLessons.length || 1

        // 4. Matrículas das turmas (enrollments)
        let enrollments: any[] = []
        if (classIds.length > 0) {
          const filterClass = classIds
            .slice(0, 30)
            .map((id: string) => `class = "${id}"`)
            .join(' || ')
          enrollments = await pb
            .collection('enrollments')
            .getFullList({
              filter: `(${filterClass})`,
              expand: 'student',
            })
            .catch(() => [] as any[])
        }

        // Mapear alunos por turma e global
        const studentToClasses: Record<string, string[]> = {}
        const studentInfoMap: Record<
          string,
          { name: string; email?: string; classId: string; className: string }
        > = {}
        const classStudentsMap: Record<string, Set<string>> = {}

        for (const c of classes) {
          classStudentsMap[c.id] = new Set()
        }

        for (const enr of enrollments) {
          const uid = enr.student || enr.expand?.student?.id
          const cid = enr.class
          if (uid && cid) {
            if (!studentToClasses[uid]) studentToClasses[uid] = []
            studentToClasses[uid].push(cid)

            if (!classStudentsMap[cid]) classStudentsMap[cid] = new Set()
            classStudentsMap[cid].add(uid)

            const cNameFound = classes.find((c: any) => c.id === cid)?.name || 'Turma'
            if (!studentInfoMap[uid]) {
              studentInfoMap[uid] = {
                name: enr.student_name || enr.expand?.student?.name || 'Aluno(a)',
                email: enr.student_email || enr.expand?.student?.email,
                classId: cid,
                className: cNameFound,
              }
            }
          }
        }

        const allStudentIds = Object.keys(studentInfoMap)

        // 5. Presença (attendance_records) filtradas por período e turmas
        let attendanceRecords: any[] = []
        if (classIds.length > 0) {
          const filterClassAtt = classIds
            .slice(0, 30)
            .map((id: string) => `class = "${id}"`)
            .join(' || ')
          attendanceRecords = await pb
            .collection('attendance_records')
            .getFullList({
              filter: `(${filterClassAtt}) && created >= "${periodStartDate}"`,
            })
            .catch(() => [] as any[])
        }

        // Estatísticas de presença por aluno e por turma
        const attByStudent: Record<string, { presents: number; lates: number; total: number }> = {}
        const attByClass: Record<string, { presents: number; lates: number; total: number }> = {}

        for (const att of attendanceRecords) {
          const uid = att.user || att.student
          const cid = att.class
          const rawStatus = String(att.status || '').toLowerCase()
          const isPresent = rawStatus === 'present' || rawStatus === 'presente'
          const isLate = rawStatus === 'late' || rawStatus === 'atrasado'

          if (uid) {
            if (!attByStudent[uid]) attByStudent[uid] = { presents: 0, lates: 0, total: 0 }
            attByStudent[uid].total++
            if (isPresent) attByStudent[uid].presents++
            else if (isLate) attByStudent[uid].lates++
          }

          if (cid) {
            if (!attByClass[cid]) attByClass[cid] = { presents: 0, lates: 0, total: 0 }
            attByClass[cid].total++
            if (isPresent) attByClass[cid].presents++
            else if (isLate) attByClass[cid].lates++
          }
        }

        // 6. Progresso dos alunos no curso (lesson_progress)
        const courseLessonIds = new Set(courseLessons.map((l: any) => l.id))
        let progressByStudent: Record<string, number> = {}

        if (allStudentIds.length > 0 && courseLessonIds.size > 0) {
          const userChunk = allStudentIds.slice(0, 30)
          const filterUserLp = userChunk.map((id) => `user = "${id}"`).join(' || ')
          const progressList = await pb
            .collection('lesson_progress')
            .getFullList({
              filter: `(${filterUserLp}) && status = "concluida"`,
            })
            .catch(() => [] as any[])

          for (const lp of progressList) {
            if (courseLessonIds.has(lp.lesson)) {
              progressByStudent[lp.user] = (progressByStudent[lp.user] || 0) + 1
            }
          }
        }

        // 7. XP gerado no período por aluno e turma
        let xpByStudent: Record<string, number> = {}
        let xpByClass: Record<string, number> = {}
        let sumTotalXp = 0

        if (allStudentIds.length > 0) {
          const userChunk = allStudentIds.slice(0, 30)
          const filterUserXp = userChunk.map((id) => `user = "${id}"`).join(' || ')
          const xpRecords = await pb
            .collection('xp_history')
            .getFullList({
              filter: `(${filterUserXp}) && created >= "${periodStartDate}"`,
            })
            .catch(() => [] as any[])

          for (const r of xpRecords) {
            const uid = r.user
            const amt = Number(r.amount || 0)
            xpByStudent[uid] = (xpByStudent[uid] || 0) + amt
            sumTotalXp += amt

            const cids = studentToClasses[uid] || []
            for (const cid of cids) {
              xpByClass[cid] = (xpByClass[cid] || 0) + amt
            }
          }
        }

        // 8. Aulas da turma (class_lessons) para SLA e totalização
        let classLessonsList: any[] = []
        if (classIds.length > 0) {
          const filterCL = classIds
            .slice(0, 30)
            .map((id: string) => `class = "${id}"`)
            .join(' || ')
          classLessonsList = await pb
            .collection('class_lessons')
            .getFullList({
              filter: `(${filterCL})`,
            })
            .catch(() => [] as any[])
        }

        const lessonsByClass: Record<string, { total: number; finished: number }> = {}
        for (const cl of classLessonsList) {
          const cid = cl.class
          if (!lessonsByClass[cid]) lessonsByClass[cid] = { total: 0, finished: 0 }
          lessonsByClass[cid].total++
          if (cl.status === 'concluida') lessonsByClass[cid].finished++
        }

        // 9. NPS do curso e das turmas
        let npsResponses: any[] = []
        if (allStudentIds.length > 0) {
          const filterNps = allStudentIds
            .slice(0, 30)
            .map((id) => `user = "${id}"`)
            .join(' || ')
          npsResponses = await pb
            .collection('nps_responses')
            .getFullList({
              filter: `(${filterNps}) && created >= "${periodStartDate}"`,
            })
            .catch(() => [] as any[])
        }

        let npsPromoters = 0
        let npsDetractors = 0
        let npsSum = 0
        for (const nr of npsResponses) {
          const sc = Number(nr.score || 0)
          npsSum += sc
          if (sc >= 9) npsPromoters++
          else if (sc <= 6) npsDetractors++
        }
        const npsCount = npsResponses.length
        const npsAvg = npsCount > 0 ? Math.round((npsSum / npsCount) * 10) / 10 : 0
        const npsScore =
          npsCount > 0 ? Math.round(((npsPromoters - npsDetractors) / npsCount) * 100) : 0

        // Consolidar Comparativo por Turma
        const calculatedTurmas: TurmaStat[] = classes.map((c: any) => {
          const sSet = classStudentsMap[c.id] || new Set()
          const sCount = sSet.size
          const att = attByClass[c.id] || { presents: 0, lates: 0, total: 0 }
          const avgAtt =
            att.total > 0 ? Math.round(((att.presents + att.lates * 0.5) / att.total) * 100) : 100

          let progressSum = 0
          for (const uid of sSet) {
            const completed = progressByStudent[uid] || 0
            const pct = Math.min(100, Math.round((completed / totalCourseLessonsCount) * 100))
            progressSum += pct
          }
          const avgProg = sCount > 0 ? Math.round(progressSum / sCount) : 0
          const lData = lessonsByClass[c.id] || { total: 0, finished: 0 }

          return {
            id: c.id,
            name: c.name || 'Turma sem nome',
            status: c.status || 'ativa',
            studentsCount: sCount,
            avgAttendance: avgAtt,
            avgProgress: avgProg,
            totalXp: xpByClass[c.id] || 0,
            lessonsCount: lData.total,
            finishedLessonsCount: lData.finished,
          }
        })

        // Médias Consolidadas do Curso
        const totalUniqueStudents = allStudentIds.length
        let totalAttSum = 0
        let totalProgSum = 0

        for (const uid of allStudentIds) {
          const att = attByStudent[uid]
          const attRate =
            att && att.total > 0
              ? Math.round(((att.presents + att.lates * 0.5) / att.total) * 100)
              : 100
          totalAttSum += attRate

          const completed = progressByStudent[uid] || 0
          const progRate = Math.min(100, Math.round((completed / totalCourseLessonsCount) * 100))
          totalProgSum += progRate
        }

        const consolidatedAttendance =
          totalUniqueStudents > 0 ? Math.round(totalAttSum / totalUniqueStudents) : 100
        const consolidatedProgress =
          totalUniqueStudents > 0 ? Math.round(totalProgSum / totalUniqueStudents) : 0

        // SLA de turmas com aulas concluídas vs chamadas
        let compliantClasses = 0
        for (const t of calculatedTurmas) {
          if (t.finishedLessonsCount === 0 || (attByClass[t.id] && attByClass[t.id].total > 0)) {
            compliantClasses++
          }
        }
        const slaRate =
          calculatedTurmas.length > 0
            ? Math.round((compliantClasses / calculatedTurmas.length) * 100)
            : 100

        // Alunos em Risco: Frequência < 75% OU Progresso significativamente abaixo da média
        const riskList: AlunoRisco[] = []
        for (const uid of allStudentIds) {
          const info = studentInfoMap[uid]
          const att = attByStudent[uid]
          const attRate =
            att && att.total > 0
              ? Math.round(((att.presents + att.lates * 0.5) / att.total) * 100)
              : 100

          const completed = progressByStudent[uid] || 0
          const progRate = Math.min(100, Math.round((completed / totalCourseLessonsCount) * 100))

          const isAttendanceRisk = att && att.total > 0 && attRate < 75
          const isProgressRisk = consolidatedProgress >= 30 && progRate <= consolidatedProgress - 25

          if (isAttendanceRisk || isProgressRisk) {
            let reason = ''
            if (isAttendanceRisk && isProgressRisk) {
              reason = `Frequência baixa (${attRate}%) e atraso de progresso (${progRate}%)`
            } else if (isAttendanceRisk) {
              reason = `Frequência em risco (${attRate}% < 75% mínimo)`
            } else {
              reason = `Progresso muito abaixo da média (${progRate}% vs ${consolidatedProgress}% do curso)`
            }

            riskList.push({
              userId: uid,
              name: info.name,
              email: info.email,
              classId: info.classId,
              className: info.className,
              attendanceRate: attRate,
              progressPct: progRate,
              reason,
            })
          }
        }

        riskList.sort((a, b) => a.attendanceRate - b.attendanceRate)

        if (!cancelled) {
          setTurmas(calculatedTurmas)
          setTotalStudents(totalUniqueStudents)
          setAvgAttendanceCourse(consolidatedAttendance)
          setAvgProgressCourse(consolidatedProgress)
          setTotalXpCourse(sumTotalXp)
          setNpsCourse({ avg: npsAvg, count: npsCount, score: npsScore })
          setSlaAdherenceRate(slaRate)
          setAlunosRisco(riskList)
        }
      } catch (err: any) {
        console.error('[RelatorioDesempenhoCursoModal] Erro ao consolidar relatório do curso:', err)
        if (!cancelled) {
          setError('Não foi possível carregar as métricas agregadas deste curso.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadData()
    return () => {
      cancelled = true
    }
  }, [open, courseId, courseTitle, period])

  // Dados para o gráfico Recharts
  const chartData = useMemo(() => {
    return turmas.map((t) => ({
      name: t.name.length > 18 ? t.name.slice(0, 16) + '...' : t.name,
      fullName: t.name,
      progresso: t.avgProgress,
      frequencia: t.avgAttendance,
      matriculados: t.studentsCount,
      xp: t.totalXp,
    }))
  }, [turmas])

  const handlePrint = () => {
    window.print()
  }

  // Baixar HTML autocontido
  const handleDownloadHtml = () => {
    const reportHtml = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Relatório de Curso — ${resolvedCourseTitle || 'Curso'}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 32px; color: #1e1b4b; background: #fff; line-height: 1.5; }
          .header { border-bottom: 2px solid #8b5cf6; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
          .title { font-size: 24px; font-weight: 900; color: #5b21b6; margin: 0; }
          .subtitle { font-size: 13px; color: #6b7280; margin-top: 4px; }
          .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
          .kpi-card { border: 1px solid #ddd6fe; border-radius: 12px; padding: 14px; background: #fdfcff; }
          .kpi-label { font-size: 10px; font-weight: 800; text-transform: uppercase; color: #7c3aed; }
          .kpi-value { font-size: 22px; font-weight: 900; color: #1e1b4b; margin-top: 4px; }
          .kpi-desc { font-size: 10px; color: #6b7280; }
          .section { margin-bottom: 24px; }
          .section-title { font-size: 14px; font-weight: 800; color: #5b21b6; margin-bottom: 8px; border-left: 4px solid #8b5cf6; padding-left: 8px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 8px; }
          th { background: #f5f3ff; text-align: left; padding: 8px 10px; font-size: 10px; text-transform: uppercase; color: #6b7280; border-bottom: 1px solid #ddd6fe; }
          td { padding: 8px 10px; border-bottom: 1px solid #f3f4f6; }
          .badge { display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-weight: bold; }
          .badge-ok { background: #d1fae5; color: #065f46; }
          .badge-risk { background: #fee2e2; color: #991b1b; }
          .footer { margin-top: 36px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; text-align: center; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #7c3aed;">Portal MudarCurso · Relatório Executivo de Curso</div>
            <h1 class="title">${resolvedCourseTitle || 'Curso'}</h1>
            <div class="subtitle">Período: últimos ${period} dias · Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
          <div style="font-size: 12px; font-weight: 800; background: #8b5cf6; color: #fff; padding: 6px 14px; border-radius: 20px;">Relatório de Curso</div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Turmas Ativas</div>
            <div class="kpi-value">${turmas.length}</div>
            <div class="kpi-desc">Turmas vinculadas ao curso</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Alunos Matriculados</div>
            <div class="kpi-value">${totalStudents}</div>
            <div class="kpi-desc">Matrículas ativas no curso</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Progresso Médio</div>
            <div class="kpi-value">${avgProgressCourse}%</div>
            <div class="kpi-desc">Conclusão média das aulas</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Frequência Média</div>
            <div class="kpi-value">${avgAttendanceCourse}%</div>
            <div class="kpi-desc">Presença consolidada</div>
          </div>
        </div>

        <div class="kpi-grid" style="grid-template-columns: repeat(3, 1fr); margin-top: -12px;">
          <div class="kpi-card">
            <div class="kpi-label">XP Total no Curso</div>
            <div class="kpi-value">${totalXpCourse.toLocaleString('pt-BR')} XP</div>
            <div class="kpi-desc">Gamificação gerada no período</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">NPS Médio</div>
            <div class="kpi-value">${npsCourse.count > 0 ? npsCourse.avg : '—'} / 10</div>
            <div class="kpi-desc">${npsCourse.count} respostas (Score ${npsCourse.score})</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Aderência ao SLA</div>
            <div class="kpi-value">${slaAdherenceRate}%</div>
            <div class="kpi-desc">Turmas com chamadas em dia</div>
          </div>
        </div>

        <div class="section">
          <div class="section-title">Comparativo entre as Turmas do Curso (${turmas.length})</div>
          <table>
            <thead>
              <tr>
                <th>Turma</th>
                <th style="text-align: center;">Matriculados</th>
                <th style="text-align: center;">Presença Média</th>
                <th style="text-align: center;">Progresso Médio</th>
                <th style="text-align: right;">XP Total</th>
              </tr>
            </thead>
            <tbody>
              ${turmas
                .map(
                  (t) => `
                <tr>
                  <td><strong>${t.name}</strong></td>
                  <td style="text-align: center;">${t.studentsCount}</td>
                  <td style="text-align: center; font-weight: bold; color: ${t.avgAttendance >= 75 ? '#059669' : '#dc2626'};">${t.avgAttendance}%</td>
                  <td style="text-align: center; font-weight: bold;">${t.avgProgress}%</td>
                  <td style="text-align: right; font-weight: bold; color: #7c3aed;">${t.totalXp.toLocaleString('pt-BR')} XP</td>
                </tr>
              `,
                )
                .join('')}
            </tbody>
          </table>
        </div>

        ${
          alunosRisco.length > 0
            ? `
        <div class="section">
          <div class="section-title">Alunos em Risco Pedagógico (${alunosRisco.length})</div>
          <table>
            <thead>
              <tr>
                <th>Aluno</th>
                <th>Turma</th>
                <th style="text-align: center;">Frequência</th>
                <th style="text-align: center;">Progresso</th>
                <th>Motivo de Alerta</th>
              </tr>
            </thead>
            <tbody>
              ${alunosRisco
                .map(
                  (a) => `
                <tr>
                  <td><strong>${a.name}</strong><br/><span style="color:#9ca3af; font-size:10px;">${a.email || ''}</span></td>
                  <td>${a.className}</td>
                  <td style="text-align: center;"><span class="badge ${a.attendanceRate >= 75 ? 'badge-ok' : 'badge-risk'}">${a.attendanceRate}%</span></td>
                  <td style="text-align: center; font-weight: bold;">${a.progressPct}%</td>
                  <td style="color: #b91c1c; font-size: 11px;">${a.reason}</td>
                </tr>
              `,
                )
                .join('')}
            </tbody>
          </table>
        </div>
        `
            : ''
        }

        <div class="footer">
          Documento gerado pelo Portal Comunidade MudarCurso. Gestão Acadêmica & Acompanhamento de Cursos.
        </div>
      </body>
      </html>
    `

    const blob = new Blob([reportHtml], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-curso-${(resolvedCourseTitle || 'curso').toLowerCase().replace(/[^a-z0-9]/g, '-')}-${new Date().toISOString().slice(0, 10)}.html`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Relatório do curso baixado em HTML com sucesso!')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-[28px] border-violet-200 dark:border-violet-900/60 p-0 shadow-2xl">
        {/* Top Header Violeta Planner 360 */}
        <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 p-6 text-white rounded-t-[28px]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-black uppercase tracking-wider text-violet-100">
                <BarChart3 className="h-3.5 w-3.5" /> Relatório Executivo de Curso
              </div>
              <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {resolvedCourseTitle || 'Relatório de Curso'}
              </DialogTitle>
              <DialogDescription className="text-xs text-violet-100/90 font-medium">
                Desempenho consolidado por curso, comparativo de turmas, SLA e alunos em atenção.
              </DialogDescription>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto print:hidden">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadHtml}
                className="h-9 rounded-2xl bg-white/10 hover:bg-white/20 border-white/20 text-white text-xs font-bold gap-1.5"
              >
                <Download className="h-3.5 w-3.5" /> Baixar HTML
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handlePrint}
                className="h-9 rounded-2xl bg-white/10 hover:bg-white/20 border-white/20 text-white text-xs font-bold gap-1.5"
              >
                <Printer className="h-3.5 w-3.5" /> Imprimir
              </Button>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Barra de Filtro de Período */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-violet-50/70 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 text-xs print:hidden">
            <div className="flex items-center gap-2">
              <span className="font-bold text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5 text-violet-600" /> Período de Análise:
              </span>
              <div className="inline-flex rounded-xl bg-white dark:bg-neutral-900 p-0.5 border border-violet-200 dark:border-violet-800">
                {(['7', '30', '90', '180'] as PeriodOption[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-black transition ${
                      period === p
                        ? 'bg-violet-600 text-white shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {p}d
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[11px] text-muted-foreground font-semibold flex items-center gap-1.5">
              <span>Recalculando métricas para os últimos {period} dias</span>
              <RotateCcw className="h-3 w-3 text-violet-500" />
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-violet-600 mx-auto" />
              <p className="text-sm font-bold text-muted-foreground">
                Consolidando turmas, progresso médio e frequência do curso...
              </p>
            </div>
          ) : error ? (
            <div className="p-6 rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-2 font-bold">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <>
              {/* GRID 1: KPIs Agregados do Curso */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {/* Turmas Ativas */}
                <div className="p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/50 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      Turmas Ativas
                    </span>
                    <Layers className="h-4 w-4 text-violet-600" />
                  </div>
                  <div className="text-2xl font-black text-foreground">{turmas.length}</div>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    Turmas cadastradas no curso
                  </p>
                </div>

                {/* Alunos Matriculados */}
                <div className="p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/50 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      Matriculados
                    </span>
                    <Users className="h-4 w-4 text-indigo-600" />
                  </div>
                  <div className="text-2xl font-black text-foreground">{totalStudents}</div>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    Total de alunos no curso
                  </p>
                </div>

                {/* Progresso Médio de Conclusão */}
                <div className="p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/50 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      Progresso Médio
                    </span>
                    <GraduationCap className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-foreground">{avgProgressCourse}%</div>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    Conclusão média das matrículas
                  </p>
                </div>

                {/* Frequência Média Consolidada */}
                <div className="p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/50 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      Frequência Média
                    </span>
                    <UserCheck className="h-4 w-4 text-teal-600" />
                  </div>
                  <div className="text-2xl font-black text-foreground">{avgAttendanceCourse}%</div>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    Presença agregada nas chamadas
                  </p>
                </div>
              </div>

              {/* GRID 2: KPIs Complementares (XP, NPS, SLA) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* XP Total Gerado */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50/50 to-white dark:from-amber-950/20 dark:to-card border border-amber-100 dark:border-amber-900/40 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      XP Total do Curso
                    </span>
                    <Sparkles className="h-4 w-4 text-amber-500" />
                  </div>
                  <div className="text-2xl font-black text-foreground">
                    {totalXpCourse > 0 ? `${totalXpCourse.toLocaleString('pt-BR')} XP` : '—'}
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    Gamificação acumulada no período de {period}d
                  </p>
                </div>

                {/* NPS Médio das Turmas */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-50/50 to-white dark:from-purple-950/20 dark:to-card border border-purple-100 dark:border-purple-900/40 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      NPS Médio
                    </span>
                    <HeartHandshake className="h-4 w-4 text-purple-600" />
                  </div>
                  <div className="text-2xl font-black text-foreground">
                    {npsCourse.count > 0 ? `${npsCourse.avg} / 10` : '—'}
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    {npsCourse.count > 0
                      ? `${npsCourse.count} avaliação(ões) · NPS Score ${npsCourse.score}`
                      : 'Sem avaliações no período'}
                  </p>
                </div>

                {/* Taxa de Aderência ao SLA */}
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-card border border-emerald-100 dark:border-emerald-900/40 shadow-2xs space-y-1">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="text-[10px] font-black uppercase tracking-wider">
                      Aderência SLA das Turmas
                    </span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="text-2xl font-black text-foreground">{slaAdherenceRate}%</div>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    Chamadas e feedback executados nos prazos
                  </p>
                </div>
              </div>

              {/* SEÇÃO 3: Gráfico Recharts de Conclusão por Turma */}
              <div className="p-5 rounded-3xl border border-violet-100 dark:border-violet-900/40 bg-card space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                    <TrendingUp className="h-4 w-4 text-violet-600" />
                    Comparativo de Conclusão e Frequência por Turma
                  </span>
                  <Badge variant="outline" className="text-[10px] font-bold border-violet-200">
                    {turmas.length} turma(s)
                  </Badge>
                </div>

                {chartData.length > 0 ? (
                  <div className="h-56 w-full pt-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={chartData}
                        margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                        <XAxis dataKey="name" fontSize={11} tickLine={false} />
                        <YAxis domain={[0, 100]} fontSize={11} tickLine={false} />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload || !payload.length) return null
                            const item = payload[0].payload
                            return (
                              <div className="rounded-xl border border-violet-200 bg-background/95 p-2.5 shadow-md text-xs backdrop-blur-xs space-y-1">
                                <p className="font-extrabold text-foreground">{item.fullName}</p>
                                <p className="text-violet-600 font-bold">
                                  Progresso Médio: {item.progresso}%
                                </p>
                                <p className="text-emerald-600 font-bold">
                                  Frequência Média: {item.frequencia}%
                                </p>
                                <p className="text-muted-foreground text-[10px]">
                                  {item.matriculados} aluno(s) · {item.xp.toLocaleString('pt-BR')}{' '}
                                  XP
                                </p>
                              </div>
                            )
                          }}
                        />
                        <Bar
                          dataKey="progresso"
                          fill="#8b5cf6"
                          radius={[6, 6, 0, 0]}
                          name="Progresso (%)"
                        />
                        <Bar
                          dataKey="frequencia"
                          fill="#10b981"
                          radius={[6, 6, 0, 0]}
                          name="Frequência (%)"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl">
                    Nenhuma turma cadastrada neste curso.
                  </div>
                )}
              </div>

              {/* SEÇÃO 4: Comparativo entre as Turmas do Curso (Tabela) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm flex items-center gap-2">
                    <Layers className="h-4 w-4 text-violet-600" />
                    Comparativo entre as Turmas do Curso ({turmas.length})
                  </h3>
                </div>

                {turmas.length === 0 ? (
                  <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl">
                    Nenhuma turma encontrada para este curso.
                  </div>
                ) : (
                  <div className="rounded-2xl border border-violet-100 dark:border-violet-900/60 overflow-hidden">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-violet-50/70 dark:bg-violet-950/40 text-[10px] font-black uppercase text-muted-foreground border-b">
                        <tr>
                          <th className="py-2.5 px-3">Turma</th>
                          <th className="py-2.5 px-3 text-center">Matriculados</th>
                          <th className="py-2.5 px-3 text-center">Presença Média</th>
                          <th className="py-2.5 px-3 text-center">Progresso Médio</th>
                          <th className="py-2.5 px-3 text-right">XP Total</th>
                          <th className="py-2.5 px-3 text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-violet-100/60 dark:divide-violet-900/30">
                        {turmas.map((t) => (
                          <tr
                            key={t.id}
                            className="hover:bg-violet-50/30 dark:hover:bg-white/5 transition"
                          >
                            <td className="py-2.5 px-3">
                              <strong className="block text-foreground">{t.name}</strong>
                              <span className="text-[10px] text-muted-foreground capitalize">
                                Status: {t.status}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold">{t.studentsCount}</td>
                            <td className="py-2.5 px-3 text-center font-bold">
                              <Badge
                                variant="outline"
                                className={
                                  t.avgAttendance >= 75
                                    ? 'border-emerald-300 text-emerald-700 bg-emerald-50/50 dark:border-emerald-800 dark:text-emerald-300'
                                    : 'border-rose-300 text-rose-700 bg-rose-50/50 dark:border-rose-800 dark:text-rose-300'
                                }
                              >
                                {t.avgAttendance}%
                              </Badge>
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold text-violet-700 dark:text-violet-300">
                              {t.avgProgress}%
                            </td>
                            <td className="py-2.5 px-3 text-right font-black text-foreground">
                              {t.totalXp.toLocaleString('pt-BR')} XP
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {onOpenClassReport && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    onOpenClassReport(t.id)
                                  }}
                                  className="h-7 px-2 rounded-lg text-[11px] font-bold text-violet-600 hover:text-violet-700 hover:bg-violet-100/60 dark:hover:bg-violet-900/40 gap-1"
                                  title="Ver relatório detalhado da turma"
                                >
                                  Ver Turma ↗
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* SEÇÃO 5: Lista de Alunos em Risco */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-sm flex items-center gap-2 text-rose-700 dark:text-rose-400">
                    <AlertTriangle className="h-4 w-4" />
                    Alunos em Risco Pedagógico ({alunosRisco.length})
                  </h3>
                  <span className="text-[11px] text-muted-foreground font-semibold">
                    Frequência &lt; 75% ou atraso acentuado de progresso
                  </span>
                </div>

                {alunosRisco.length === 0 ? (
                  <div className="p-6 text-center text-xs text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40 rounded-2xl bg-emerald-50/40 dark:bg-emerald-950/20 font-bold flex items-center justify-center gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    Excelente! Nenhum aluno do curso está com frequência crítica ou atraso no
                    momento.
                  </div>
                ) : (
                  <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 overflow-hidden">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-rose-50/70 dark:bg-rose-950/40 text-[10px] font-black uppercase text-muted-foreground border-b">
                        <tr>
                          <th className="py-2.5 px-3">Aluno</th>
                          <th className="py-2.5 px-3">Turma</th>
                          <th className="py-2.5 px-3 text-center">Frequência</th>
                          <th className="py-2.5 px-3 text-center">Progresso</th>
                          <th className="py-2.5 px-3">Motivo do Alerta</th>
                          <th className="py-2.5 px-3 text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-rose-100/60 dark:divide-rose-900/30">
                        {alunosRisco.map((a) => (
                          <tr
                            key={a.userId}
                            className="hover:bg-rose-50/30 dark:hover:bg-white/5 transition"
                          >
                            <td className="py-2.5 px-3">
                              <strong className="block text-foreground">{a.name}</strong>
                              {a.email && (
                                <span className="text-[10px] text-muted-foreground">{a.email}</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-muted-foreground font-medium">
                              {a.className}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <Badge
                                variant="outline"
                                className="border-rose-300 text-rose-700 bg-rose-50/50 dark:border-rose-800 dark:text-rose-300 font-bold"
                              >
                                {a.attendanceRate}%
                              </Badge>
                            </td>
                            <td className="py-2.5 px-3 text-center font-bold">{a.progressPct}%</td>
                            <td className="py-2.5 px-3 text-rose-700 dark:text-rose-300 font-semibold text-[11px]">
                              {a.reason}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  setSelectedStudent({
                                    id: a.userId,
                                    name: a.name,
                                    email: a.email,
                                  })
                                }
                                className="h-7 px-2 rounded-lg text-[11px] font-bold text-violet-600 hover:text-violet-700 hover:bg-violet-100/60 dark:hover:bg-violet-900/40"
                              >
                                Ver Ficha
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>

      {/* Modal da Ficha Individual do Aluno */}
      {selectedStudent && (
        <StudentIndividualReportModal
          open={!!selectedStudent}
          onClose={() => setSelectedStudent(null)}
          studentId={selectedStudent.id}
          studentName={selectedStudent.name}
          studentEmail={selectedStudent.email}
        />
      )}
    </Dialog>
  )
}
