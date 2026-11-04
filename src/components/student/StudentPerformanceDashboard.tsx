import React, { useState, useEffect } from 'react'
import {
  TrendingUp,
  Award,
  Flame,
  CheckCircle2,
  Calendar,
  GraduationCap,
  Clock,
  HelpCircle,
  Sparkles,
  Smile,
  ShieldCheck,
  ChevronRight,
  Video,
  FileCheck2,
  AlertCircle,
  ExternalLink,
  Keyboard,
  Zap,
  Target,
  Timer,
  FileText,
  Upload,
  TrendingDown,
  MessageSquare,
  ThumbsUp,
  Vote,
  MessagesSquare,
  VideoIcon,
  Heart,
  Users,
  Layers,
  Download,
  UserCheck,
  Star,
} from 'lucide-react'
import { Surface } from '@/components/community/CommunityUI'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts'
import { ImportLessonModal } from './ImportLessonModal'
import { StudentIndividualReportModal } from './StudentIndividualReportModal'
import {
  getStudentPerformance,
  type StudentPerformanceData,
  type WeekLessonItem,
} from '@/services/studentPerformanceService'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { ImportPerformanceModal } from './ImportPerformanceModal'
import { ImportQuizModal } from './ImportQuizModal'
import { StudentCustomReportModal } from './StudentCustomReportModal'

export interface StudentPerformanceDashboardProps {
  studentId?: string
  onOpenCustomReport?: () => void
  onOpenImportModal?: () => void
  onOpenQuizImportModal?: () => void
}

export function StudentPerformanceDashboard({
  studentId,
  onOpenCustomReport,
  onOpenImportModal,
}: StudentPerformanceDashboardProps) {
  const { user } = useAuth()
  const targetId = studentId || user?.id

  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<StudentPerformanceData | null>(null)
  const [internalReportOpen, setInternalReportOpen] = useState(false)
  const [internalImportOpen, setInternalImportOpen] = useState(false)
  const [internalQuizImportOpen, setInternalQuizImportOpen] = useState(false)
  const [internalLessonImportOpen, setInternalLessonImportOpen] = useState(false)
  const [internalIndividualReportOpen, setInternalIndividualReportOpen] = useState(false)

  // Filtro de período para digitação (7, 30, 90 dias)
  const [typingPeriod, setTypingPeriod] = useState<'7' | '30' | '90'>('30')

  const fetchData = React.useCallback(() => {
    if (!targetId) {
      setLoading(false)
      return
    }

    setLoading(true)
    getStudentPerformance(targetId)
      .then((res) => {
        setData(res)
      })
      .catch((err) => {
        console.warn('Erro ao carregar painel de desempenho:', err)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [targetId])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleOpenReport = onOpenCustomReport || (() => setInternalIndividualReportOpen(true))
  const handleOpenImport = onOpenImportModal || (() => setInternalImportOpen(true))

  // Filtro de sessões pelo período selecionado (7, 30, 90 dias) — hooks incondicionais no topo
  const filteredSessions = React.useMemo(() => {
    if (!data?.typingSessions) return []
    const days = Number(typingPeriod)
    const threshold = Date.now() - days * 24 * 60 * 60 * 1000
    return data.typingSessions
      .filter((s) => {
        const t = new Date(`${s.date}T00:00:00`).getTime()
        return !isNaN(t) && t >= threshold
      })
      .sort((a, b) => a.date.localeCompare(b.date))
  }, [data?.typingSessions, typingPeriod])

  const typingChartData = React.useMemo(() => {
    return filteredSessions.map((s, idx) => ({
      index: idx + 1,
      dateFormatted: s.date.slice(5).replace('-', '/'),
      wpm: s.wpm,
      accuracy: s.accuracy,
      licao: s.licao,
    }))
  }, [filteredSessions])

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-28 rounded-3xl bg-violet-100/50 dark:bg-violet-950/20" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-muted/40" />
          ))}
        </div>
      </div>
    )
  }

  if (!data) return null

  // Helpers de formatação
  const attendanceDisplay = data.attendanceRate !== null ? `${data.attendanceRate}%` : '—'
  const xpDisplay = data.xpTotal !== null ? `${data.xpTotal.toLocaleString('pt-BR')} XP` : '—'
  const rankDisplay = data.rankingPosition !== null ? `#${data.rankingPosition}` : '—'
  const streakDisplay = data.streak !== null ? `${data.streak} dias` : '—'
  const quizAvgDisplay = data.quizAverageScore !== null ? `${data.quizAverageScore}%` : '—'
  const quizBestDisplay = data.quizBestScore !== null ? `${data.quizBestScore}%` : '—'
  const npsDisplay = data.lastNpsScore !== null ? `${data.lastNpsScore}/10` : '—'

  // Digitação KPIs
  const bestWpmDisplay = data.typingBestWpm !== null ? `${data.typingBestWpm} WPM` : '—'
  const avgWpmDisplay = data.typingAvgWpm !== null ? `${data.typingAvgWpm} WPM` : '—'
  const avgAccDisplay = data.typingAvgAccuracy !== null ? `${data.typingAvgAccuracy}%` : '—'
  const bestAccDisplay = data.typingBestAccuracy !== null ? `${data.typingBestAccuracy}%` : '—'
  const sessionsDisplay = data.typingTotalSessions > 0 ? `${data.typingTotalSessions}` : '—'
  const minutesDisplay =
    data.typingMinutesPracticed > 0 ? `${data.typingMinutesPracticed} min` : '—'
  const streakDaysDisplay = data.typingStreakDays > 0 ? `${data.typingStreakDays} dias` : '—'

  return (
    <div className="space-y-6">
      {/* Modais de Relatório Customizável e Importação de Dados */}
      {data && (
        <StudentCustomReportModal
          open={internalReportOpen}
          onClose={() => setInternalReportOpen(false)}
          performanceData={data as any}
        />
      )}
      {targetId && (
        <StudentIndividualReportModal
          open={internalIndividualReportOpen}
          onClose={() => setInternalIndividualReportOpen(false)}
          studentId={targetId}
          studentName={user?.name}
          studentEmail={user?.email}
        />
      )}
      <ImportLessonModal
        open={internalLessonImportOpen}
        onClose={() => setInternalLessonImportOpen(false)}
        onImportComplete={fetchData}
      />
      <ImportPerformanceModal
        open={internalImportOpen}
        onClose={() => setInternalImportOpen(false)}
        onImportComplete={fetchData}
      />
      <ImportQuizModal
        open={internalQuizImportOpen}
        onClose={() => setInternalQuizImportOpen(false)}
        onImportComplete={fetchData}
      />

      {/* Cabeçalho da Seção com Ações de Relatório e Importação */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-600 text-white shadow-xs">
              <TrendingUp className="h-4 w-4" />
            </span>
            <h3 className="text-base font-black tracking-tight text-foreground">Meu Desempenho</h3>
            <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300 font-extrabold text-[10px]">
              Dados Reais
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Métricas de frequência, pontuação, digitação no Typing Lab, simulados e metas da sua
            jornada acadêmica.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleOpenReport}
            className="rounded-2xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 text-xs font-black h-9 gap-1.5 shadow-2xs"
          >
            <FileText className="h-3.5 w-3.5" />
            Gerar Relatório
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setInternalIndividualReportOpen(true)}
            className="rounded-2xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 text-xs font-black h-9 gap-1.5 shadow-2xs"
          >
            <FileText className="h-3.5 w-3.5" />
            Ficha Individual
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setInternalLessonImportOpen(true)}
            className="rounded-2xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 text-xs font-black h-9 gap-1.5 shadow-2xs"
          >
            <GraduationCap className="h-3.5 w-3.5 text-violet-600" />
            Importar Aulas
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleOpenImport}
            className="rounded-2xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 text-xs font-black h-9 gap-1.5 shadow-2xs"
          >
            <Keyboard className="h-3.5 w-3.5 text-violet-600" />
            Importar Digitação
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setInternalQuizImportOpen(true)}
            className="rounded-2xl border-violet-200 text-violet-700 hover:bg-violet-50 dark:border-violet-800 dark:text-violet-300 text-xs font-black h-9 gap-1.5 shadow-2xs"
          >
            <HelpCircle className="h-3.5 w-3.5 text-violet-600" />
            Importar Simulados
          </Button>
        </div>
      </div>

      {/* Grid 1: Cards KPI Acadêmicos (6 principais) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Card 1: Frequência */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-violet-50/50 to-white dark:from-violet-950/20 dark:to-card hover:border-violet-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Frequência
            </span>
            <ShieldCheck className="h-4 w-4 text-violet-600" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">{attendanceDisplay}</span>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {data.totalAttendanceRecords > 0
                ? `${data.presentCount} presenças em ${data.totalAttendanceRecords} aulas`
                : 'Sem registros'}
            </p>
          </div>
        </Surface>

        {/* Card 2: Aulas Concluídas & % Curso */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-indigo-50/50 to-white dark:from-indigo-950/20 dark:to-card hover:border-indigo-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Aulas & Conclusão
            </span>
            <GraduationCap className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">
              {data.completedLessonsCount > 0
                ? `${data.completedLessonsCount}/${data.totalLessonsCount || '—'}`
                : '—'}
            </span>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {data.courseAverageProgressPercent !== null
                ? `${data.courseAverageProgressPercent}% concluído`
                : 'Progresso do curso'}
            </p>
          </div>
        </Surface>

        {/* Card 3: XP Acumulado & Nível */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-amber-50/50 to-white dark:from-amber-950/20 dark:to-card hover:border-amber-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              XP & Nível
            </span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">{xpDisplay}</span>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              Nível {data.level || 1} ·{' '}
              {rankDisplay !== '—' ? `Rank ${rankDisplay}` : 'Gamificação'}
            </p>
          </div>
        </Surface>

        {/* Card 4: Ofensiva */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-rose-50/50 to-white dark:from-rose-950/20 dark:to-card hover:border-rose-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Ofensiva
            </span>
            <Flame className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">{streakDisplay}</span>
            <p className="text-[10px] text-muted-foreground mt-0.5">Dias seguidos de estudo</p>
          </div>
        </Surface>

        {/* Card 5: Simulados Expandido */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-card hover:border-emerald-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Simulados
            </span>
            <HelpCircle className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-black text-foreground block">{quizAvgDisplay}</span>
              {data.quizAttemptsCount > 0 && (
                <span className="text-[10px] font-bold text-muted-foreground">
                  ({data.quizAttemptsCount}x)
                </span>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {quizBestDisplay !== '—' ? `Melhor: ${quizBestDisplay}` : 'Nenhum simulado'}
            </p>
          </div>
        </Surface>

        {/* Card 6: Badges & NPS */}
        <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-purple-50/50 to-white dark:from-purple-950/20 dark:to-card hover:border-purple-300 transition flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Conquistas
            </span>
            <Award className="h-4 w-4 text-purple-600" />
          </div>
          <div className="mt-2">
            <span className="text-xl font-black text-foreground block">
              {data.earnedBadgesCount > 0 ? `${data.earnedBadgesCount} badges` : '—'}
            </span>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {npsDisplay !== '—' ? `Último NPS: ${npsDisplay}` : 'Sem conquistas'}
            </p>
          </div>
        </Surface>
      </div>

      {/* Grid 2: Cards KPI de Digitação (Typing Lab) — Solicitados na Frente 3 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
            <Keyboard className="h-3.5 w-3.5" /> Desempenho no Typing Lab
          </span>
          <span className="text-[11px] text-muted-foreground font-semibold">
            {data.typingTotalSessions > 0
              ? `${data.typingTotalSessions} sessões registradas`
              : 'Nenhuma sessão no Lab'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {/* Digitação 1: Melhor WPM */}
          <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-violet-50/60 to-white dark:from-violet-950/30 dark:to-card hover:border-violet-300 transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Melhor WPM
              </span>
              <Zap className="h-4 w-4 text-violet-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">{bestWpmDisplay}</span>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {data.typingBestWpm ? 'Recorde de velocidade' : 'Sem sessões'}
              </p>
            </div>
          </Surface>

          {/* Digitação 2: WPM Médio */}
          <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-indigo-50/60 to-white dark:from-indigo-950/30 dark:to-card hover:border-indigo-300 transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                WPM Médio
              </span>
              <TrendingUp className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">{avgWpmDisplay}</span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Ritmo médio</p>
            </div>
          </Surface>

          {/* Digitação 3: Tendência de WPM (Última semana vs geral) - Novo 0.0.340 */}
          <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-blue-50/60 to-white dark:from-blue-950/30 dark:to-card hover:border-blue-300 transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Tendência WPM
              </span>
              {data.typingTrendDirection === 'up' ? (
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              ) : data.typingTrendDirection === 'down' ? (
                <TrendingDown className="h-4 w-4 text-rose-500" />
              ) : (
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
            <div className="mt-2">
              <span
                className={cn(
                  'text-xl font-black block',
                  data.typingTrendDirection === 'up'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : data.typingTrendDirection === 'down'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-foreground',
                )}
              >
                {data.typingTrendDelta !== null
                  ? `${data.typingTrendDelta > 0 ? '+' : ''}${data.typingTrendDelta} WPM`
                  : '—'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {data.typingTrendDelta !== null ? 'Últimos 7d vs geral' : 'Sem histórico semanal'}
              </p>
            </div>
          </Surface>

          {/* Digitação 4: Precisão Média */}
          <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-emerald-50/60 to-white dark:from-emerald-950/30 dark:to-card hover:border-emerald-300 transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Precisão Média
              </span>
              <Target className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 block">
                {avgAccDisplay}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Acurácia média</p>
            </div>
          </Surface>

          {/* Digitação 5: Melhor Precisão - Novo 0.0.340 */}
          <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-teal-50/60 to-white dark:from-teal-950/30 dark:to-card hover:border-teal-300 transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Melhor Precisão
              </span>
              <Award className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-teal-600 dark:text-teal-400 block">
                {bestAccDisplay}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Pico de acurácia</p>
            </div>
          </Surface>

          {/* Digitação 6: Streak de Digitação (Dias seguidos) - Novo 0.0.340 */}
          <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-amber-50/60 to-white dark:from-amber-950/30 dark:to-card hover:border-amber-300 transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Streak Lab
              </span>
              <Flame className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">{streakDaysDisplay}</span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Dias seguidos de treino</p>
            </div>
          </Surface>

          {/* Digitação 7: Minutos Praticados */}
          <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-pink-50/60 to-white dark:from-pink-950/30 dark:to-card hover:border-pink-300 transition flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Tempo Praticado
              </span>
              <Timer className="h-4 w-4 text-pink-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">{minutesDisplay}</span>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {sessionsDisplay !== '—'
                  ? `${sessionsDisplay} sessões concluídas`
                  : 'Tempo de treino'}
              </p>
            </div>
          </Surface>
        </div>

        {/* Visualização Rica de Digitação: Gráfico Interativo Recharts + Seletor de Período (Frente 3) */}
        <Surface className="p-4 rounded-3xl border-violet-100 dark:border-violet-900/40 bg-white/95 dark:bg-card/95 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-violet-100 dark:border-violet-900/40 pb-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
                  Evolução Temporal no Typing Lab (Velocidade & Precisão)
                </span>
                {data.typingStreakDays > 0 && (
                  <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-none font-bold text-[10px] gap-1">
                    <Flame className="w-3 h-3 text-amber-500" />
                    {data.typingStreakDays} dias de ofensiva
                  </Badge>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground">
                Sessões reais registradas em typing_sessions com correspondência de velocidade e
                acurácia.
              </p>
            </div>

            {/* Seletor de Período */}
            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span className="text-[11px] font-bold text-muted-foreground">Janela:</span>
              <div className="inline-flex rounded-xl bg-violet-50 dark:bg-neutral-900 p-0.5 border border-violet-200 dark:border-violet-800">
                {(['7', '30', '90'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setTypingPeriod(p)}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-[10px] font-black transition',
                      typingPeriod === p
                        ? 'bg-violet-600 text-white shadow-2xs'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {p} dias
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Gráfico Recharts de Linha/Área com Gradiente Violeta */}
          {typingChartData.length >= 2 ? (
            <div className="h-52 w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={typingChartData}
                  margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="typingGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="dateFormatted" stroke="#888888" fontSize={10} tickLine={false} />
                  <YAxis
                    stroke="#888888"
                    fontSize={10}
                    tickLine={false}
                    domain={['auto', 'auto']}
                  />
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null
                      const item = payload[0].payload
                      return (
                        <div className="rounded-xl border border-violet-200 bg-background/95 p-2.5 shadow-md text-xs backdrop-blur-xs">
                          <p className="font-bold text-foreground truncate max-w-[200px]">
                            {item.licao}
                          </p>
                          <div className="flex items-center gap-3 mt-1">
                            <span className="text-violet-600 font-extrabold">{item.wpm} WPM</span>
                            <span className="text-emerald-600 font-semibold">
                              {item.accuracy}% Precisão
                            </span>
                          </div>
                          <span className="text-[10px] text-muted-foreground block mt-0.5">
                            {item.dateFormatted}
                          </span>
                        </div>
                      )
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="wpm"
                    stroke="#8b5cf6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#typingGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="p-6 text-center rounded-2xl bg-violet-50/30 dark:bg-violet-950/10 border border-dashed border-violet-200/60 dark:border-violet-900/40 text-xs text-muted-foreground">
              {typingChartData.length === 1 ? (
                <span>
                  1 sessão registrada nos últimos {typingPeriod} dias ({typingChartData[0].wpm}{' '}
                  WPM). Pratique mais uma sessão no Typing Lab para traçar o gráfico de linha
                  contínua!
                </span>
              ) : (
                <span>
                  Nenhuma sessão nos últimos {typingPeriod} dias — pratique no Typing Lab para ver
                  seu progresso de digitação.
                </span>
              )}
            </div>
          )}

          {/* Destaque de Sessões e Comparação Precisão vs WPM */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="p-3 rounded-2xl bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/30">
              <span className="text-[10px] font-bold text-muted-foreground block">
                Sessões no Período
              </span>
              <div className="text-lg font-black text-foreground mt-0.5">
                {filteredSessions.length > 0 ? filteredSessions.length : '—'}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {filteredSessions.length > 0
                  ? `Janela selecionada de ${typingPeriod} dias`
                  : 'Sem dados na janela'}
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30">
              <span className="text-[10px] font-bold text-muted-foreground block">
                Acurácia vs Velocidade
              </span>
              <div className="text-lg font-black text-emerald-600 dark:text-emerald-400 mt-0.5">
                {data.typingAvgAccuracy !== null && data.typingAvgWpm !== null
                  ? `${data.typingAvgAccuracy}% @ ${data.typingAvgWpm} WPM`
                  : '—'}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">Equilíbrio ritmo/precisão</p>
            </div>

            <div className="p-3 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30">
              <span className="text-[10px] font-bold text-muted-foreground block">
                Pico Histórico
              </span>
              <div className="text-lg font-black text-amber-600 dark:text-amber-400 mt-0.5">
                {data.typingBestWpm !== null ? `${data.typingBestWpm} WPM` : '—'}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {data.typingBestAccuracy !== null
                  ? `Precisão máxima de ${data.typingBestAccuracy}%`
                  : 'Recorde de velocidade'}
              </p>
            </div>
          </div>
        </Surface>

        {/* Mini-Gráfico de Área Violeta de WPM por Semana (Novo 0.0.340 mantido para visão macro) */}
        {data.typingWeeklyAvg && data.typingWeeklyAvg.length > 0 && (
          <Surface className="p-4 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-white/90 dark:bg-card/90">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
                Evolução Semanal Consolidada (Média WPM)
              </span>
              <span className="text-[10px] text-muted-foreground font-bold">
                Últimas {data.typingWeeklyAvg.length} semanas de prática
              </span>
            </div>

            <div className="pt-2">
              <div className="grid grid-cols-6 gap-2 items-end h-24">
                {(() => {
                  const maxWeekly = Math.max(...data.typingWeeklyAvg.map((w) => w.avgWpm), 40)
                  return data.typingWeeklyAvg.map((item, idx) => {
                    const heightPercent = Math.max(12, Math.round((item.avgWpm / maxWeekly) * 100))
                    return (
                      <div
                        key={idx}
                        className="flex flex-col items-center gap-1.5 h-full justify-end group"
                      >
                        <span className="text-[10px] font-black text-violet-700 dark:text-violet-300 opacity-0 group-hover:opacity-100 transition-opacity">
                          {item.avgWpm} WPM
                        </span>
                        <div className="w-full bg-violet-100 dark:bg-violet-950/60 rounded-xl h-full flex items-end p-1">
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className="w-full rounded-lg bg-gradient-to-t from-violet-600 to-indigo-500 transition-all shadow-xs group-hover:brightness-110"
                          />
                        </div>
                        <span className="text-[10px] text-muted-foreground font-bold truncate max-w-full">
                          {item.weekLabel}
                        </span>
                      </div>
                    )
                  })
                })()}
              </div>
            </div>
          </Surface>
        )}
      </div>

      {/* Grid 3: Painel Enriquecido de Simulados (Frente 4) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <HelpCircle className="h-3.5 w-3.5" /> Métricas Detalhadas de Simulados
          </span>
          <span className="text-[11px] text-muted-foreground font-semibold">
            {data.quizAttemptsCount > 0
              ? `${data.quizAttemptsCount} tentativa(s) registradas`
              : 'Nenhum simulado realizado'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {/* Simulado 1: Total Realizado */}
          <Surface className="p-3.5 rounded-2xl border-emerald-100 dark:border-emerald-900/40 bg-gradient-to-br from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Total Realizado
              </span>
              <HelpCircle className="h-4 w-4 text-emerald-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.quizAttemptsCount > 0 ? data.quizAttemptsCount : '—'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Questionários e provas</p>
            </div>
          </Surface>

          {/* Simulado 2: Taxa de Acerto Média */}
          <Surface className="p-3.5 rounded-2xl border-emerald-100 dark:border-emerald-900/40 bg-gradient-to-br from-teal-50/50 to-white dark:from-teal-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Taxa de Acerto
              </span>
              <Target className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-teal-700 dark:text-teal-300 block">
                {data.quizAccuracyRate !== null ? `${data.quizAccuracyRate}%` : '—'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Aproveitamento médio</p>
            </div>
          </Surface>

          {/* Simulado 3: Tendência Recente (Últimas tentativas vs Geral) */}
          <Surface className="p-3.5 rounded-2xl border-emerald-100 dark:border-emerald-900/40 bg-gradient-to-br from-blue-50/50 to-white dark:from-blue-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Evolução Nota
              </span>
              {data.quizRecentTrendDirection === 'up' ? (
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              ) : data.quizRecentTrendDirection === 'down' ? (
                <TrendingDown className="h-4 w-4 text-rose-500" />
              ) : (
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              )}
            </div>
            <div className="mt-2">
              <span
                className={cn(
                  'text-xl font-black block',
                  data.quizRecentTrendDirection === 'up'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : data.quizRecentTrendDirection === 'down'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-foreground',
                )}
              >
                {data.quizRecentTrendDelta !== null
                  ? `${data.quizRecentTrendDelta > 0 ? '+' : ''}${data.quizRecentTrendDelta}%`
                  : '—'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {data.quizRecentTrendDelta !== null
                  ? 'Últimas tentativas vs média'
                  : 'Sem histórico comparativo'}
              </p>
            </div>
          </Surface>

          {/* Simulado 4: Melhor Nota */}
          <Surface className="p-3.5 rounded-2xl border-emerald-100 dark:border-emerald-900/40 bg-gradient-to-br from-amber-50/50 to-white dark:from-amber-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Melhor Nota
              </span>
              <Award className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-amber-700 dark:text-amber-300 block">
                {quizBestDisplay}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Pico de pontuação</p>
            </div>
          </Surface>

          {/* Simulado 5: Tempo Médio */}
          <Surface className="p-3.5 rounded-2xl border-emerald-100 dark:border-emerald-900/40 bg-gradient-to-br from-violet-50/50 to-white dark:from-violet-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Tempo Médio
              </span>
              <Timer className="h-4 w-4 text-violet-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.quizAvgDurationSeconds !== null
                  ? `${Math.round(data.quizAvgDurationSeconds / 60)} min`
                  : '—'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Por simulado</p>
            </div>
          </Surface>
        </div>

        {/* Mini-Gráfico de Evolução das Notas das Últimas Tentativas */}
        {data.quizRecentAttempts && data.quizRecentAttempts.length >= 2 && (
          <Surface className="p-4 rounded-3xl border-emerald-100 dark:border-emerald-900/40 bg-white/95 dark:bg-card/95 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                Evolução das Notas nos Últimos Simulados (%)
              </span>
              <span className="text-[10px] text-muted-foreground font-bold">
                {data.quizRecentAttempts.length} tentativas recentes
              </span>
            </div>

            <div className="h-36 w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={[...data.quizRecentAttempts].reverse()}
                  margin={{ top: 10, right: 12, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="quizGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#888888" fontSize={10} tickLine={false} />
                  <YAxis stroke="#888888" fontSize={10} tickLine={false} domain={[0, 100]} />
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null
                      const item = payload[0].payload
                      return (
                        <div className="rounded-xl border border-emerald-200 bg-background/95 p-2 shadow-md text-xs backdrop-blur-xs">
                          <p className="font-bold text-foreground truncate max-w-[200px]">
                            {item.title}
                          </p>
                          <p className="text-emerald-600 font-black">{item.percentage}% Acerto</p>
                          <p className="text-[10px] text-muted-foreground">{item.date}</p>
                        </div>
                      )
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="percentage"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#quizGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Surface>
        )}

        {/* Melhores Notas por Simulado/Tipo */}
        {data.quizBestByType && data.quizBestByType.length > 0 && (
          <Surface className="p-4 rounded-3xl border-emerald-100 dark:border-emerald-900/40 bg-white/95 dark:bg-card/95 space-y-2">
            <span className="text-xs font-black text-foreground flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5 text-amber-500" />
              Melhor Desempenho por Simulado
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {data.quizBestByType.slice(0, 6).map((item, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/30 bg-muted/20 flex items-center justify-between text-xs"
                >
                  <span className="font-bold text-foreground truncate pr-2">{item.quizTitle}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-none font-black text-[10px]">
                      {item.bestScore}%
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">({item.attempts}x)</span>
                  </div>
                </div>
              ))}
            </div>
          </Surface>
        )}
      </div>

      {/* Linha Dupla: Metas da Jornada + Aulas da Semana */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Bloco 1: Metas da Jornada (Status + Evidência) */}
        <Surface className="p-5 rounded-3xl border-violet-100 dark:border-violet-900/40 bg-white/95 dark:bg-card/95">
          <div className="flex items-center justify-between border-b pb-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
                <FileCheck2 className="h-4 w-4" />
              </span>
              <div>
                <h4 className="text-xs font-black text-foreground">
                  Metas da Jornada & Evidências
                </h4>
                <p className="text-[10px] text-muted-foreground">
                  {data.completedGoals} de {data.totalGoals} metas concluídas
                </p>
              </div>
            </div>
            {data.totalGoals > 0 && (
              <Badge variant="outline" className="text-[10px] font-extrabold border-violet-200">
                {Math.round((data.completedGoals / data.totalGoals) * 100)}%
              </Badge>
            )}
          </div>

          {data.goals.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-dashed border-violet-200/60 dark:border-violet-900/40 space-y-2">
              <CheckCircle2 className="h-6 w-6 text-violet-400 mx-auto" />
              <p className="text-xs font-bold text-muted-foreground">
                Nenhuma meta cadastrada no momento
              </p>
              <p className="text-[10px] text-muted-foreground">
                Suas metas de estudo e desafios da turma aparecerão aqui com status de comprovação.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {data.goals.slice(0, 5).map((goal) => {
                const isCompleted = goal.status === 'concluida' || goal.status === 'validada'
                const hasEvidence = !!goal.evidence_text || !!goal.evidence_url

                return (
                  <div
                    key={goal.id}
                    className="p-3 rounded-2xl border border-violet-100 dark:border-violet-900/30 bg-muted/20 hover:bg-muted/40 transition flex items-start justify-between gap-2"
                  >
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5">
                        {isCompleted ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <Clock className="h-4 w-4 text-amber-500" />
                        )}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-foreground block line-clamp-1">
                          {goal.title}
                        </span>
                        <div className="flex items-center gap-2 mt-1">
                          <span
                            className={cn(
                              'text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md',
                              isCompleted
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
                            )}
                          >
                            {isCompleted ? 'Concluída' : 'Em andamento'}
                          </span>

                          {hasEvidence && (
                            <span className="text-[9px] font-bold text-violet-600 dark:text-violet-400 flex items-center gap-1">
                              <ExternalLink className="h-2.5 w-2.5" /> Evidência enviada
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Surface>

        {/* Bloco 2: Aulas da Semana com Status de Presença */}
        <Surface className="p-5 rounded-3xl border-violet-100 dark:border-violet-900/40 bg-white/95 dark:bg-card/95">
          <div className="flex items-center justify-between border-b pb-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300">
                <Calendar className="h-4 w-4" />
              </span>
              <div>
                <h4 className="text-xs font-black text-foreground">Aulas da Turma & Presença</h4>
                <p className="text-[10px] text-muted-foreground">
                  Acompanhamento de chamadas e gravações disponíveis
                </p>
              </div>
            </div>
            <Badge variant="outline" className="text-[10px] font-extrabold border-violet-200">
              {data.weekLessons.length} {data.weekLessons.length === 1 ? 'aula' : 'aulas'}
            </Badge>
          </div>

          {data.weekLessons.length === 0 ? (
            <div className="p-6 text-center rounded-2xl bg-violet-50/40 dark:bg-violet-950/20 border border-dashed border-violet-200/60 dark:border-violet-900/40 space-y-2">
              <Calendar className="h-6 w-6 text-violet-400 mx-auto" />
              <p className="text-xs font-bold text-muted-foreground">
                Nenhuma aula agendada para esta semana
              </p>
              <p className="text-[10px] text-muted-foreground">
                Quando seu instrutor agendar encontros na turma, eles serão listados com status de
                chamada aqui.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {data.weekLessons.map((lesson) => {
                const isPresent = lesson.attendanceStatus === 'present'
                const isAbsent = lesson.attendanceStatus === 'absent'
                const isLate = lesson.attendanceStatus === 'late'
                const isPending = lesson.attendanceStatus === 'pendente'

                return (
                  <div
                    key={lesson.id}
                    className="p-3 rounded-2xl border border-violet-100 dark:border-violet-900/30 bg-muted/20 hover:bg-muted/40 transition flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-foreground truncate block">
                          {lesson.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                        <span className="font-semibold">{lesson.className}</span>
                        {lesson.date && <span>• {lesson.date}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isPresent && (
                        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-none font-bold text-[10px]">
                          Presente
                        </Badge>
                      )}
                      {isLate && (
                        <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-none font-bold text-[10px]">
                          Atraso
                        </Badge>
                      )}
                      {isAbsent && (
                        <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-none font-bold text-[10px]">
                          Ausente
                        </Badge>
                      )}
                      {isPending && (
                        <Badge
                          variant="outline"
                          className="text-muted-foreground font-semibold text-[10px]"
                        >
                          Aguardando
                        </Badge>
                      )}

                      {lesson.recordingUrl && (
                        <a
                          href={lesson.recordingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex h-7 w-7 items-center justify-center rounded-xl bg-violet-100 text-violet-700 hover:bg-violet-200 transition"
                          title="Assistir gravação"
                        >
                          <Video className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </Surface>
      </div>

      {/* Grid Nova: Engajamento Real na Comunidade & Interações (Frente 1) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-pink-700 dark:text-pink-400 flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5" /> Engajamento na Comunidade & Colaboração
          </span>
          <Badge
            variant="outline"
            className="text-[11px] font-bold border-pink-200 dark:border-pink-800 text-pink-700 dark:text-pink-300 gap-1"
          >
            <Sparkles className="h-3 w-3 text-pink-500" />
            Score:{' '}
            {typeof data.communityEngagementScore === 'object'
              ? data.communityEngagementScore.total
              : data.communityEngagementScore || 0}{' '}
            pts ·{' '}
            {typeof data.communityEngagementScore === 'object'
              ? data.communityEngagementScore.level
              : 'Ativo'}
          </Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {/* 1: Publicações no Feed */}
          <Surface className="p-3.5 rounded-2xl border-pink-100 dark:border-pink-900/40 bg-gradient-to-br from-pink-50/50 to-white dark:from-pink-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Posts Feed
              </span>
              <MessageSquare className="h-4 w-4 text-pink-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.feedPostsCount > 0 ? data.feedPostsCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Posts criados</p>
            </div>
          </Surface>

          {/* 2: Comentários */}
          <Surface className="p-3.5 rounded-2xl border-purple-100 dark:border-purple-900/40 bg-gradient-to-br from-purple-50/50 to-white dark:from-purple-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Comentários
              </span>
              <MessagesSquare className="h-4 w-4 text-purple-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.feedCommentsCount > 0 ? data.feedCommentsCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Respostas e trocas</p>
            </div>
          </Surface>

          {/* 3: Curtidas / Reações */}
          <Surface className="p-3.5 rounded-2xl border-rose-100 dark:border-rose-900/40 bg-gradient-to-br from-rose-50/50 to-white dark:from-rose-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Curtidas
              </span>
              <ThumbsUp className="h-4 w-4 text-rose-500" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.feedLikesCount > 0 ? data.feedLikesCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Apoios trocados</p>
            </div>
          </Surface>

          {/* 4: Votos em Enquetes (poll_votes) */}
          <Surface className="p-3.5 rounded-2xl border-amber-100 dark:border-amber-900/40 bg-gradient-to-br from-amber-50/50 to-white dark:from-amber-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Enquetes
              </span>
              <Vote className="h-4 w-4 text-amber-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.pollVotesCount > 0 ? data.pollVotesCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Votos computados</p>
            </div>
          </Surface>

          {/* 5: Fórum de Dúvidas (course_forum_threads) */}
          <Surface className="p-3.5 rounded-2xl border-indigo-100 dark:border-indigo-900/40 bg-gradient-to-br from-indigo-50/50 to-white dark:from-indigo-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Fórum Cursos
              </span>
              <HelpCircle className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.forumThreadsCount > 0 ? data.forumThreadsCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Tópicos abertos</p>
            </div>
          </Surface>

          {/* 6: Feedbacks de Vídeo e Humor */}
          <Surface className="p-3.5 rounded-2xl border-emerald-100 dark:border-emerald-900/40 bg-gradient-to-br from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Vídeos & Humor
              </span>
              <div className="flex items-center gap-1 text-emerald-600">
                <VideoIcon className="h-3.5 w-3.5" />
                {data.lastMoodEmoji && <span className="text-xs">{data.lastMoodEmoji}</span>}
              </div>
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.videoFeedbacksCount > 0 ? data.videoFeedbacksCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {data.lastMoodEmoji ? `Humor: ${data.lastMoodEmoji}` : 'Avaliações de aula'}
              </p>
            </div>
          </Surface>

          {/* 7: Flashcards de Memorização (user_flashcards) */}
          <Surface className="p-3.5 rounded-2xl border-cyan-100 dark:border-cyan-900/40 bg-gradient-to-br from-cyan-50/50 to-white dark:from-cyan-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Flashcards
              </span>
              <Layers className="h-4 w-4 text-cyan-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.flashcardsCount > 0 ? data.flashcardsCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Decks & cartões</p>
            </div>
          </Surface>

          {/* 8: Certificados de Cursos Emitidos */}
          <Surface className="p-3.5 rounded-2xl border-violet-100 dark:border-violet-900/40 bg-gradient-to-br from-violet-50/50 to-white dark:from-violet-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Certificados
              </span>
              <Award className="h-4 w-4 text-violet-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.courseCertificatesCount > 0 ? data.courseCertificatesCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Cursos concluídos</p>
            </div>
          </Surface>

          {/* 9: Presença Confirmada em Aula */}
          <Surface className="p-3.5 rounded-2xl border-blue-100 dark:border-blue-900/40 bg-gradient-to-br from-blue-50/50 to-white dark:from-blue-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Presenças
              </span>
              <UserCheck className="h-4 w-4 text-blue-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.presenceRecordsCount > 0 ? data.presenceRecordsCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Chamadas registradas</p>
            </div>
          </Surface>

          {/* 10: Materiais de Apoio Baixados */}
          <Surface className="p-3.5 rounded-2xl border-teal-100 dark:border-teal-900/40 bg-gradient-to-br from-teal-50/50 to-white dark:from-teal-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Materiais
              </span>
              <Download className="h-4 w-4 text-teal-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.studyMaterialsDownloadedCount > 0 ? data.studyMaterialsDownloadedCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Apostilas & PDFs</p>
            </div>
          </Surface>

          {/* 11: Avaliações de Cursos (course_reviews) */}
          <Surface className="p-3.5 rounded-2xl border-amber-100 dark:border-amber-900/40 bg-gradient-to-br from-amber-50/50 to-white dark:from-amber-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Avaliações
              </span>
              <Star className="h-4 w-4 text-amber-500" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.courseReviewsCount > 0 ? data.courseReviewsCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Reviews em cursos</p>
            </div>
          </Surface>

          {/* 12: Entregas de Lições Práticas (lesson_submissions) */}
          <Surface className="p-3.5 rounded-2xl border-indigo-100 dark:border-indigo-900/40 bg-gradient-to-br from-indigo-50/50 to-white dark:from-indigo-950/20 dark:to-card flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Submissões
              </span>
              <Sparkles className="h-4 w-4 text-indigo-600" />
            </div>
            <div className="mt-2">
              <span className="text-xl font-black text-foreground block">
                {data.lessonSubmissionsCount > 0 ? data.lessonSubmissionsCount : '0'}
              </span>
              <p className="text-[10px] text-muted-foreground mt-0.5">Tarefas entregues</p>
            </div>
          </Surface>
        </div>
      </div>

      {/* Badges Conquistados Showcase */}
      {data.badges.length > 0 && (
        <Surface className="p-4 rounded-3xl border-violet-100 dark:border-violet-900/40 bg-white/95 dark:bg-card/95">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-black text-foreground flex items-center gap-2">
              <Award className="h-4 w-4 text-violet-600" />
              Badges Conquistados na Jornada
            </h4>
            <span className="text-[10px] text-muted-foreground font-bold">
              {data.badges.length} {data.badges.length === 1 ? 'conquista' : 'conquistas'}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.badges.map((b) => (
              <div
                key={b.id}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-violet-200/70 bg-violet-50/50 dark:bg-violet-950/30 text-xs font-bold text-foreground"
              >
                <span>{b.icon}</span>
                <span>{b.name}</span>
              </div>
            ))}
          </div>
        </Surface>
      )}
    </div>
  )
}
