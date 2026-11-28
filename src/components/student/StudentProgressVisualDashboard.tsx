import { useState, useEffect, useCallback, useId } from 'react'
import {
  BarChart3,
  Sparkles,
  Flame,
  CheckCircle2,
  TrendingUp,
  TrendingDown,
  Calendar,
  Layers,
  Award,
  Zap,
  Printer,
  Compass,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import pb from '@/lib/pocketbase/client'
import {
  getStudentCompetencies,
  getWeeklyComparison,
  getThirtyDaysHeatmap,
  type CompetencyScore,
  type StudentWeeklyComparison,
  type HeatmapDay,
} from '@/services/studentCompetencyService'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Link } from 'react-router-dom'

interface TrackProgressItem {
  id: string
  title: string
  totalLessons: number
  completedLessons: number
  percent: number
  icon: string
}

interface WeeklyActivityDay {
  dayName: string
  dateStr: string
  lessonsCompleted: number
  xpEarned: number
}

export function StudentProgressVisualDashboard() {
  const gradientId = useId()
  const [loading, setLoading] = useState(true)
  const [totalXP, setTotalXP] = useState<number | null>(null)
  const [streak, setStreak] = useState(0)
  const [userProgressCount, setUserProgressCount] = useState(0)
  const [totalLessonsCatalog, setTotalLessonsCatalog] = useState(0)
  const [trackProgressList, setTrackProgressList] = useState<TrackProgressItem[]>([])
  const [weeklyData, setWeeklyData] = useState<WeeklyActivityDay[]>([])

  // FRENTE 2: Novos dados enriquecidos
  const [weeklyComparison, setWeeklyComparison] = useState<StudentWeeklyComparison | null>(null)
  const [competencies, setCompetencies] = useState<CompetencyScore[]>([])
  const [strongestCompetency, setStrongestCompetency] = useState<CompetencyScore | null>(null)
  const [weakestCompetency, setWeakestCompetency] = useState<CompetencyScore | null>(null)
  const [heatmapDays, setHeatmapDays] = useState<HeatmapDay[]>([])

  const loadDashboardData = useCallback(async () => {
    try {
      setLoading(true)
      const currentUser = pb.authStore.model
      if (!currentUser?.id) {
        setLoading(false)
        return
      }

      const userId = currentUser.id

      // 1. Total de aulas, progresso, XP e ofensiva — TUDO real, sem fallback inventado
      const [allLessons, userProgress, userProfile, studySessions, xpHistory] = await Promise.all([
        pb.collection('classroom_lessons').getFullList({
          fields: 'id,course_id,title',
        }),
        pb.collection('lesson_progress').getFullList({
          filter: `user = "${userId}" && status = "concluida"`,
          fields: 'id,lesson,created,updated,completed_at',
        }),
        pb
          .collection('users')
          .getOne(userId)
          .catch(() => null),
        // Ofensiva real: sessões confiáveis do Typing Lab — NUNCA o campo completed
        pb.collection('typing_sessions').getFullList({
          filter: `user = "${userId}" && duration_seconds >= 5 && correct_chars > 0`,
          fields: 'id,created',
        }),
        pb.collection('xp_history').getFullList({
          filter: `user = "${userId}"`,
          fields: 'id,amount,created',
        }),
      ])

      const completedCount = userProgress.length
      setUserProgressCount(completedCount)
      setTotalLessonsCatalog(allLessons.length)

      // XP real: perfil (xp_total) ou soma do histórico — se não houver, exibe "—"
      const profileXp = Number((userProfile as any)?.xp_total)
      const historyXpSum = xpHistory.reduce(
        (acc, h) => acc + (Number.isFinite(Number(h.amount)) ? Number(h.amount) : 0),
        0,
      )
      const realXp =
        Number.isFinite(profileXp) && profileXp > 0
          ? profileXp
          : xpHistory.length > 0
            ? historyXpSum
            : null
      setTotalXP(realXp)

      // Ofensiva real: sequência de dias com sessão válida de digitação
      const studyDays = Array.from(
        new Set(studySessions.map((s) => (s.created || '').slice(0, 10))),
      )
        .filter(Boolean)
        .sort()
        .reverse()
      let realStreak = 0
      if (studyDays.length > 0) {
        const mostRecent = new Date(`${studyDays[0]}T00:00:00`)
        const daysSince = Math.floor((Date.now() - mostRecent.getTime()) / 86400000)
        if (daysSince <= 1) {
          let cursor = mostRecent
          for (const dayStr of studyDays) {
            const d = new Date(`${dayStr}T00:00:00`)
            const diff = Math.round((cursor.getTime() - d.getTime()) / 86400000)
            if (diff <= 1) {
              realStreak++
              cursor = d
            } else {
              break
            }
          }
        }
      }
      setStreak(realStreak)

      // 2. Progresso por Curso/Trilha
      const courses = await pb.collection('courses').getFullList({
        fields: 'id,title,description',
      })

      const lessonsByCourse: Record<string, string[]> = {}
      for (const les of allLessons) {
        const courseId = les.course_id || ''
        if (!courseId) continue
        if (!lessonsByCourse[courseId]) {
          lessonsByCourse[courseId] = []
        }
        lessonsByCourse[courseId].push(les.id)
      }

      const completedLessonSet = new Set(userProgress.map((p) => p.lesson))

      const icons = ['💻', '📝', '⚡', '📊', '🎯', '🚀', '🧠', '🌟']
      const tracks: TrackProgressItem[] = courses.map((c, idx) => {
        const cLessons = lessonsByCourse[c.id] || []
        const cCompleted = cLessons.filter((lId) => completedLessonSet.has(lId)).length
        const percent = cLessons.length > 0 ? Math.round((cCompleted / cLessons.length) * 100) : 0

        return {
          id: c.id,
          title: c.title,
          totalLessons: cLessons.length,
          completedLessons: cCompleted,
          percent,
          icon: icons[idx % icons.length] || '📚',
        }
      })

      setTrackProgressList(tracks)

      // 3. Atividade Semanal (Últimos 7 dias) — XP real vem de xp_history, nunca estimado
      const daysOfWeek = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
      const last7Days: WeeklyActivityDay[] = []
      const now = new Date()

      const xpByDay = new Map<string, number>()
      for (const h of xpHistory) {
        const day = (h.created || '').slice(0, 10)
        if (!day) continue
        xpByDay.set(day, (xpByDay.get(day) || 0) + (Number(h.amount) || 0))
      }

      for (let i = 6; i >= 0; i--) {
        const d = new Date(now)
        d.setDate(now.getDate() - i)
        const dateStr = d.toISOString().slice(0, 10)
        const dayName = daysOfWeek[d.getDay()] || ''

        const lessonsOnDay = userProgress.filter((p) => {
          const pDate = (p.updated || p.created || '').slice(0, 10)
          return pDate === dateStr
        }).length

        last7Days.push({
          dayName,
          dateStr,
          lessonsCompleted: lessonsOnDay,
          xpEarned: xpByDay.get(dateStr) || 0,
        })
      }

      setWeeklyData(last7Days)

      // 4. FRENTE 2: Comparação semanal, competências e heatmap 30 dias
      const [compRes, weeklyCompRes, heatmapRes] = await Promise.all([
        getStudentCompetencies(userId),
        getWeeklyComparison(userId),
        getThirtyDaysHeatmap(userId),
      ])

      setCompetencies(compRes.competencies)
      setStrongestCompetency(compRes.strongest)
      setWeakestCompetency(compRes.weakest)
      setWeeklyComparison(weeklyCompRes)
      setHeatmapDays(heatmapRes)
    } catch (err) {
      console.warn('[StudentProgressVisualDashboard] Erro ao carregar dados:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadDashboardData()
  }, [loadDashboardData])

  // Ação de Impressão do Relatório
  const handlePrintReport = () => {
    window.print()
  }

  const completionRate =
    totalLessonsCatalog > 0 ? Math.round((userProgressCount / totalLessonsCatalog) * 100) : 0

  const maxWeeklyXP = Math.max(1, ...weeklyData.map((d) => d.xpEarned))

  if (loading) {
    return (
      <section className="rounded-3xl border border-violet-100 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-4">
        <div className="flex justify-between items-center">
          <Skeleton className="h-6 w-56 rounded-xl bg-violet-100" />
          <Skeleton className="h-6 w-24 rounded-xl bg-violet-100" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Skeleton className="h-20 w-full rounded-2xl bg-violet-50" />
          <Skeleton className="h-20 w-full rounded-2xl bg-violet-50" />
          <Skeleton className="h-20 w-full rounded-2xl bg-violet-50" />
          <Skeleton className="h-20 w-full rounded-2xl bg-violet-50" />
        </div>
        <Skeleton className="h-56 w-full rounded-2xl bg-violet-50" />
      </section>
    )
  }

  return (
    <section
      aria-label="Painel de Evolução e Progresso"
      className="print:p-0 print:border-none print:shadow-none rounded-3xl border border-violet-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-6"
    >
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-violet-100 dark:border-zinc-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 text-white shadow-xs">
              <BarChart3 className="h-5 w-5" />
            </span>
            <h3 className="font-display font-black text-xl text-zinc-900 dark:text-white">
              Painel de Evolução e Metas
            </h3>
            <Badge className="bg-emerald-600 text-white text-xs font-bold">Tempo Real</Badge>
          </div>
          <p className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Acompanhe seu avanço semanal, radar de competências e consistência dos últimos 30 dias.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto print:hidden">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePrintReport}
            className="rounded-xl border-violet-200 bg-violet-50/50 hover:bg-violet-100 text-violet-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-violet-300 font-bold text-xs"
          >
            <Printer className="mr-1.5 h-3.5 w-3.5" />
            Exportar / Imprimir Relatório
          </Button>

          <Badge
            variant="outline"
            className="border-violet-200 bg-violet-50 text-violet-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-violet-300 font-bold text-xs py-1 px-2.5"
          >
            <Calendar className="mr-1.5 h-3.5 w-3.5" />
            Últimos 7 Dias
          </Badge>
        </div>
      </div>

      {/* Cards de Métricas Principais */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-zinc-500">XP Acumulado</span>
            <Sparkles className="h-4 w-4 text-violet-600" />
          </div>
          <p className="text-xl font-black text-zinc-900 dark:text-white mt-1">
            {totalXP === null ? '—' : `${totalXP.toLocaleString('pt-BR')} XP`}
          </p>
          <span className="text-[10px] text-zinc-500 font-semibold block mt-0.5">
            {totalXP === null ? 'Sem XP registrado ainda' : 'Pontuação total de estudo'}
          </span>
        </div>

        <div className="rounded-2xl border border-amber-100 bg-amber-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400">
              Ofensiva
            </span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-xl font-black text-amber-900 dark:text-amber-300 mt-1">
            {streak} {streak === 1 ? 'dia' : 'dias'}
          </p>
          <span className="text-[10px] text-amber-600/90 font-semibold block mt-0.5">
            Frequência contínua
          </span>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
              Aulas Concluídas
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-xl font-black text-emerald-900 dark:text-emerald-300 mt-1">
            {userProgressCount}
          </p>
          <span className="text-[10px] text-emerald-600/90 font-semibold block mt-0.5">
            De {totalLessonsCatalog} disponíveis
          </span>
        </div>

        <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400">
              Taxa Geral
            </span>
            <TrendingUp className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-xl font-black text-indigo-900 dark:text-indigo-300 mt-1">
            {completionRate}%
          </p>
          <span className="text-[10px] text-indigo-600/90 font-semibold block mt-0.5">
            Progresso em catálogo
          </span>
        </div>
      </div>

      {/* FRENTE 2: Comparação "Esta Semana vs. Semana Anterior" */}
      {weeklyComparison && (
        <div className="rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/40 via-white to-indigo-50/30 p-5 dark:border-zinc-800 dark:bg-zinc-900/60 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-violet-600" />
              Comparativo: Esta Semana vs. Semana Anterior
            </h4>
            <Badge variant="outline" className="text-[10px] font-bold">
              Últimos 14 Dias
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Aulas Concluídas */}
            <div className="rounded-xl border border-white/80 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
              <span className="text-[11px] font-bold text-zinc-500">Aulas Concluídas</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-lg font-black text-zinc-900 dark:text-white">
                  {weeklyComparison.currentWeek.lessonsCompleted}
                </span>
                <span className="text-xs text-zinc-400 font-semibold">
                  (ant: {weeklyComparison.previousWeek.lessonsCompleted})
                </span>
              </div>
              <div className="flex items-center gap-1 mt-1 text-[11px] font-bold">
                {weeklyComparison.diff.lessons > 0 ? (
                  <span className="text-emerald-600 flex items-center">
                    <ArrowUpRight className="h-3 w-3 mr-0.5" />+{weeklyComparison.diff.lessons}{' '}
                    aulas vs semana passada
                  </span>
                ) : weeklyComparison.diff.lessons < 0 ? (
                  <span className="text-amber-600 flex items-center">
                    <ArrowDownRight className="h-3 w-3 mr-0.5" />
                    {weeklyComparison.diff.lessons} aulas vs semana passada
                  </span>
                ) : (
                  <span className="text-zinc-500 flex items-center">
                    <Minus className="h-3 w-3 mr-0.5" />
                    Mesmo ritmo da semana passada
                  </span>
                )}
              </div>
            </div>

            {/* Minutos Estudados */}
            <div className="rounded-xl border border-white/80 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
              <span className="text-[11px] font-bold text-zinc-500">Minutos de Estudo</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-lg font-black text-zinc-900 dark:text-white">
                  {weeklyComparison.currentWeek.minutesStudied} min
                </span>
                <span className="text-xs text-zinc-400 font-semibold">
                  (ant: {weeklyComparison.previousWeek.minutesStudied} min)
                </span>
              </div>
              <div className="flex items-center gap-1 mt-1 text-[11px] font-bold">
                {weeklyComparison.diff.minutes > 0 ? (
                  <span className="text-emerald-600 flex items-center">
                    <ArrowUpRight className="h-3 w-3 mr-0.5" />+{weeklyComparison.diff.minutes} min
                    dedicados
                  </span>
                ) : weeklyComparison.diff.minutes < 0 ? (
                  <span className="text-amber-600 flex items-center">
                    <ArrowDownRight className="h-3 w-3 mr-0.5" />
                    {weeklyComparison.diff.minutes} min dedicados
                  </span>
                ) : (
                  <span className="text-zinc-500 flex items-center">
                    <Minus className="h-3 w-3 mr-0.5" />
                    Ritmo mantido
                  </span>
                )}
              </div>
            </div>

            {/* XP Ganho */}
            <div className="rounded-xl border border-white/80 bg-white p-3.5 shadow-2xs dark:border-zinc-800 dark:bg-zinc-900">
              <span className="text-[11px] font-bold text-zinc-500">XP Conquistado</span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-lg font-black text-violet-700 dark:text-violet-300">
                  +{weeklyComparison.currentWeek.xpEarned} XP
                </span>
                <span className="text-xs text-zinc-400 font-semibold">
                  (ant: +{weeklyComparison.previousWeek.xpEarned} XP)
                </span>
              </div>
              <div className="flex items-center gap-1 mt-1 text-[11px] font-bold">
                {weeklyComparison.diff.xp > 0 ? (
                  <span className="text-emerald-600 flex items-center">
                    <ArrowUpRight className="h-3 w-3 mr-0.5" />+{weeklyComparison.diff.xp} XP de
                    aceleração
                  </span>
                ) : weeklyComparison.diff.xp < 0 ? (
                  <span className="text-amber-600 flex items-center">
                    <ArrowDownRight className="h-3 w-3 mr-0.5" />
                    {weeklyComparison.diff.xp} XP vs semana anterior
                  </span>
                ) : (
                  <span className="text-zinc-500 flex items-center">
                    <Minus className="h-3 w-3 mr-0.5" />
                    XP estável
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FRENTE 2: Heatmap Visual dos Últimos 30 Dias (Sequência de Estudos) */}
      <div className="rounded-2xl border border-violet-100 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 space-y-3">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
              <Flame className="h-4 w-4 text-amber-500" />
              Consistência de Estudo — Últimos 30 Dias
            </h4>
            <p className="text-xs text-zinc-500 font-semibold">
              Cada quadrado representa um dia. Dias verdes indicam aulas concluídas e evolução
              contínua.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-500">
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-zinc-200 dark:bg-zinc-800" />
              Sem atividade
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              Dia ativo
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pt-1 pb-2">
          <div className="grid grid-flow-col grid-rows-3 gap-1.5 min-w-[500px]">
            {heatmapDays.map((day) => (
              <div
                key={day.dateStr}
                title={`${day.dateStr}: ${day.count} aula(s) concluída(s)`}
                className={`h-7 w-7 rounded-lg flex flex-col items-center justify-center text-[9px] font-black transition-all ${
                  day.count > 0
                    ? 'bg-emerald-500 text-white shadow-2xs hover:scale-110 ring-2 ring-emerald-300'
                    : 'bg-zinc-100 text-zinc-400 dark:bg-zinc-800/80 dark:text-zinc-600 hover:bg-zinc-200'
                }`}
              >
                <span>{day.dayOfMonth}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FRENTE 2: Destaque de Competência Mais Forte / Mais Fraca com Texto Instrutivo */}
      {competencies.length > 0 && (
        <div className="rounded-2xl border border-violet-100 bg-violet-50/20 p-5 dark:border-zinc-800 dark:bg-zinc-900/60 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
              <Compass className="h-4 w-4 text-violet-600" />
              Diagnóstico de Competências e Foco Recomendado
            </h4>
            <Badge className="bg-violet-600 text-white text-[10px] font-bold">
              Radar de Habilidades
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Competência Mais Forte */}
            {strongestCompetency && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Sua Competência Mais Forte
                  </span>
                  <Badge className="bg-emerald-600 text-white text-xs font-black">
                    {strongestCompetency.score}%
                  </Badge>
                </div>
                <strong className="text-sm font-extrabold text-zinc-900 dark:text-white block">
                  {strongestCompetency.name}
                </strong>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 font-medium leading-relaxed">
                  Excelente domínio! Sua base em{' '}
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {strongestCompetency.name.toLowerCase()}
                  </span>{' '}
                  está sólida com {strongestCompetency.lessonsCount} atividades concluídas. Continue
                  praticando para fixar essa habilidade no seu portfólio.
                </p>
              </div>
            )}

            {/* Competência Mais Fraca (Foco da Semana) */}
            {weakestCompetency && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <TrendingDown className="h-4 w-4 text-amber-600" />
                    Ponto de Atenção — Foco Recomendado
                  </span>
                  <Badge className="bg-amber-600 text-white text-xs font-black">
                    {weakestCompetency.score}%
                  </Badge>
                </div>
                <strong className="text-sm font-extrabold text-zinc-900 dark:text-white block">
                  {weakestCompetency.name}
                </strong>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 font-medium leading-relaxed">
                  Sua competência mais forte é{' '}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    {strongestCompetency?.name || 'sua prática'}
                  </strong>
                  ; foque nesta semana em{' '}
                  <strong className="text-amber-800 dark:text-amber-300">
                    {weakestCompetency.name}
                  </strong>{' '}
                  para equilibrar seu radar e destravar seu próximo marco de certificação.
                </p>
              </div>
            )}
          </div>

          {/* Barras de todas as competências do radar */}
          <div className="space-y-2.5 pt-1">
            <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400 block">
              Distribuição Geral das Competências:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {competencies.map((comp) => (
                <div
                  key={comp.id}
                  className="rounded-xl border border-zinc-100 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-zinc-800 dark:text-zinc-200 truncate">
                      {comp.name}
                    </span>
                    <span className="font-black text-violet-700 dark:text-violet-400">
                      {comp.score}%
                    </span>
                  </div>
                  <Progress value={comp.score} className="h-2 bg-violet-100 dark:bg-zinc-800" />
                  <p className="text-[10px] text-zinc-500 line-clamp-1">{comp.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Gráfico SVG de Atividade e Ganho de XP Semanal */}
      <div className="rounded-2xl border border-violet-100 bg-gradient-to-b from-violet-50/30 to-white p-5 dark:border-zinc-800 dark:bg-zinc-900/60 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-violet-600" />
              Curva de Evolução Semanal (XP e Aulas)
            </h4>
            <p className="text-xs text-zinc-500 font-semibold">
              Rendimento diário nos últimos 7 dias de atividade no portal
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-violet-600" />
              XP Ganho
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Aulas Feitas
            </span>
          </div>
        </div>

        {/* Gráfico SVG nativo responsivo */}
        <div className="w-full overflow-x-auto pt-2">
          <div className="min-w-[420px]">
            <svg viewBox="0 0 500 160" className="w-full h-44 overflow-visible">
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Linhas horizontais de referência */}
              <line x1="40" y1="20" x2="480" y2="20" stroke="#e4e4e7" strokeDasharray="3 3" />
              <line x1="40" y1="65" x2="480" y2="65" stroke="#e4e4e7" strokeDasharray="3 3" />
              <line x1="40" y1="110" x2="480" y2="110" stroke="#e4e4e7" strokeDasharray="3 3" />

              {/* Rótulos do eixo Y */}
              <text x="32" y="24" fontSize="10" fill="#a1a1aa" textAnchor="end">
                {maxWeeklyXP}
              </text>
              <text x="32" y="69" fontSize="10" fill="#a1a1aa" textAnchor="end">
                {Math.round(maxWeeklyXP / 2)}
              </text>
              <text x="32" y="114" fontSize="10" fill="#a1a1aa" textAnchor="end">
                0
              </text>

              {/* Barras e Linha de Conexão */}
              {weeklyData.map((d, index) => {
                const x = 70 + index * 60
                const barHeight = Math.max(
                  4,
                  Math.min(90, Math.round((d.xpEarned / maxWeeklyXP) * 90)),
                )
                const y = 110 - barHeight

                return (
                  <g key={d.dateStr}>
                    <rect
                      x={x - 14}
                      y={y}
                      width={28}
                      height={barHeight}
                      rx={6}
                      fill={d.xpEarned > 0 ? '#8b5cf6' : '#e4e4e7'}
                      className="transition-all hover:opacity-80"
                    />

                    {d.lessonsCompleted > 0 && <circle cx={x} cy={y - 8} r={5} fill="#10b981" />}

                    <text
                      x={x}
                      y={130}
                      fontSize="11"
                      fontWeight="bold"
                      fill="#52525b"
                      textAnchor="middle"
                    >
                      {d.dayName}
                    </text>

                    <text
                      x={x}
                      y={145}
                      fontSize="9"
                      fontWeight="600"
                      fill="#a1a1aa"
                      textAnchor="middle"
                    >
                      {d.xpEarned > 0 ? `${d.xpEarned} XP` : '-'}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Progresso por Trilha de Conhecimento */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-extrabold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
            <Layers className="h-4 w-4 text-violet-600" />
            Progresso por Trilha de Aprendizado
          </h4>
          <span className="text-xs font-semibold text-zinc-500">
            {trackProgressList.length} trilhas no catálogo
          </span>
        </div>

        {trackProgressList.length === 0 ? (
          <EmptyState
            icon={<Layers className="h-5 w-5" aria-hidden="true" />}
            title="Nenhuma trilha por aqui ainda"
            description="Assim que você entrar em uma trilha ou curso, seu progresso real aparece neste painel."
            action={
              <Link
                to="/comunidade/sala-de-aula"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-violet-600 px-4 text-sm font-bold text-white transition-colors hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
              >
                Explorar Sala de Aula
              </Link>
            }
            className="border-dashed border-violet-200 dark:border-zinc-700"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {trackProgressList.map((tr) => (
              <div
                key={tr.id}
                className="rounded-2xl border border-violet-100 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-lg">{tr.icon}</span>
                    <strong className="font-extrabold text-xs text-zinc-900 dark:text-white truncate">
                      {tr.title}
                    </strong>
                  </div>
                  <span className="text-xs font-black text-violet-700 dark:text-violet-400 shrink-0">
                    {tr.percent}%
                  </span>
                </div>

                <Progress value={tr.percent} className="h-2 bg-violet-100 dark:bg-zinc-800" />

                <div className="flex items-center justify-between text-[11px] text-zinc-500 font-semibold">
                  <span>
                    {tr.completedLessons} de {tr.totalLessons} aulas concluídas
                  </span>
                  {tr.percent === 100 && (
                    <span className="text-emerald-600 font-bold flex items-center gap-1">
                      <Award className="h-3 w-3" />
                      Completa
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
