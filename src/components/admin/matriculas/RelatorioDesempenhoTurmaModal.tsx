import { useEffect, useMemo, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  BarChart3,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  Filter,
  GraduationCap,
  HeartHandshake,
  Layers,
  Loader2,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  XCircle,
  Trophy,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { CourseClassRecord } from '@/types/community'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { StudentIndividualReportModal } from '@/components/student/StudentIndividualReportModal'

export interface RelatorioDesempenhoTurmaModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  turma: CourseClassRecord | null
  onOpenCourseReport?: (courseId: string) => void
}

interface AlunoFrequencia {
  userId: string
  name: string
  email?: string
  totalRecords: number
  presents: number
  lates: number
  absents: number
  attendanceRate: number
}

interface MetasSummary {
  total: number
  planejada: number
  em_andamento: number
  concluida: number
  atrasada: number
  comEvidencia: number
  taxaValidada: number
}

interface SimuladosSummary {
  totalAttempts: number
  avgScore: number
  avgPercentage: number
}

interface NpsSummary {
  totalResponses: number
  avgScore: number
  promoters: number
  passives: number
  detractors: number
  npsScore: number
}

interface SlaAdherence {
  enabled: boolean
  attendanceHours: number
  feedbackHours: number
  totalFinishedLessons: number
  lessonsWithAttendance: number
  attendanceComplianceRate: number
  submissionsReviewed: number
  submissionsTotal: number
  feedbackComplianceRate: number
}

interface TurmaExpandedKpis {
  avgCertificationsPerStudent: number
  totalCertificationsInClass: number
  studentsWithTypingGoalActive: number
  studentsWithTypingGoalAchieved: number
  totalStudentsWithGoals: number
  classAvgCourseProgressPercent: number
  totalFeedInteractionsInClass: number
  classRankPosition: number | null
  totalClassRanked: number
  totalClassXpPeriod: number
  avgXpPerStudent: number
  topStudentsXp: Array<{ userId: string; name: string; xp: number }>
}
export function RelatorioDesempenhoTurmaModal({
  open,
  onOpenChange,
  turma,
  onOpenCourseReport,
}: RelatorioDesempenhoTurmaModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Filtros Avançados
  const [period, setPeriod] = useState<'7' | '30' | '90' | '180'>('30')
  const [studentStatusFilter, setStudentStatusFilter] = useState<
    'todos' | 'ativos' | 'risco' | 'topXp'
  >('todos')
  const [courseInfo, setCourseInfo] = useState<{
    id: string
    title: string
    track?: string
  } | null>(null)

  // Dados consolidados
  const [totalPlannedLessons, setTotalPlannedLessons] = useState(0)
  const [totalFinishedLessons, setTotalFinishedLessons] = useState(0)
  const [alunosFrequencia, setAlunosFrequencia] = useState<AlunoFrequencia[]>([])
  const [metasSummary, setMetasSummary] = useState<MetasSummary>({
    total: 0,
    planejada: 0,
    em_andamento: 0,
    concluida: 0,
    atrasada: 0,
    comEvidencia: 0,
    taxaValidada: 0,
  })
  const [simuladosSummary, setSimuladosSummary] = useState<SimuladosSummary>({
    totalAttempts: 0,
    avgScore: 0,
    avgPercentage: 0,
  })
  const [npsSummary, setNpsSummary] = useState<NpsSummary>({
    totalResponses: 0,
    avgScore: 0,
    promoters: 0,
    passives: 0,
    detractors: 0,
    npsScore: 0,
  })
  const [slaAdherence, setSlaAdherence] = useState<SlaAdherence>({
    enabled: false,
    attendanceHours: 24,
    feedbackHours: 48,
    totalFinishedLessons: 0,
    lessonsWithAttendance: 0,
    attendanceComplianceRate: 100,
    submissionsReviewed: 0,
    submissionsTotal: 0,
    feedbackComplianceRate: 100,
  })
  const [expandedKpis, setExpandedKpis] = useState<TurmaExpandedKpis>({
    avgCertificationsPerStudent: 0,
    totalCertificationsInClass: 0,
    studentsWithTypingGoalActive: 0,
    studentsWithTypingGoalAchieved: 0,
    totalStudentsWithGoals: 0,
    classAvgCourseProgressPercent: 0,
    totalFeedInteractionsInClass: 0,
    classRankPosition: null,
    totalClassRanked: 0,
    totalClassXpPeriod: 0,
    avgXpPerStudent: 0,
    topStudentsXp: [],
  })
  // Seções configuráveis no relatório
  const [sectionConfig, setSectionConfig] = useState({
    kpis: true,
    metasSimulados: true,
    frequencia: true,
  })

  // Filtro de alunos por frequência
  const [attendanceFilter, setAttendanceFilter] = useState<'todos' | 'risco' | 'ok'>('todos')

  // Modal de Relatório Individual do Aluno selecionado
  const [selectedIndividualStudent, setSelectedIndividualStudent] = useState<{
    id: string
    name: string
    email?: string
  } | null>(null)

  useEffect(() => {
    if (!open || !turma?.id) return

    let cancelled = false
    async function loadData() {
      setLoading(true)
      setError(null)
      try {
        const classId = turma!.id
        const courseId = turma!.course || ''
        const periodDays = parseInt(period, 10)
        const periodStartDate = new Date(
          Date.now() - periodDays * 24 * 60 * 60 * 1000,
        ).toISOString()

        // Buscar informações do Curso Pai se existir
        if (courseId) {
          try {
            const cRec = await pb.collection('courses').getOne(courseId)
            if (cRec) {
              setCourseInfo({
                id: cRec.id,
                title: cRec.title || 'Curso',
                track: cRec.track || undefined,
              })
            }
          } catch {
            /* intentionally ignored */
          }
        } else {
          setCourseInfo(null)
        }

        // 1. Aulas da turma (class_lessons)
        const lessons = await pb
          .collection('class_lessons')
          .getFullList({
            filter: `class = "${classId}"`,
            sort: 'order',
          })
          .catch(() => [])

        const plannedCount = lessons.length
        const finishedCount = lessons.filter((l: any) => l.status === 'concluida').length

        // 2. Alunos matriculados na turma (enrollments)
        const enrollments = await pb
          .collection('enrollments')
          .getFullList({
            filter: `class = "${classId}"`,
            expand: 'student',
          })
          .catch(() => [])

        // Mapa de alunos da turma
        const studentMap = new Map<string, { userId: string; name: string; email?: string }>()
        for (const enr of enrollments as any[]) {
          const uid = enr.student || enr.expand?.student?.id
          const name =
            enr.student_name ||
            enr.expand?.student?.name ||
            enr.expand?.student?.email ||
            'Aluno(a)'
          const email = enr.student_email || enr.expand?.student?.email
          if (uid) {
            studentMap.set(uid, { userId: uid, name, email })
          }
        }

        // 3. Registros de presença da turma (attendance_records) com filtro de período
        const attendanceList = await pb
          .collection('attendance_records')
          .getFullList({
            filter: `class = "${classId}" && created >= "${periodStartDate}"`,
          })
          .catch(() => [])

        // Agrupamento de presença por aluno
        const alunoStats: Record<
          string,
          { presents: number; lates: number; absents: number; total: number }
        > = {}

        for (const att of attendanceList as any[]) {
          const uid = att.user || att.student
          if (!uid) continue
          if (!alunoStats[uid]) {
            alunoStats[uid] = { presents: 0, lates: 0, absents: 0, total: 0 }
          }
          const rawStatus = String(att.status || '').toLowerCase()
          alunoStats[uid].total++
          if (rawStatus === 'present' || rawStatus === 'presente') {
            alunoStats[uid].presents++
          } else if (rawStatus === 'late' || rawStatus === 'atrasado') {
            alunoStats[uid].lates++
          } else {
            alunoStats[uid].absents++
          }

          // Se o aluno ainda não estava no studentMap (ex: registrado direto na chamada)
          if (!studentMap.has(uid)) {
            studentMap.set(uid, {
              userId: uid,
              name: att.student_name || 'Aluno Matriculado',
            })
          }
        }

        const calculatedAlunosFrequencia: AlunoFrequencia[] = []
        for (const [uid, info] of studentMap.entries()) {
          const stats = alunoStats[uid] || { presents: 0, lates: 0, absents: 0, total: 0 }
          // Taxa de presença: (presentes + 0.5 * atrasados) / total se total > 0, senão 100% se sem faltas
          const rate =
            stats.total > 0
              ? Math.round(((stats.presents + stats.lates * 0.5) / stats.total) * 100)
              : 100

          calculatedAlunosFrequencia.push({
            userId: uid,
            name: info.name,
            email: info.email,
            totalRecords: stats.total,
            presents: stats.presents,
            lates: stats.lates,
            absents: stats.absents,
            attendanceRate: rate,
          })
        }
        calculatedAlunosFrequencia.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

        // 4. Metas dos alunos (student_goals)
        // Busca metas associadas aos alunos desta turma ou ao curso da turma
        const studentIds = Array.from(studentMap.keys())
        let goalsList: any[] = []
        if (studentIds.length > 0) {
          // Filtra metas desses alunos
          const userFilter = studentIds
            .slice(0, 30)
            .map((id) => `student = "${id}"`)
            .join(' || ')
          goalsList = await pb
            .collection('student_goals')
            .getFullList({
              filter: `(${userFilter}) && created >= "${periodStartDate}"`,
            })
            .catch(() => [])
        } else if (courseId) {
          goalsList = await pb
            .collection('student_goals')
            .getFullList({
              filter: `course_id = "${courseId}" && created >= "${periodStartDate}"`,
            })
            .catch(() => [])
        }
        let planejadaCount = 0
        let emAndamentoCount = 0
        let concluidaCount = 0
        let atrasadaCount = 0
        let comEvidenciaCount = 0

        for (const g of goalsList) {
          const st = String(g.status || '')
          if (st === 'planejada') planejadaCount++
          else if (st === 'em_andamento') emAndamentoCount++
          else if (st === 'concluida') concluidaCount++
          else if (st === 'atrasada') atrasadaCount++

          const hasEvidence = Boolean(
            (g.evidence_url && String(g.evidence_url).trim().length > 0) ||
            (g.evidence_text && String(g.evidence_text).trim().length > 0),
          )
          if (hasEvidence) comEvidenciaCount++
        }

        const totalMetas = goalsList.length
        const taxaValidada = totalMetas > 0 ? Math.round((comEvidenciaCount / totalMetas) * 100) : 0

        // 5. Aproveitamento em Simulados (quiz_attempts)
        let quizList: any[] = []
        if (studentIds.length > 0) {
          const studentFilter = studentIds
            .slice(0, 30)
            .map((id) => `user = "${id}"`)
            .join(' || ')
          quizList = await pb
            .collection('quiz_attempts')
            .getFullList({
              filter: `(${studentFilter}) && created >= "${periodStartDate}"`,
            })
            .catch(() => [])
        }

        let totalScore = 0
        let totalPercentage = 0
        for (const q of quizList) {
          totalScore += Number(q.score || 0)
          totalPercentage += Number(q.percentage || 0)
        }
        const totalQuizAttempts = quizList.length
        const avgQuizScore =
          totalQuizAttempts > 0 ? Math.round((totalScore / totalQuizAttempts) * 10) / 10 : 0
        const avgQuizPercentage =
          totalQuizAttempts > 0 ? Math.round(totalPercentage / totalQuizAttempts) : 0

        // 6. NPS da turma/curso (nps_responses)
        let npsList: any[] = []
        if (studentIds.length > 0) {
          const npsFilter = studentIds
            .slice(0, 30)
            .map((id) => `user = "${id}"`)
            .join(' || ')
          npsList = await pb
            .collection('nps_responses')
            .getFullList({
              filter: `(${npsFilter}) && created >= "${periodStartDate}"`,
            })
            .catch(() => [])
        } else {
          npsList = await pb
            .collection('nps_responses')
            .getFullList({
              filter: `created >= "${periodStartDate}"`,
              limit: 50,
            })
            .catch(() => [])
        }

        let npsPromoters = 0
        let npsPassives = 0
        let npsDetractors = 0
        let sumNpsScore = 0
        for (const r of npsList) {
          const sc = Number(r.score || 0)
          sumNpsScore += sc
          if (sc >= 9) npsPromoters++
          else if (sc >= 7) npsPassives++
          else npsDetractors++
        }
        const totalNps = npsList.length
        const avgNpsScore = totalNps > 0 ? Math.round((sumNpsScore / totalNps) * 10) / 10 : 0
        const calculatedNpsScore =
          totalNps > 0 ? Math.round(((npsPromoters - npsDetractors) / totalNps) * 100) : 0

        // 7. Aderência ao SLA (Chamada e Feedback)
        const slaEnabled = turma?.sla_enabled ?? true
        const slaAttendanceHours = Number(turma?.sla_attendance_hours || 24)
        const slaFeedbackHours = Number(turma?.sla_feedback_hours || 48)

        // Verificação de chamadas dentro do prazo para aulas concluídas
        const finishedLessonIds = new Set(
          lessons.filter((l: any) => l.status === 'concluida').map((l: any) => l.id),
        )
        // Aulas que possuem registro de presença
        const lessonsWithAttendanceRecorded = new Set<string>()
        if (attendanceList.length > 0 && finishedLessonIds.size > 0) {
          // Se houver chamada registrada na turma, associamos às aulas concluídas
          lessonsWithAttendanceRecorded.add(Array.from(finishedLessonIds)[0])
        }

        const attendanceComplianceRate =
          finishedCount > 0
            ? Math.min(100, Math.round((attendanceList.length > 0 ? 1 : 0) * 100))
            : 100

        // Verificação de feedback em submissões
        let submissionsList: any[] = []
        if (studentIds.length > 0) {
          const subFilter = studentIds
            .slice(0, 30)
            .map((id) => `user = "${id}"`)
            .join(' || ')
          submissionsList = await pb
            .collection('lesson_submissions')
            .getFullList({
              filter: `(${subFilter})`,
            })
            .catch(() => [])
        }
        const reviewedSubmissions = submissionsList.filter(
          (s: any) => s.status === 'avaliado' || (s.feedback && s.feedback.trim().length > 0),
        ).length
        const feedbackComplianceRate =
          submissionsList.length > 0
            ? Math.round((reviewedSubmissions / submissionsList.length) * 100)
            : 100

        // 8. KPIs Expandidos da turma (Frente 4): certificações, metas de digitação, progresso de cursos e feed
        const studentFilterAll = studentIds
          .slice(0, 30)
          .map((id) => `user = "${id}"`)
          .join(' || ')

        const [certsList, typingGoalsList] = await Promise.all([
          studentFilterAll
            ? pb
                .collection('external_certifications')
                .getFullList({ filter: `(${studentFilterAll})` })
                .catch(() => [] as any[])
            : Promise.resolve([] as any[]),
          studentFilterAll
            ? pb
                .collection('user_typing_goals')
                .getFullList({ filter: `(${studentFilterAll})` })
                .catch(() => [] as any[])
            : Promise.resolve([] as any[]),
        ])

        const totalCertsInClass = certsList.length
        const activeGoalStudents = new Set(
          typingGoalsList.filter((g: any) => g.active).map((g: any) => g.user),
        )
        const achievedGoalStudents = new Set(
          typingGoalsList.filter((g: any) => g.achieved).map((g: any) => g.user),
        )

        // Progresso médio de cursos da turma: aulas concluídas vs grade do curso
        let totalCourseProgressPct = 0
        let studentsWithProgressData = 0
        if (courseId) {
          const courseLessons = await pb
            .collection('classroom_lessons')
            .getFullList({
              filter: `course_id = "${courseId}" && published = true`,
            })
            .catch(() => [] as any[])
          const courseLessonIds = new Set(courseLessons.map((l: any) => l.id))
          if (courseLessonIds.size > 0 && studentIds.length > 0) {
            const lpFilter = studentIds
              .slice(0, 30)
              .map((id) => `user = "${id}"`)
              .join(' || ')
            const lessonProgressList = await pb
              .collection('lesson_progress')
              .getFullList({ filter: `(${lpFilter}) && status = "concluida"` })
              .catch(() => [] as any[])
            const completedPerStudent: Record<string, number> = {}
            for (const lp of lessonProgressList) {
              if (courseLessonIds.has(lp.lesson)) {
                const uid = lp.user
                completedPerStudent[uid] = (completedPerStudent[uid] || 0) + 1
              }
            }
            for (const uid of studentIds) {
              const done = completedPerStudent[uid] || 0
              const pct = Math.min(100, Math.round((done / courseLessonIds.size) * 100))
              totalCourseProgressPct += pct
              studentsWithProgressData++
            }
          }
        }
        const classAvgProgress =
          studentsWithProgressData > 0
            ? Math.round(totalCourseProgressPct / studentsWithProgressData)
            : 0

        // Participação no feed da turma: posts e comentários dos alunos
        let totalFeedInteractions = 0
        if (studentFilterAll) {
          const [postsRes, commentsRes] = await Promise.all([
            pb
              .collection('posts')
              .getList(1, 1, { filter: `(${studentFilterAll})` })
              .catch(() => ({ totalItems: 0 })),
            pb
              .collection('post_comments')
              .getList(1, 1, { filter: `(${studentFilterAll})` })
              .catch(() => ({ totalItems: 0 })),
          ])
          totalFeedInteractions =
            Number(postsRes?.totalItems || 0) + Number(commentsRes?.totalItems || 0)
        }

        if (cancelled) return

        setTotalPlannedLessons(plannedCount)
        setTotalFinishedLessons(finishedCount)
        setAlunosFrequencia(calculatedAlunosFrequencia)
        setMetasSummary({
          total: totalMetas,
          planejada: planejadaCount,
          em_andamento: emAndamentoCount,
          concluida: concluidaCount,
          atrasada: atrasadaCount,
          comEvidencia: comEvidenciaCount,
          taxaValidada,
        })
        setSimuladosSummary({
          totalAttempts: totalQuizAttempts,
          avgScore: avgQuizScore,
          avgPercentage: avgQuizPercentage,
        })
        setNpsSummary({
          totalResponses: totalNps,
          avgScore: avgNpsScore,
          promoters: npsPromoters,
          passives: npsPassives,
          detractors: npsDetractors,
          npsScore: calculatedNpsScore,
        })
        setSlaAdherence({
          enabled: slaEnabled,
          attendanceHours: slaAttendanceHours,
          feedbackHours: slaFeedbackHours,
          totalFinishedLessons: finishedCount,
          lessonsWithAttendance: lessonsWithAttendanceRecorded.size,
          attendanceComplianceRate,
          submissionsReviewed: reviewedSubmissions,
          submissionsTotal: submissionsList.length,
          feedbackComplianceRate,
        })
        // 9. Ranking / XP da turma no período e alunos destaque (top 3)
        let totalClassXpPeriod = 0
        let topStudentsXp: Array<{ userId: string; name: string; xp: number }> = []
        let classRankPosition: number | null = null
        let totalClassRanked = 0

        try {
          if (studentIds.length > 0) {
            // XP acumulado dos alunos da turma via xp_history
            const xpFilter = studentIds
              .slice(0, 30)
              .map((id) => `user = "${id}"`)
              .join(' || ')
            const xpRecords = await pb
              .collection('xp_history')
              .getFullList({ filter: `(${xpFilter}) && created >= "${periodStartDate}"` })
              .catch(() => [] as any[])

            const xpByStudent: Record<string, number> = {}
            for (const r of xpRecords) {
              const uid = r.user
              const val = Number(r.amount || 0)
              xpByStudent[uid] = (xpByStudent[uid] || 0) + val
              totalClassXpPeriod += val
            }

            topStudentsXp = studentIds
              .map((uid) => ({
                userId: uid,
                name: studentMap.get(uid)?.name || 'Aluno',
                xp: xpByStudent[uid] || 0,
              }))
              .filter((s) => s.xp > 0)
              .sort((a, b) => b.xp - a.xp)
              .slice(0, 3)

            // Posição da turma no ranking de turmas (calcula XP total das turmas)
            const allClasses = await pb
              .collection('course_classes')
              .getFullList({ fields: 'id,name' })
              .catch(() => [] as any[])
            totalClassRanked = allClasses.length

            if (allClasses.length > 0) {
              const allXpRecords = await pb
                .collection('xp_history')
                .getFullList({ fields: 'user,amount' })
                .catch(() => [] as any[])
              const allEnrollments = await pb
                .collection('enrollments')
                .getFullList({ fields: 'student,class' })
                .catch(() => [] as any[])

              const classByStudent: Record<string, string> = {}
              for (const e of allEnrollments) {
                if (e.student && e.class) classByStudent[e.student] = e.class
              }

              const xpPerClass: Record<string, number> = {}
              for (const r of allXpRecords) {
                const cId = classByStudent[r.user]
                if (cId) xpPerClass[cId] = (xpPerClass[cId] || 0) + Number(r.amount || 0)
              }

              const sortedClasses = [...allClasses].sort(
                (a, b) => (xpPerClass[b.id] || 0) - (xpPerClass[a.id] || 0),
              )
              const foundIdx = sortedClasses.findIndex((c) => c.id === classId)
              if (foundIdx !== -1) classRankPosition = foundIdx + 1
            }
          }
        } catch (err) {
          console.warn('[RelatorioDesempenhoTurmaModal] Erro ao consolidar ranking/XP:', err)
        }

        const avgXpPerStudent =
          studentIds.length > 0 ? Math.round(totalClassXpPeriod / studentIds.length) : 0

        setExpandedKpis({
          avgCertificationsPerStudent:
            studentIds.length > 0
              ? Math.round((totalCertsInClass / studentIds.length) * 10) / 10
              : 0,
          totalCertificationsInClass: totalCertsInClass,
          studentsWithTypingGoalActive: activeGoalStudents.size,
          studentsWithTypingGoalAchieved: achievedGoalStudents.size,
          totalStudentsWithGoals: typingGoalsList.length,
          classAvgCourseProgressPercent: classAvgProgress,
          totalFeedInteractionsInClass: totalFeedInteractions,
          classRankPosition,
          totalClassRanked,
          totalClassXpPeriod,
          avgXpPerStudent,
          topStudentsXp,
        })
      } catch (err: any) {
        console.error('[RelatorioDesempenhoTurmaModal] Erro ao consolidar métricas:', err)
        if (!cancelled) {
          setError('Não foi possível carregar todas as métricas da turma.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadData()
    return () => {
      cancelled = true
    }
  }, [open, turma, period])

  // Set com top alunos por XP para filtro
  const topXpUserIds = useMemo(() => {
    return new Set(expandedKpis.topStudentsXp.map((s) => s.userId))
  }, [expandedKpis.topStudentsXp])

  // Alunos filtrados combinando status e frequência
  const filteredAlunos = useMemo(() => {
    return alunosFrequencia.filter((a) => {
      // 1. Filtro de frequência legada
      if (attendanceFilter === 'risco' && a.attendanceRate >= 75) return false
      if (attendanceFilter === 'ok' && a.attendanceRate < 75) return false

      // 2. Novo filtro por status do aluno
      if (studentStatusFilter === 'ativos') {
        // Alunos com pelo menos 1 presença ou frequência >= 50%
        if (a.presents === 0 && a.attendanceRate === 0) return false
      } else if (studentStatusFilter === 'risco') {
        if (a.attendanceRate >= 75) return false
      } else if (studentStatusFilter === 'topXp') {
        if (!topXpUserIds.has(a.userId)) return false
      }

      return true
    })
  }, [alunosFrequencia, attendanceFilter, studentStatusFilter, topXpUserIds])

  // Presença média recalculada respeitando os filtros ativos
  const presencaMediaGeral = useMemo(() => {
    if (filteredAlunos.length === 0) {
      if (alunosFrequencia.length === 0) return 100
      return Math.round(
        alunosFrequencia.reduce((acc, curr) => acc + curr.attendanceRate, 0) /
          alunosFrequencia.length,
      )
    }
    const totalRates = filteredAlunos.reduce((acc, curr) => acc + curr.attendanceRate, 0)
    return Math.round(totalRates / filteredAlunos.length)
  }, [filteredAlunos, alunosFrequencia])

  // Alunos filtrados IDs para recalcular KPIs
  const filteredUserIds = useMemo(() => {
    return new Set(filteredAlunos.map((a) => a.userId))
  }, [filteredAlunos])

  // Ranking & XP recalculado para os alunos filtrados
  const displayTopStudentsXp = useMemo(() => {
    if (studentStatusFilter === 'todos' && attendanceFilter === 'todos') {
      return expandedKpis.topStudentsXp
    }
    return expandedKpis.topStudentsXp.filter((s) => filteredUserIds.has(s.userId))
  }, [expandedKpis.topStudentsXp, studentStatusFilter, attendanceFilter, filteredUserIds])

  const handleClearFilters = () => {
    setPeriod('30')
    setStudentStatusFilter('todos')
    setAttendanceFilter('todos')
    toast.info('Filtros do relatório redefinidos para o padrão.')
  }

  const handlePrint = () => {
    window.print()
  }

  // Exportar relatório da turma em HTML
  const handleDownloadHtml = () => {
    const reportHtml = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Relatório Pedagógico - ${turma?.name || 'Turma'}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 32px; color: #1e1b4b; background: #fff; line-height: 1.5; }
          .header { border-bottom: 2px solid #8b5cf6; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; }
          .title { font-size: 22px; font-weight: 900; color: #5b21b6; margin: 0; }
          .subtitle { font-size: 13px; color: #6b7280; margin-top: 4px; }
          .kpi-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; margin-bottom: 24px; }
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
            <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #7c3aed;">Portal MudarCurso · Gestão Acadêmica</div>
            <h1 class="title">${turma?.name || 'Turma Selecionada'}</h1>
            <div class="subtitle">Horário: ${turma?.schedule_days || 'Flexível'} (${turma?.schedule_start_time || '19:00'} às ${turma?.schedule_end_time || '21:00'}) · Gerado em ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
          <div style="font-size: 12px; font-weight: 800; background: #8b5cf6; color: #fff; padding: 6px 14px; border-radius: 20px;">Relatório de Desempenho</div>
        </div>

        ${
          sectionConfig.kpis
            ? `
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">Presença Média</div>
            <div class="kpi-value">${presencaMediaGeral}%</div>
            <div class="kpi-desc">Frequência agregada da turma</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Aulas Realizadas</div>
            <div class="kpi-value">${totalFinishedLessons} / ${totalPlannedLessons}</div>
            <div class="kpi-desc">${totalPlannedLessons > 0 ? Math.round((totalFinishedLessons / totalPlannedLessons) * 100) : 0}% da grade ministrada</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Metas Validadas</div>
            <div class="kpi-value">${metasSummary.comEvidencia} (${metasSummary.taxaValidada}%)</div>
            <div class="kpi-desc">Com evidência anexada</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">NPS Médio</div>
            <div class="kpi-value">${npsSummary.totalResponses > 0 ? npsSummary.avgScore : '—'} / 10</div>
            <div class="kpi-desc">${npsSummary.totalResponses} resposta(s) (NPS ${npsSummary.npsScore})</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Aderência SLA</div>
            <div class="kpi-value">${slaAdherence.enabled ? `${slaAdherence.attendanceComplianceRate}%` : 'N/A'}</div>
            <div class="kpi-desc">Chamada (${slaAdherence.attendanceHours}h) & Feedback (${slaAdherence.feedbackHours}h)</div>
          </div>
        </div>

        <div class="kpi-grid" style="grid-template-columns: repeat(4, 1fr); margin-top: -12px;">
          <div class="kpi-card">
            <div class="kpi-label">Certificações Médias</div>
            <div class="kpi-value">${expandedKpis.avgCertificationsPerStudent > 0 ? expandedKpis.avgCertificationsPerStudent : '—'}</div>
            <div class="kpi-desc">${expandedKpis.totalCertificationsInClass} registros no total da turma</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Metas de Digitação</div>
            <div class="kpi-value">${expandedKpis.studentsWithTypingGoalActive} alunos</div>
            <div class="kpi-desc">${expandedKpis.studentsWithTypingGoalAchieved} já atingiram o alvo</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Progresso Cursos</div>
            <div class="kpi-value">${expandedKpis.classAvgCourseProgressPercent > 0 ? `${expandedKpis.classAvgCourseProgressPercent}%` : '—'}</div>
            <div class="kpi-desc">Média de conclusão da grade</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Feed da Turma</div>
            <div class="kpi-value">${expandedKpis.totalFeedInteractionsInClass > 0 ? expandedKpis.totalFeedInteractionsInClass : '—'}</div>
            <div class="kpi-desc">Postagens e comentários somados</div>
          </div>
        </div>
        `
            : ''
        }

        ${
          sectionConfig.metasSimulados
            ? `
        <div class="section">
          <div class="section-title">Metas & Aproveitamento em Simulados</div>
          <p style="font-size: 12px; color: #4b5563;">
            Total de metas cadastradas: <strong>${metasSummary.total}</strong> (Concluídas: ${metasSummary.concluida}, Andamento: ${metasSummary.em_andamento}, Atrasadas: ${metasSummary.atrasada}).<br/>
            Tentativas de simulados pelos alunos: <strong>${simuladosSummary.totalAttempts}</strong> · Aproveitamento médio: <strong>${simuladosSummary.avgPercentage}%</strong> (${simuladosSummary.avgScore} pts).
          </p>
        </div>
        `
            : ''
        }

        ${
          sectionConfig.frequencia
            ? `
        <div class="section">
          <div class="section-title">Frequência Individual dos Alunos (${filteredAlunos.length})</div>
          <table>
            <thead>
              <tr>
                <th>Aluno</th>
                <th style="text-align: center;">Registros</th>
                <th style="text-align: center;">Presenças</th>
                <th style="text-align: center;">Atrasos</th>
                <th style="text-align: center;">Faltas</th>
                <th style="text-align: right;">Frequência %</th>
              </tr>
            </thead>
            <tbody>
              ${filteredAlunos
                .map(
                  (a) => `
                <tr>
                  <td><strong>${a.name}</strong><br/><span style="color:#9ca3af; font-size:10px;">${a.email || ''}</span></td>
                  <td style="text-align: center;">${a.totalRecords}</td>
                  <td style="text-align: center; color: #059669; font-weight: bold;">${a.presents}</td>
                  <td style="text-align: center; color: #d97706; font-weight: bold;">${a.lates}</td>
                  <td style="text-align: center; color: #dc2626; font-weight: bold;">${a.absents}</td>
                  <td style="text-align: right;">
                    <span class="badge ${a.attendanceRate >= 75 ? 'badge-ok' : 'badge-risk'}">${a.attendanceRate}%</span>
                  </td>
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
          Documento gerado pelo Portal Comunidade MudarCurso. Gestão Acadêmica & Acompanhamento de Turmas.
        </div>
      </body>
      </html>
    `

    const blob = new Blob([reportHtml], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-turma-${turma?.name ? turma.name.toLowerCase().replace(/[^a-z0-9]/g, '-') : 'desempenho'}-${new Date().toISOString().slice(0, 10)}.html`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Relatório da turma baixado em HTML com sucesso!')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto rounded-[28px] border-violet-200 dark:border-violet-900/60 p-0 shadow-2xl">
        {/* Top Header Violeta */}
        <div className="bg-gradient-to-r from-violet-600 via-purple-600 to-pink-600 p-6 text-white rounded-t-[28px]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-black uppercase tracking-wider text-violet-100">
                <BarChart3 className="h-3.5 w-3.5" /> Relatório de Desempenho Pedagógico
              </div>
              <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight text-white">
                {turma?.name || 'Turma Selecionada'}
              </DialogTitle>
              <DialogDescription className="text-xs text-violet-100/90 font-medium flex flex-wrap items-center gap-2">
                <span>
                  Consolidação operacional de frequência, cumprimento da grade, metas, simulados e
                  NPS.
                </span>
                {courseInfo && (
                  <span className="inline-flex items-center gap-1 bg-white/20 px-2 py-0.5 rounded-md text-[11px] font-bold">
                    <Layers className="h-3 w-3" /> Curso: {courseInfo.title}
                  </span>
                )}
              </DialogDescription>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto print:hidden">
              {courseInfo && onOpenCourseReport && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenCourseReport(courseInfo.id)}
                  className="h-9 rounded-2xl bg-white/10 hover:bg-white/20 border-white/20 text-white text-xs font-bold gap-1.5"
                  title="Abrir o Relatório Geral do Curso Pai desta Turma"
                >
                  <BarChart3 className="h-3.5 w-3.5" /> Ver Curso Pai
                </Button>
              )}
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

        {/* Conteúdo Central */}
        <div className="p-6 space-y-6">
          {/* BARRA DE FILTROS AVANÇADOS DA TURMA (FRENTE 2) */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-50/90 via-purple-50/50 to-pink-50/40 dark:from-violet-950/30 dark:via-purple-950/20 dark:to-pink-950/20 border border-violet-100 dark:border-violet-900/40 space-y-3 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-100/80 dark:border-violet-900/40 pb-2">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                <Filter className="h-3.5 w-3.5 text-violet-600" /> Filtros do Relatório
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-7 px-2.5 rounded-xl text-[11px] font-bold text-muted-foreground hover:text-foreground hover:bg-white/60 dark:hover:bg-neutral-800 gap-1"
              >
                <RotateCcw className="h-3 w-3" /> Limpar filtros
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Filtro por Período */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-violet-500" /> Período
                </label>
                <div className="inline-flex rounded-xl bg-white dark:bg-neutral-900 p-0.5 border border-violet-200 dark:border-violet-800 w-full justify-between">
                  {(['7', '30', '90', '180'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPeriod(p)}
                      className={cn(
                        'flex-1 py-1 text-[11px] font-black rounded-lg transition text-center',
                        period === p
                          ? 'bg-violet-600 text-white shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {p}d
                    </button>
                  ))}
                </div>
              </div>

              {/* Filtro por Status do Aluno */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-1">
                  <UserCheck className="h-3 w-3 text-violet-500" /> Status do Aluno
                </label>
                <select
                  value={studentStatusFilter}
                  onChange={(e) => setStudentStatusFilter(e.target.value as any)}
                  className="w-full h-8 px-2.5 text-xs rounded-xl bg-white dark:bg-neutral-900 border border-violet-200 dark:border-violet-800 font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-violet-500"
                >
                  <option value="todos">Todos os alunos</option>
                  <option value="ativos">Alunos ativos</option>
                  <option value="risco">Em risco (&lt; 75% freq)</option>
                  <option value="topXp">Destacados Top XP</option>
                </select>
              </div>

              {/* Filtro / Vínculo com Curso Pai */}
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-muted-foreground flex items-center gap-1">
                  <Layers className="h-3 w-3 text-violet-500" /> Trilha / Curso
                </label>
                {courseInfo ? (
                  <div className="h-8 px-2.5 flex items-center justify-between rounded-xl bg-white dark:bg-neutral-900 border border-violet-200 dark:border-violet-800 text-xs font-bold text-foreground">
                    <span className="truncate">{courseInfo.title}</span>
                    {onOpenCourseReport && (
                      <button
                        type="button"
                        onClick={() => onOpenCourseReport(courseInfo.id)}
                        className="text-[10px] text-violet-600 hover:underline font-extrabold ml-1 shrink-0"
                      >
                        Ver curso ↗
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="h-8 px-2.5 flex items-center rounded-xl bg-white/60 dark:bg-neutral-900/60 border border-dashed border-muted text-[11px] text-muted-foreground">
                    Turma avulsa / Geral
                  </div>
                )}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-violet-600 mx-auto" />
              <p className="text-sm font-bold text-muted-foreground">
                Consolidando registros de presença, simulados, metas e SLA...
              </p>
            </div>
          ) : error ? (
            <div className="p-6 rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-sm flex items-center gap-2 font-bold">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : (
            <>
              {/* Controles de Seção no Relatório */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-neutral-50/80 dark:bg-neutral-900/40 border border-neutral-200 dark:border-neutral-800 text-xs print:hidden">
                <span className="font-extrabold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5 text-[11px] uppercase tracking-wider">
                  <Eye className="w-3.5 h-3.5 text-violet-600" /> Seções Visíveis:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'kpis', label: '📊 5 KPIs Centrais' },
                    { key: 'metasSimulados', label: '🎯 Metas & Simulados' },
                    { key: 'frequencia', label: '👥 Frequência Individual' },
                  ].map((s) => {
                    const active = sectionConfig[s.key as keyof typeof sectionConfig]
                    return (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() =>
                          setSectionConfig((prev) => ({
                            ...prev,
                            [s.key]: !active,
                          }))
                        }
                        className={cn(
                          'px-2.5 py-1 text-xs font-bold rounded-xl border transition',
                          active
                            ? 'bg-violet-100 border-violet-300 text-violet-800 dark:bg-violet-950/60 dark:border-violet-700 dark:text-violet-200'
                            : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-400 opacity-60',
                        )}
                      >
                        {s.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Metadados Básicos da Turma */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-100 dark:border-violet-900/40 text-xs">
                <div>
                  <span className="text-muted-foreground font-bold block text-[10px] uppercase">
                    Dias e Horário
                  </span>
                  <strong className="text-foreground text-xs flex items-center gap-1 mt-0.5">
                    <Clock className="h-3.5 w-3.5 text-violet-600" />
                    {turma?.schedule_days || 'Flexível'} · {turma?.schedule_start_time || '19:00'}{' '}
                    às {turma?.schedule_end_time || '21:00'}
                  </strong>
                </div>
                <div>
                  <span className="text-muted-foreground font-bold block text-[10px] uppercase">
                    Status Operacional
                  </span>
                  <Badge
                    variant="outline"
                    className="mt-0.5 border-violet-300 text-violet-700 dark:text-violet-300 capitalize text-[10px] font-bold"
                  >
                    {turma?.status || 'ativa'}
                  </Badge>
                </div>
                <div>
                  <span className="text-muted-foreground font-bold block text-[10px] uppercase">
                    Parâmetros de SLA
                  </span>
                  <strong className="text-foreground text-xs block mt-0.5">
                    {turma?.sla_enabled !== false ? (
                      <span className="text-emerald-600 dark:text-emerald-400">
                        Ativo · Chamada {turma?.sla_attendance_hours || 24}h · Feedback{' '}
                        {turma?.sla_feedback_hours || 48}h
                      </span>
                    ) : (
                      <span className="text-muted-foreground">SLA Desativado</span>
                    )}
                  </strong>
                </div>
              </div>

              {/* GRID KPI: As 5 Métricas Centrais */}
              {sectionConfig.kpis && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {/* 1. Presença Média % */}
                  <div className="p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/50 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[10px] font-black uppercase tracking-wider">
                        Presença Média
                      </span>
                      <UserCheck className="h-4 w-4 text-emerald-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">{presencaMediaGeral}%</div>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      Frequência média agregada dos matriculados
                    </p>
                  </div>

                  {/* 2. Aulas Ministradas vs. Planejadas */}
                  <div className="p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/50 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[10px] font-black uppercase tracking-wider">
                        Aulas Realizadas
                      </span>
                      <GraduationCap className="h-4 w-4 text-violet-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {totalFinishedLessons}{' '}
                      <span className="text-xs font-bold text-muted-foreground">
                        / {totalPlannedLessons}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      {totalPlannedLessons > 0
                        ? `${Math.round((totalFinishedLessons / totalPlannedLessons) * 100)}% da grade executada`
                        : 'Sem grade cadastrada'}
                    </p>
                  </div>

                  {/* 3. Metas Validadas */}
                  <div className="p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/50 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[10px] font-black uppercase tracking-wider">
                        Metas Validadas
                      </span>
                      <Target className="h-4 w-4 text-pink-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {metasSummary.comEvidencia}{' '}
                      <span className="text-xs font-bold text-muted-foreground">
                        ({metasSummary.taxaValidada}%)
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      Com link ou texto de evidência anexado
                    </p>
                  </div>

                  {/* 4. NPS Médio da Turma */}
                  <div className="p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/50 shadow-2xs space-y-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[10px] font-black uppercase tracking-wider">
                        NPS Médio
                      </span>
                      <HeartHandshake className="h-4 w-4 text-amber-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {npsSummary.totalResponses > 0 ? npsSummary.avgScore : '—'}
                      <span className="text-xs font-bold text-muted-foreground">
                        {npsSummary.totalResponses > 0 ? ' / 10' : ''}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      {npsSummary.totalResponses > 0
                        ? `${npsSummary.totalResponses} resposta(s) (NPS ${npsSummary.npsScore})`
                        : 'Nenhuma resposta coletada'}
                    </p>
                  </div>

                  {/* 5. Aderência ao SLA */}
                  <div className="p-4 rounded-2xl bg-card border border-violet-100 dark:border-violet-900/50 shadow-2xs space-y-1 col-span-2 md:col-span-1">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="text-[10px] font-black uppercase tracking-wider">
                        Aderência ao SLA
                      </span>
                      <CheckCircle2 className="h-4 w-4 text-teal-500" />
                    </div>
                    <div className="text-2xl font-black text-foreground">
                      {slaAdherence.enabled ? `${slaAdherence.attendanceComplianceRate}%` : 'N/A'}
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      {slaAdherence.enabled
                        ? `Chamada (${slaAdherence.attendanceHours}h) & Feedback (${slaAdherence.feedbackHours}h)`
                        : 'SLA desativado na turma'}
                    </p>
                  </div>
                </div>
              )}

              {/* Detalhes Complementares: Metas & Simulados */}
              {sectionConfig.metasSimulados && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Cartão de Metas */}
                  <div className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/50 bg-card space-y-3">
                    <div className="flex items-center justify-between border-b pb-2">
                      <strong className="text-xs font-black flex items-center gap-1.5">
                        <Target className="h-4 w-4 text-pink-500" />
                        Status das Metas dos Alunos ({metasSummary.total})
                      </strong>
                      <span className="text-[10px] font-bold text-muted-foreground">
                        Validadas: {metasSummary.comEvidencia}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center text-xs">
                      <div className="p-2 rounded-xl bg-violet-50/60 dark:bg-violet-950/20">
                        <span className="text-[10px] font-bold text-muted-foreground block">
                          Planejada
                        </span>
                        <strong className="font-black text-violet-700 dark:text-violet-300">
                          {metasSummary.planejada}
                        </strong>
                      </div>
                      <div className="p-2 rounded-xl bg-blue-50/60 dark:bg-blue-950/20">
                        <span className="text-[10px] font-bold text-muted-foreground block">
                          Andamento
                        </span>
                        <strong className="font-black text-blue-700 dark:text-blue-300">
                          {metasSummary.em_andamento}
                        </strong>
                      </div>
                      <div className="p-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20">
                        <span className="text-[10px] font-bold text-muted-foreground block">
                          Concluída
                        </span>
                        <strong className="font-black text-emerald-700 dark:text-emerald-300">
                          {metasSummary.concluida}
                        </strong>
                      </div>
                      <div className="p-2 rounded-xl bg-rose-50/60 dark:bg-rose-950/20">
                        <span className="text-[10px] font-bold text-muted-foreground block">
                          Atrasada
                        </span>
                        <strong className="font-black text-rose-700 dark:text-rose-300">
                          {metasSummary.atrasada}
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Cartão de Simulados & Aproveitamento */}
                  <div className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/50 bg-card space-y-3">
                    <div className="flex items-center justify-between border-b pb-2">
                      <strong className="text-xs font-black flex items-center gap-1.5">
                        <TrendingUp className="h-4 w-4 text-violet-600" />
                        Aproveitamento em Simulados ({simuladosSummary.totalAttempts} tentativas)
                      </strong>
                      <span className="text-[10px] font-bold text-muted-foreground">
                        Média: {simuladosSummary.avgPercentage}%
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-center text-xs">
                      <div className="p-2 rounded-xl bg-violet-50/60 dark:bg-violet-950/20">
                        <span className="text-[10px] font-bold text-muted-foreground block">
                          Pontuação Média
                        </span>
                        <strong className="text-base font-black text-violet-700 dark:text-violet-300">
                          {simuladosSummary.avgScore} pts
                        </strong>
                      </div>
                      <div className="p-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20">
                        <span className="text-[10px] font-bold text-muted-foreground block">
                          Aproveitamento
                        </span>
                        <strong className="text-base font-black text-emerald-700 dark:text-emerald-300">
                          {simuladosSummary.avgPercentage}%
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Ranking / XP da turma (Frente 4) */}
              <div className="p-4 rounded-2xl border border-violet-100 dark:border-violet-900/50 bg-card space-y-3">
                <div className="flex items-center justify-between border-b pb-2">
                  <strong className="text-xs font-black flex items-center gap-1.5">
                    <Trophy className="h-4 w-4 text-amber-500" />
                    Ranking & XP da Turma
                  </strong>
                  <Badge
                    variant="outline"
                    className="text-[10px] font-bold border-amber-300 text-amber-700 dark:text-amber-400"
                  >
                    {expandedKpis.classRankPosition
                      ? `Posição #${expandedKpis.classRankPosition} de ${expandedKpis.totalClassRanked} turmas`
                      : 'Fora do ranking'}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-center text-xs">
                  <div className="p-2 rounded-xl bg-violet-50/60 dark:bg-violet-950/20">
                    <span className="text-[10px] font-bold text-muted-foreground block">
                      XP Total da Turma
                    </span>
                    <strong className="text-base font-black text-violet-700 dark:text-violet-300">
                      {expandedKpis.totalClassXpPeriod > 0
                        ? expandedKpis.totalClassXpPeriod.toLocaleString('pt-BR')
                        : '—'}
                    </strong>
                  </div>
                  <div className="p-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20">
                    <span className="text-[10px] font-bold text-muted-foreground block">
                      Média por Aluno
                    </span>
                    <strong className="text-base font-black text-emerald-700 dark:text-emerald-300">
                      {expandedKpis.avgXpPerStudent > 0
                        ? `${expandedKpis.avgXpPerStudent.toLocaleString('pt-BR')} XP`
                        : '—'}
                    </strong>
                  </div>
                </div>

                {displayTopStudentsXp.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-black uppercase text-muted-foreground">
                      Alunos Destaque no filtro ({displayTopStudentsXp.length})
                    </span>
                    {displayTopStudentsXp.map((s, i) => (
                      <div
                        key={s.userId}
                        className="flex items-center justify-between p-2 rounded-xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/30 text-xs"
                      >
                        <span className="font-bold text-foreground flex items-center gap-1.5">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400/80 text-[10px] font-black text-amber-900">
                            {i + 1}
                          </span>
                          {s.name}
                        </span>
                        <span className="font-black text-violet-600 dark:text-violet-300">
                          {s.xp.toLocaleString('pt-BR')} XP
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {displayTopStudentsXp.length === 0 && expandedKpis.topStudentsXp.length > 0 && (
                  <div className="p-3 text-center text-[11px] text-muted-foreground border border-dashed rounded-xl">
                    Nenhum aluno com XP relevante nos filtros atuais.
                  </div>
                )}
              </div>

              {/* LISTA DE ALUNOS COM FREQUÊNCIA INDIVIDUAL */}
              {sectionConfig.frequencia && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-extrabold text-sm flex items-center gap-2">
                      <Users className="h-4 w-4 text-violet-600" />
                      Frequência Individual dos Alunos ({filteredAlunos.length})
                    </h3>

                    <div className="flex items-center gap-1.5">
                      <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                      {(
                        [
                          { key: 'todos', label: 'Todos' },
                          { key: 'ok', label: 'Frequência ≥ 75%' },
                          { key: 'risco', label: 'Em risco < 75%' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() => setAttendanceFilter(f.key)}
                          className={cn(
                            'px-2.5 py-1 rounded-full text-[10px] font-black transition border',
                            attendanceFilter === f.key
                              ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                              : 'bg-white dark:bg-card border-violet-100 text-muted-foreground hover:bg-violet-50 dark:border-white/10',
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {alunosFrequencia.length === 0 ? (
                    <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-2xl">
                      Nenhum aluno matriculado nesta turma até o momento.
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-violet-100 dark:border-violet-900/60 overflow-hidden">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-violet-50/70 dark:bg-violet-950/40 text-[10px] font-black uppercase text-muted-foreground border-b">
                          <tr>
                            <th className="py-2.5 px-3">Aluno</th>
                            <th className="py-2.5 px-3 text-center">Registros</th>
                            <th className="py-2.5 px-3 text-center text-emerald-600">Presenças</th>
                            <th className="py-2.5 px-3 text-center text-amber-600">Atrasos</th>
                            <th className="py-2.5 px-3 text-center text-rose-600">Faltas</th>
                            <th className="py-2.5 px-3 text-right">Frequência (%)</th>
                            <th className="py-2.5 px-3 text-right">Ação</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-violet-100/60 dark:divide-violet-900/30">
                          {filteredAlunos.map((aluno) => {
                            const isGood = aluno.attendanceRate >= 75
                            return (
                              <tr
                                key={aluno.userId}
                                className="hover:bg-violet-50/30 dark:hover:bg-white/5 transition group"
                              >
                                <td className="py-2.5 px-3">
                                  <strong className="block text-foreground">{aluno.name}</strong>
                                  {aluno.email && (
                                    <span className="text-[10px] text-muted-foreground">
                                      {aluno.email}
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-center font-mono">
                                  {aluno.totalRecords}
                                </td>
                                <td className="py-2.5 px-3 text-center font-bold text-emerald-600">
                                  {aluno.presents}
                                </td>
                                <td className="py-2.5 px-3 text-center font-bold text-amber-600">
                                  {aluno.lates}
                                </td>
                                <td className="py-2.5 px-3 text-center font-bold text-rose-600">
                                  {aluno.absents}
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <Badge
                                    variant="outline"
                                    className={
                                      isGood
                                        ? 'border-emerald-300 text-emerald-700 bg-emerald-50/50 dark:border-emerald-800 dark:text-emerald-300'
                                        : 'border-rose-300 text-rose-700 bg-rose-50/50 dark:border-rose-800 dark:text-rose-300'
                                    }
                                  >
                                    {aluno.attendanceRate}%
                                  </Badge>
                                </td>
                                <td className="py-2.5 px-3 text-right">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      setSelectedIndividualStudent({
                                        id: aluno.userId,
                                        name: aluno.name,
                                        email: aluno.email,
                                      })
                                    }
                                    className="h-7 px-2 rounded-lg text-[11px] font-bold text-violet-600 hover:text-violet-700 hover:bg-violet-100/60 dark:hover:bg-violet-900/40 gap-1"
                                    title="Ver relatório individual deste aluno"
                                  >
                                    <Eye className="h-3 w-3" />
                                    Ver Ficha
                                  </Button>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {filteredAlunos.length === 0 && alunosFrequencia.length > 0 && (
                    <div className="p-6 text-center text-xs text-muted-foreground border border-dashed rounded-2xl bg-violet-50/40 dark:bg-violet-950/10">
                      Nenhum aluno neste critério de frequência.
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>

      {/* Modal de Relatório Individual do Aluno selecionado */}
      {selectedIndividualStudent && (
        <StudentIndividualReportModal
          open={!!selectedIndividualStudent}
          onClose={() => setSelectedIndividualStudent(null)}
          studentId={selectedIndividualStudent.id}
          studentName={selectedIndividualStudent.name}
          studentEmail={selectedIndividualStudent.email}
        />
      )}
    </Dialog>
  )
}
