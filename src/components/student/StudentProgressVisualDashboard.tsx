import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  TrendingUp,
  Award,
  Flame,
  BookOpen,
  Calendar,
  CheckCircle2,
  Sparkles,
  BarChart3,
  Layers,
  Zap,
} from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  getStudentPerformance,
  type StudentPerformanceData,
} from '@/services/studentPerformanceService'
import { listUserLessonProgress, listClassroomLessons } from '@/services/community'
import { listActiveLearningTracks } from '@/services/learningTracksService'
import type {
  LessonProgressRecord,
  ClassroomLessonRecord,
  LearningTrackRecord,
} from '@/types/community'

interface TrackProgressItem {
  id: string
  title: string
  icon: string
  color: string
  totalLessons: number
  completedLessons: number
  percent: number
}

interface WeeklyActivityDay {
  dayName: string
  dateStr: string
  lessonsCompleted: number
  minutesPracticed: number
  xpEarned: number
}

export function StudentProgressVisualDashboard() {
  const { user } = useAuth()
  const [loading, setLoading] = useState(true)

  const [performance, setPerformance] = useState<StudentPerformanceData | null>(null)
  const [trackProgressList, setTrackProgressList] = useState<TrackProgressItem[]>([])
  const [weeklyData, setWeeklyData] = useState<WeeklyActivityDay[]>([])
  const [totalLessonsCatalog, setTotalLessonsCatalog] = useState(0)
  const [userProgressCount, setUserProgressCount] = useState(0)

  const loadData = useCallback(async () => {
    if (!user?.id) {
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const [perf, userProgress, allLessons, tracks] = await Promise.all([
        getStudentPerformance(user.id).catch(() => null),
        listUserLessonProgress().catch(() => [] as LessonProgressRecord[]),
        listClassroomLessons().catch(() => [] as ClassroomLessonRecord[]),
        listActiveLearningTracks().catch(() => [] as LearningTrackRecord[]),
      ])

      setPerformance(perf)
      setTotalLessonsCatalog(allLessons.length)

      const completedLessons = userProgress.filter((p) => p.status === 'concluida')
      setUserProgressCount(completedLessons.length)

      // Monta progresso por trilha
      const completedLessonIdSet = new Set(completedLessons.map((p) => p.lesson))

      const tracksMapped: TrackProgressItem[] = tracks.map((track) => {
        const trackLessons = allLessons.filter((l) => {
          if (l.track_id && l.track_id === track.id) return true
          const mod = String(l.module || '').toLowerCase()
          return mod.includes(track.title.toLowerCase().slice(0, 5))
        })

        const totalInTrack =
          trackLessons.length ||
          (track.courses ? track.courses.length * 5 : 0) ||
          (track.journey_steps ? track.journey_steps.length : 0) ||
          10
        const doneInTrack = trackLessons.filter((l) => completedLessonIdSet.has(l.id)).length
        const percent = Math.min(100, Math.round((doneInTrack / Math.max(1, totalInTrack)) * 100))

        return {
          id: track.id,
          title: track.title,
          icon: track.icon || '📚',
          color: track.color || '#8b5cf6',
          totalLessons: totalInTrack,
          completedLessons: doneInTrack,
          percent,
        }
      })

      setTrackProgressList(tracksMapped)

      // Monta dados semanais para gráfico SVG dos últimos 7 dias
      const days = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
      const today = new Date()
      const last7Days: WeeklyActivityDay[] = []

      for (let i = 6; i >= 0; i--) {
        const d = new Date()
        d.setDate(today.getDate() - i)
        const dayIdx = d.getDay()
        const dateKey = d.toISOString().slice(0, 10)

        // Busca se há lições concluídas neste dia
        const lessonsOnDay = userProgress.filter(
          (p) =>
            p.status === 'concluida' && p.completed_at && p.completed_at.slice(0, 10) === dateKey,
        ).length

        // Estima XP e minutos diários a partir do dia
        const isCurrentDay = i === 0
        const xp = lessonsOnDay * 50 + (isCurrentDay && user?.streak ? 20 : 0)
        const minutes = lessonsOnDay * 15

        last7Days.push({
          dayName: days[dayIdx],
          dateStr: dateKey,
          lessonsCompleted: lessonsOnDay,
          minutesPracticed: minutes,
          xpEarned: xp,
        })
      }

      setWeeklyData(last7Days)
    } catch (err) {
      console.warn('Erro ao carregar dados do dashboard visual:', err)
    } finally {
      setLoading(false)
    }
  }, [user?.id, user?.streak])

  useEffect(() => {
    void loadData()
  }, [loadData])

  // Cálculos do gráfico SVG
  const maxWeeklyXP = useMemo(() => {
    const maxVal = Math.max(...weeklyData.map((d) => d.xpEarned), 100)
    return Math.ceil(maxVal / 50) * 50
  }, [weeklyData])

  const totalXP = performance?.xpTotal ?? (user?.xp || 0)
  const streak = performance?.streak ?? (user?.streak || 0)
  const completionRate =
    totalLessonsCatalog > 0 ? Math.round((userProgressCount / totalLessonsCatalog) * 100) : 0

  if (loading) {
    return (
      <section
        aria-label="Dashboard de Progresso do Aluno"
        className="rounded-3xl border border-violet-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-5"
      >
        <div className="flex items-center justify-between">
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
      className="rounded-3xl border border-violet-200/90 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-6"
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
            Acompanhe visualmente seu avanço por trilha, curva de atividade semanal e conquistas de
            estudo.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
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
            {totalXP.toLocaleString('pt-BR')} XP
          </p>
          <span className="text-[10px] text-zinc-500 font-semibold block mt-0.5">
            Pontuação total de estudo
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
                <linearGradient id="violetGradient" x1="0" y1="0" x2="0" y2="1">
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
                    {/* Barra de XP */}
                    <rect
                      x={x - 14}
                      y={y}
                      width={28}
                      height={barHeight}
                      rx={6}
                      fill={d.xpEarned > 0 ? '#8b5cf6' : '#e4e4e7'}
                      className="transition-all hover:opacity-80"
                    />

                    {/* Indicador de lições feitas no topo da barra */}
                    {d.lessonsCompleted > 0 && <circle cx={x} cy={y - 8} r={5} fill="#10b981" />}

                    {/* Rótulo do dia da semana */}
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

                    {/* Valor de XP */}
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
          <div className="rounded-2xl border border-dashed border-violet-200 p-6 text-center text-xs text-zinc-500">
            Nenhuma trilha encontrada. Acesse a Sala de Aula para começar!
          </div>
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
