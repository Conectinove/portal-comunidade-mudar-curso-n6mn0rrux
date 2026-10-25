import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  TrendingUp,
  Award,
  Sparkles,
  Trophy,
  Flame,
  Clock,
  GraduationCap,
  Keyboard,
  Target,
  ArrowRight,
  ExternalLink,
  FileText,
  Calendar,
  Layers,
  CheckCircle2,
  Zap,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Surface } from '@/components/community/CommunityUI'
import { useAuth } from '@/contexts/AuthContext'
import pb from '@/lib/pocketbase/client'
import {
  getStudentPerformance,
  type StudentPerformanceData,
} from '@/services/studentPerformanceService'
import { listActiveChallenges } from '@/services/challengesService'
import {
  getStudentCourseProgress,
  type StudentCourseProgressReport,
} from '@/services/courseProgressService'
import { CourseProgressReportModal } from '@/components/student/CourseProgressReportModal'
import { StudentIndividualReportModal } from '@/components/student/StudentIndividualReportModal'

export interface StudentGeneralProgressSectionProps {
  studentId?: string
  studentName?: string
  studentEmail?: string
}

export function StudentGeneralProgressSection({
  studentId,
  studentName,
  studentEmail,
}: StudentGeneralProgressSectionProps) {
  const { user } = useAuth()
  const targetId = studentId || user?.id

  const [loading, setLoading] = useState(true)
  const [perfData, setPerfData] = useState<StudentPerformanceData | null>(null)
  const [coursesProgressAvg, setCoursesProgressAvg] = useState<number>(0)
  const [totalCoursesCount, setTotalCoursesCount] = useState<number>(0)
  const [certificationsCount, setCertificationsCount] = useState<number>(0)
  const [certificationsHoursTotal, setCertificationsHoursTotal] = useState<number>(0)
  const [challengesCompletedCount, setChallengesCompletedCount] = useState<number>(0)
  const [goalsMetCount, setGoalsMetCount] = useState<number>(0)
  const [xpTimeline, setXpTimeline] = useState<Array<{ date: string; label: string; xp: number }>>(
    [],
  )

  // Modais de atalho para os relatórios existentes
  const [courseReportOpen, setCourseReportOpen] = useState(false)
  const [courseProgressReport, setCourseProgressReport] =
    useState<StudentCourseProgressReport | null>(null)
  const [courseProgressLoading, setCourseProgressLoading] = useState(false)
  const [individualReportOpen, setIndividualReportOpen] = useState(false)

  // Abrir o relatório de progresso de cursos (busca o relatório real antes de abrir)
  const handleOpenCourseReport = async () => {
    if (!targetId) return
    setCourseReportOpen(true)
    setCourseProgressLoading(true)
    try {
      const report = await getStudentCourseProgress(targetId)
      setCourseProgressReport(report)
    } catch (err) {
      console.warn('Erro ao gerar relatório de progresso de cursos:', err)
    } finally {
      setCourseProgressLoading(false)
    }
  }

  useEffect(() => {
    if (!targetId) {
      setLoading(false)
      return
    }

    let isMounted = true

    async function loadConsolidatedProgress() {
      try {
        setLoading(true)

        // 1. Desempenho geral base (frequência, aulas, digitação, XP, ranking)
        const perf = await getStudentPerformance(targetId)
        if (isMounted) setPerfData(perf)

        // 2. Cursos matriculados e % médio de conclusão real
        try {
          const enrollments = await pb.collection('student_course_enrollments').getFullList({
            filter: `student = "${targetId}"`,
            requestKey: null,
          })
          if (isMounted && enrollments.length > 0) {
            setTotalCoursesCount(enrollments.length)
            const sumProgress = enrollments.reduce(
              (acc, curr) => acc + (Number(curr.progress) || 0),
              0,
            )
            const avg = Math.round(sumProgress / enrollments.length)
            setCoursesProgressAvg(avg)
          } else {
            // Se não houver matrículas explícitas, tenta calcular pelas aulas concluídas vs total da grade
            if (perf && perf.totalLessonsCount > 0) {
              const lessonPercent = Math.min(
                100,
                Math.round((perf.completedLessonsCount / perf.totalLessonsCount) * 100),
              )
              setCoursesProgressAvg(lessonPercent)
              setTotalCoursesCount(1)
            }
          }
        } catch (err) {
          console.warn('Erro ao carregar matrículas do aluno:', err)
        }

        // 3. Certificações acumuladas (horas e quantidade)
        try {
          const certs = await pb.collection('external_certifications').getFullList({
            filter: `user = "${targetId}"`,
            requestKey: null,
          })
          if (isMounted) {
            setCertificationsCount(certs.length)
            const totalHours = certs.reduce((acc, c) => acc + (Number(c.workload_hours) || 0), 0)
            setCertificationsHoursTotal(totalHours)
          }
        } catch {
          // fallback silencioso
        }

        // 4. Desafios concluídos e resgatados
        try {
          const challenges = await listActiveChallenges(targetId)
          if (isMounted) {
            const completed = challenges.filter(
              (c) => c.isCompleted || c.userParticipation?.reward_claimed,
            )
            setChallengesCompletedCount(completed.length)
          }
        } catch {
          // fallback silencioso
        }

        // 5. Metas atingidas (monthly_goals com status 'completed' ou 'reviewed')
        try {
          const goals = await pb.collection('monthly_goals').getFullList({
            filter: `user = "${targetId}" && (status = "completed" || status = "reviewed" || progress >= 100)`,
            requestKey: null,
          })
          if (isMounted) {
            setGoalsMetCount(goals.length)
          }
        } catch {
          // fallback silencioso
        }

        // 6. Timeline de XP dos últimos 30 dias (via xp_history)
        try {
          const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split('T')[0]
          const xpRecords = await pb.collection('xp_history').getFullList({
            filter: `user = "${targetId}" && created >= "${thirtyDaysAgo}"`,
            sort: 'created',
            requestKey: null,
          })

          // Agrupar por data (dia)
          const xpByDay: Record<string, number> = {}
          for (let i = 29; i >= 0; i--) {
            const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
            const key = d.toISOString().split('T')[0]
            xpByDay[key] = 0
          }

          xpRecords.forEach((rec) => {
            const day = (rec.created || '').split('T')[0]
            if (day && xpByDay[day] !== undefined) {
              xpByDay[day] += Number(rec.amount || 0)
            }
          })

          // Gerar timeline acumulada ou diária em Recharts
          let runningTotal = 0
          const chartItems = Object.keys(xpByDay).map((date) => {
            const daily = xpByDay[date]
            runningTotal += daily
            const parts = date.split('-')
            return {
              date,
              label: `${parts[2]}/${parts[1]}`,
              xp: runningTotal > 0 ? runningTotal : daily,
            }
          })

          if (isMounted) setXpTimeline(chartItems)
        } catch (err) {
          console.warn('Erro ao carregar histórico de XP dos últimos 30 dias:', err)
        }
      } catch (err) {
        console.error('Erro ao consolidar Progresso Geral:', err)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void loadConsolidatedProgress()
    return () => {
      isMounted = false
    }
  }, [targetId])

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-32 rounded-3xl bg-violet-100/50 dark:bg-violet-950/20" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-muted/40" />
          ))}
        </div>
      </div>
    )
  }

  // Fallbacks gentis ("—" quando não há registro)
  const attendanceDisplay =
    perfData?.attendanceRate !== null && perfData?.attendanceRate !== undefined
      ? `${perfData.attendanceRate}%`
      : '—'
  const xpTotalDisplay =
    perfData?.xpTotal !== null && perfData?.xpTotal !== undefined
      ? `${perfData.xpTotal.toLocaleString('pt-BR')} XP`
      : '—'
  const rankDisplay =
    perfData?.rankingPosition !== null && perfData?.rankingPosition !== undefined
      ? `#${perfData.rankingPosition}`
      : '—'
  const lessonsCompletedDisplay =
    perfData?.completedLessonsCount !== undefined && perfData.completedLessonsCount > 0
      ? `${perfData.completedLessonsCount}`
      : '—'
  const lessonsPlannedDisplay =
    perfData?.totalLessonsCount !== undefined && perfData.totalLessonsCount > 0
      ? `${perfData.totalLessonsCount}`
      : '—'
  const typingMinutesDisplay =
    perfData?.typingMinutesPracticed !== undefined && perfData.typingMinutesPracticed > 0
      ? `${perfData.typingMinutesPracticed} min`
      : '—'
  const certsDisplay =
    certificationsCount > 0 ? `${certificationsCount} (${certificationsHoursTotal}h)` : '—'
  const challengesDisplay = challengesCompletedCount > 0 ? `${challengesCompletedCount}` : '—'
  const goalsDisplay = goalsMetCount > 0 ? `${goalsMetCount}` : '—'

  return (
    <div className="space-y-6">
      {/* Modais de atalho para os relatórios existentes */}
      <CourseProgressReportModal
        open={courseReportOpen}
        onOpenChange={setCourseReportOpen}
        report={courseProgressReport}
        loading={courseProgressLoading}
      />
      {targetId && (
        <StudentIndividualReportModal
          open={individualReportOpen}
          onClose={() => setIndividualReportOpen(false)}
          studentId={targetId}
          studentName={studentName || user?.name}
          studentEmail={studentEmail || user?.email}
        />
      )}

      {/* ============================================================== */}
      {/* 1. BARRA GRANDE EM GRADIENTE VIOLETA — % MÉDIO DE CONCLUSÃO GERAL */}
      {/* ============================================================== */}
      <Surface className="p-6 sm:p-8 rounded-[28px] border-violet-200/80 dark:border-violet-900/40 bg-gradient-to-br from-violet-600 via-purple-600 to-pink-600 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-xs text-xs font-black uppercase tracking-wider text-violet-100">
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Painel Consolidado do Aluno
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                Progresso Geral dos Cursos
              </h2>
              <p className="text-xs sm:text-sm text-violet-100 max-w-xl leading-relaxed">
                Média ponderada do andamento de todos os seus cursos matriculados no Portal
                MudarCurso.
              </p>
            </div>

            <div className="text-left sm:text-right">
              <div className="text-4xl sm:text-5xl font-black tracking-tight drop-shadow-xs">
                {coursesProgressAvg}%
              </div>
              <span className="text-xs font-bold text-violet-200">
                {totalCoursesCount > 0
                  ? `${totalCoursesCount} curso(s) em andamento`
                  : 'Nenhum curso em andamento'}
              </span>
            </div>
          </div>

          {/* Barra de Progresso Grande com Gradiente */}
          <div className="space-y-1.5 pt-2">
            <div className="h-4 w-full rounded-full bg-black/25 p-0.5 overflow-hidden backdrop-blur-xs">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-300 via-pink-300 to-white transition-all duration-700 shadow-sm"
                style={{ width: `${Math.min(100, Math.max(coursesProgressAvg, 2))}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold text-violet-200">
              <span>0% início</span>
              <span>50% metade</span>
              <span>100% conclusão</span>
            </div>
          </div>
        </div>

        {/* Efeito sutil de troféu de fundo */}
        <div className="absolute -right-8 -bottom-10 opacity-10 pointer-events-none hidden md:block">
          <Trophy className="w-64 h-64 text-white" />
        </div>
      </Surface>

      {/* ============================================================== */}
      {/* 2. GRID DE KPIS REAIS COM "—" GENTIL */}
      {/* ============================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* KPI 1: XP Total */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card hover:border-violet-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">XP Total</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">{xpTotalDisplay}</span>
            <p className="text-[10px] text-muted-foreground mt-0.5">Saldo acumulado</p>
          </div>
        </Surface>

        {/* KPI 2: Posição no Ranking */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card hover:border-violet-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">Ranking</span>
            <Trophy className="h-4 w-4 text-violet-600" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">{rankDisplay}</span>
            <p className="text-[10px] text-muted-foreground mt-0.5">Posição geral</p>
          </div>
        </Surface>

        {/* KPI 3: Frequência Média */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card hover:border-violet-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">Frequência</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">{attendanceDisplay}</span>
            <p className="text-[10px] text-muted-foreground mt-0.5">Taxa de presença</p>
          </div>
        </Surface>

        {/* KPI 4: Aulas Concluídas vs Planejadas */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card hover:border-violet-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">Aulas</span>
            <GraduationCap className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">
              {lessonsCompletedDisplay}
              {lessonsPlannedDisplay !== '—' && (
                <span className="text-xs text-muted-foreground font-semibold">
                  /{lessonsPlannedDisplay}
                </span>
              )}
            </span>
            <p className="text-[10px] text-muted-foreground mt-0.5">Concluídas / Grade</p>
          </div>
        </Surface>

        {/* KPI 5: Minutos de Digitação */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card hover:border-violet-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">Digitação</span>
            <Keyboard className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">{typingMinutesDisplay}</span>
            <p className="text-[10px] text-muted-foreground mt-0.5">Tempo praticado</p>
          </div>
        </Surface>

        {/* KPI 6: Certificações */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card hover:border-violet-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">Certificações</span>
            <Award className="h-4 w-4 text-purple-600" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">{certsDisplay}</span>
            <p className="text-[10px] text-muted-foreground mt-0.5">Carga horária total</p>
          </div>
        </Surface>

        {/* KPI 7: Desafios & Metas */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card hover:border-violet-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-black uppercase tracking-wider">
              Desafios & Metas
            </span>
            <Target className="h-4 w-4 text-pink-500" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">
              {challengesDisplay !== '—'
                ? challengesDisplay
                : goalsDisplay !== '—'
                  ? goalsDisplay
                  : '—'}
            </span>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {challengesCompletedCount > 0
                ? `${challengesCompletedCount} desafios concluídos`
                : goalsMetCount > 0
                  ? `${goalsMetCount} metas atingidas`
                  : 'Nenhum registro'}
            </p>
          </div>
        </Surface>
      </div>

      {/* ============================================================== */}
      {/* 3. TIMELINE / GRÁFICO DE XP DOS ÚLTIMOS 30 DIAS (RECHARTS) */}
      {/* ============================================================== */}
      <Surface className="p-5 sm:p-6 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-card shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div>
            <h3 className="text-sm font-black text-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-violet-600" />
              Evolução de XP nos Últimos 30 Dias
            </h3>
            <p className="text-xs text-muted-foreground">
              Pontuação conquistada em atividades práticas, aulas e desafios da comunidade.
            </p>
          </div>
          <Badge
            variant="outline"
            className="text-[11px] font-bold text-violet-700 border-violet-200 dark:text-violet-300 dark:border-violet-800 self-start sm:self-auto"
          >
            Últimos 30 dias
          </Badge>
        </div>

        <div className="h-56 w-full pt-2">
          {xpTimeline.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-muted-foreground font-semibold">
              Sem dados de XP nos últimos 30 dias.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={xpTimeline} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="xpAreaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#ec4899" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0', strokeWidth: 1 }}
                  tick={{ fontSize: 10, fill: '#64748b' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0', strokeWidth: 1 }}
                  tick={{ fontSize: 10, fill: '#64748b' }}
                />
                <RechartsTooltip
                  formatter={(val: any) => [
                    `${Number(val).toLocaleString('pt-BR')} XP`,
                    'XP Acumulado',
                  ]}
                  labelFormatter={(lbl: string) => `Data: ${lbl}`}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderRadius: '12px',
                    border: '1px solid #7c3aed',
                    color: '#fff',
                    fontSize: '12px',
                    fontWeight: 'bold',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="xp"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#xpAreaGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Surface>

      {/* ============================================================== */}
      {/* 4. CARDS DE ATALHO PARA OS RELATÓRIOS EXISTENTES */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card Atalho 1: Relatório de Progresso de Cursos */}
        <Surface className="p-5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-violet-50/50 to-white dark:from-violet-950/20 dark:to-card flex items-center justify-between gap-4 group hover:border-violet-300 transition">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
                <Layers className="h-4 w-4" />
              </span>
              <h4 className="text-sm font-black text-foreground">Progresso de Cursos</h4>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Consolide módulos, aulas assistidas, notas de simulados e carga horária por curso.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => void handleOpenCourseReport()}
            className="rounded-xl text-xs font-black bg-violet-600 hover:bg-violet-700 text-white gap-1.5 shrink-0 shadow-xs"
          >
            <span>Ver Relatório</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Surface>

        {/* Card Atalho 2: Ficha Individual 360 */}
        <Surface className="p-5 rounded-2xl border border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-pink-50/50 to-white dark:from-pink-950/20 dark:to-card flex items-center justify-between gap-4 group hover:border-pink-300 transition">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 text-white shadow-xs">
                <FileText className="h-4 w-4" />
              </span>
              <h4 className="text-sm font-black text-foreground">Ficha Individual 360</h4>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Dossiê completo com frequência, histórico de digitação, certificações externas e
              exportação PDF.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() => setIndividualReportOpen(true)}
            className="rounded-xl text-xs font-black bg-gradient-to-r from-violet-600 to-pink-600 text-white hover:opacity-90 gap-1.5 shrink-0 shadow-xs"
          >
            <span>Abrir Ficha 360</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Surface>
      </div>
    </div>
  )
}
