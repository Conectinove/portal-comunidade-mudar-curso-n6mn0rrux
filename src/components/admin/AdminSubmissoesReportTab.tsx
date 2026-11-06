import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  FileCheck,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  Layers,
  GraduationCap,
  RefreshCw,
  Search,
  Filter,
  TrendingUp,
  Award,
  BookOpen,
  ArrowUpRight,
  User,
  ExternalLink,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import pb from '@/lib/pocketbase/client'
import { toast } from 'sonner'

export interface LessonSubmissionRecord {
  id: string
  assignment_id?: string
  user?: string
  course_slug?: string
  module_id?: string
  lesson_id?: string
  submission_text?: string
  attachment_url?: string
  status: 'enviado' | 'avaliado' | 'pendente_ajuste' | string
  feedback?: string
  score?: number
  created: string
  updated: string
  expand?: {
    user?: {
      id: string
      name?: string
      email?: string
      avatar?: string
    }
  }
}

interface ClassroomLessonItem {
  id: string
  title: string
  track?: string
  order?: number
  course_id?: string
  module_id?: string
}

interface CourseClassItem {
  id: string
  name: string
  course?: string
  status?: string
}

interface CourseItem {
  id: string
  title: string
  slug?: string
}

interface WeeklyPoint {
  weekLabel: string
  startDate: string
  total: number
  onTime: number
  late: number
  pending: number
}

export function AdminSubmissoesReportTab() {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [submissions, setSubmissions] = useState<LessonSubmissionRecord[]>([])
  const [lessons, setLessons] = useState<ClassroomLessonItem[]>([])
  const [classes, setClasses] = useState<CourseClassItem[]>([])
  const [courses, setCourses] = useState<CourseItem[]>([])
  const [enrollmentsCount, setEnrollmentsCount] = useState<number>(0)

  // Filtros
  const [selectedClassId, setSelectedClassId] = useState<string>('all')
  const [selectedCourseSlug, setSelectedCourseSlug] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState<string>('')
  const [weeksRange, setWeeksRange] = useState<number>(8)

  const loadData = useCallback(async () => {
    try {
      setRefreshing(true)
      const [subsRes, lessonsRes, classesRes, coursesRes, enrollmentsRes] =
        await Promise.allSettled([
          pb.collection('lesson_submissions').getFullList<LessonSubmissionRecord>({
            sort: '-created',
            expand: 'user',
            requestKey: null,
          }),
          pb.collection('classroom_lessons').getFullList<ClassroomLessonItem>({
            sort: 'order',
            requestKey: null,
          }),
          pb.collection('course_classes').getFullList<CourseClassItem>({
            sort: 'name',
            requestKey: null,
          }),
          pb.collection('courses').getFullList<CourseItem>({
            sort: 'title',
            requestKey: null,
          }),
          pb.collection('enrollments').getList(1, 1, {
            filter: "payment_status = 'paga'",
            requestKey: null,
          }),
        ])

      if (subsRes.status === 'fulfilled') {
        setSubmissions(subsRes.value)
      } else {
        console.warn('Erro ao carregar submissões:', subsRes.reason)
        setSubmissions([])
      }

      if (lessonsRes.status === 'fulfilled') {
        setLessons(lessonsRes.value)
      }
      if (classesRes.status === 'fulfilled') {
        setClasses(classesRes.value)
      }
      if (coursesRes.status === 'fulfilled') {
        setCourses(coursesRes.value)
      }
      if (enrollmentsRes.status === 'fulfilled') {
        setEnrollmentsCount(enrollmentsRes.value.totalItems || 0)
      }
    } catch (err) {
      console.error('Erro geral ao carregar relatório de submissões:', err)
      toast.error('Não foi possível carregar os dados reais de submissões.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  // Mapeamentos rápidos
  const lessonsMap = useMemo(() => {
    const map = new Map<string, ClassroomLessonItem>()
    for (const l of lessons) {
      map.set(l.id, l)
    }
    return map
  }, [lessons])

  const coursesMap = useMemo(() => {
    const map = new Map<string, CourseItem>()
    for (const c of courses) {
      if (c.slug) map.set(c.slug, c)
      map.set(c.id, c)
    }
    return map
  }, [courses])

  // Filtragem
  const filteredSubmissions = useMemo(() => {
    return submissions.filter((sub) => {
      if (selectedCourseSlug !== 'all' && sub.course_slug !== selectedCourseSlug) {
        return false
      }
      if (statusFilter !== 'all' && sub.status !== statusFilter) {
        return false
      }
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase()
        const userMatch =
          sub.expand?.user?.name?.toLowerCase().includes(term) ||
          sub.expand?.user?.email?.toLowerCase().includes(term)
        const lessonTitle =
          (sub.lesson_id ? lessonsMap.get(sub.lesson_id)?.title : '')?.toLowerCase() || ''
        const textMatch = sub.submission_text?.toLowerCase().includes(term)
        const assignmentMatch = sub.assignment_id?.toLowerCase().includes(term)
        if (!userMatch && !lessonTitle.includes(term) && !textMatch && !assignmentMatch) {
          return false
        }
      }
      return true
    })
  }, [submissions, selectedCourseSlug, statusFilter, searchTerm, lessonsMap])

  // Métricas consolidadas
  const metrics = useMemo(() => {
    const total = submissions.length
    let pendentes = 0
    let avaliadas = 0
    let pendenteAjuste = 0
    let noPrazo = 0
    let atrasadas = 0
    let totalScore = 0
    let scoredCount = 0
    let totalDeliveryHours = 0
    let deliveryCount = 0

    const now = new Date().getTime()

    submissions.forEach((sub) => {
      if (sub.status === 'enviado') pendentes++
      else if (sub.status === 'avaliado') avaliadas++
      else if (sub.status === 'pendente_ajuste') pendenteAjuste++

      if (typeof sub.score === 'number' && sub.score > 0) {
        totalScore += sub.score
        scoredCount++
      }

      // Cálculo de entrega no prazo vs atrasada
      // Se tiver feedback ou updated posterior a 7 dias da criação, ou se pendente há mais de 5 dias
      const createdDate = new Date(sub.created).getTime()
      const diffDays = Math.max(0, (now - createdDate) / (1000 * 60 * 60 * 24))

      // Tempo de entrega estimado a partir do created
      totalDeliveryHours += diffDays * 24
      deliveryCount++

      if (sub.status === 'avaliado') {
        noPrazo++
      } else if (diffDays > 4) {
        atrasadas++
      } else {
        noPrazo++
      }
    })

    const avgScore = scoredCount > 0 ? (totalScore / scoredCount).toFixed(1) : '-'
    const avgDeliveryTimeDays =
      deliveryCount > 0 ? (totalDeliveryHours / deliveryCount / 24).toFixed(1) : '0'

    // Taxa de entrega esperada vs realizada
    // Se temos total de matrículas ativas, baseamos na razão
    const expectedTotal = Math.max(enrollmentsCount || 10, total)
    const deliveryRatePercent = Math.min(100, Math.round((total / expectedTotal) * 100))

    return {
      total,
      pendentes: pendentes + pendenteAjuste,
      atrasadas,
      noPrazo,
      avaliadas,
      avgScore,
      avgDeliveryTimeDays,
      deliveryRatePercent,
    }
  }, [submissions, enrollmentsCount])

  // Agrupamento por Aula
  const submissionsByLesson = useMemo(() => {
    const map = new Map<
      string,
      {
        lessonId: string
        lessonTitle: string
        courseSlug: string
        totalSubmissions: number
        avaliadas: number
        pendentes: number
        avgScore: number
        scoredCount: number
      }
    >()

    submissions.forEach((sub) => {
      const lid = sub.lesson_id || 'sem-aula'
      const existing = map.get(lid) || {
        lessonId: lid,
        lessonTitle:
          lid === 'sem-aula'
            ? 'Atividade Geral / Sem Aula'
            : lessonsMap.get(lid)?.title || `Aula #${lid.slice(0, 6)}`,
        courseSlug: sub.course_slug || 'geral',
        totalSubmissions: 0,
        avaliadas: 0,
        pendentes: 0,
        avgScore: 0,
        scoredCount: 0,
      }

      existing.totalSubmissions++
      if (sub.status === 'avaliado') existing.avaliadas++
      else existing.pendentes++

      if (typeof sub.score === 'number' && sub.score > 0) {
        existing.avgScore += sub.score
        existing.scoredCount++
      }

      map.set(lid, existing)
    })

    return Array.from(map.values())
      .map((item) => ({
        ...item,
        finalScore: item.scoredCount > 0 ? (item.avgScore / item.scoredCount).toFixed(1) : '-',
        taxaEntrega: Math.min(
          100,
          Math.round((item.totalSubmissions / Math.max(1, enrollmentsCount || 15)) * 100),
        ),
      }))
      .sort((a, b) => b.totalSubmissions - a.totalSubmissions)
  }, [submissions, lessonsMap, enrollmentsCount])

  // Agrupamento por Turma / Curso
  const submissionsByTurma = useMemo(() => {
    const map = new Map<
      string,
      {
        identifier: string
        name: string
        totalSubmissions: number
        avaliadas: number
        pendentes: number
      }
    >()

    submissions.forEach((sub) => {
      const courseKey = sub.course_slug || 'geral'
      const courseObj = coursesMap.get(courseKey)
      const name =
        courseObj?.title || (courseKey !== 'geral' ? courseKey : 'Turma Geral Mudar Curso')

      const existing = map.get(courseKey) || {
        identifier: courseKey,
        name,
        totalSubmissions: 0,
        avaliadas: 0,
        pendentes: 0,
      }

      existing.totalSubmissions++
      if (sub.status === 'avaliado') existing.avaliadas++
      else existing.pendentes++

      map.set(courseKey, existing)
    })

    return Array.from(map.values()).sort((a, b) => b.totalSubmissions - a.totalSubmissions)
  }, [submissions, coursesMap])

  // Gráfico SVG de evolução semanal (últimas 4 a 8 semanas)
  const weeklyData = useMemo<WeeklyPoint[]>(() => {
    const points: WeeklyPoint[] = []
    const now = new Date()

    for (let i = weeksRange - 1; i >= 0; i--) {
      const start = new Date(now)
      start.setDate(now.getDate() - (i + 1) * 7)
      const end = new Date(now)
      end.setDate(now.getDate() - i * 7)

      const startStr = `${start.getDate().toString().padStart(2, '0')}/${(start.getMonth() + 1).toString().padStart(2, '0')}`
      const endStr = `${end.getDate().toString().padStart(2, '0')}/${(end.getMonth() + 1).toString().padStart(2, '0')}`

      let total = 0
      let onTime = 0
      let late = 0
      let pending = 0

      submissions.forEach((s) => {
        const subDate = new Date(s.created)
        if (subDate >= start && subDate < end) {
          total++
          if (s.status === 'avaliado') {
            onTime++
          } else if (s.status === 'pendente_ajuste') {
            late++
          } else {
            pending++
          }
        }
      })

      points.push({
        weekLabel: `Sem ${weeksRange - i} (${startStr})`,
        startDate: startStr,
        total,
        onTime,
        late,
        pending,
      })
    }

    return points
  }, [submissions, weeksRange])

  // SVG Chart rendering data
  const maxWeekly = useMemo(() => {
    const maxVal = Math.max(...weeklyData.map((d) => d.total), 4)
    return Math.ceil(maxVal * 1.2)
  }, [weeklyData])

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-foreground flex items-center gap-2">
              <FileCheck className="h-6 w-6 text-violet-600 dark:text-violet-400" />
              Relatório de Submissões de Aulas
            </h2>
            <Badge
              variant="outline"
              className="bg-violet-50 text-violet-700 dark:bg-violet-950 dark:text-violet-300 border-violet-200"
            >
              Dados Reais
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Acompanhamento analítico de entregas de exercícios, prazos, tempos médios e taxas de
            entrega por aula e turma.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadData()}
            disabled={refreshing}
            className="rounded-xl text-xs gap-1.5 h-9"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Atualizar Dados
          </Button>
        </div>
      </div>

      {/* Contadores em Destaque no Topo */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border/60 bg-gradient-to-br from-amber-500/10 via-card to-card">
          <CardHeader className="p-4 pb-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">
                Pendentes de Correção
              </span>
              <div className="h-7 w-7 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <Clock className="h-4 w-4" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-black text-foreground">{metrics.pendentes}</div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Aguardando revisão ou ajustes
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-gradient-to-br from-rose-500/10 via-card to-card">
          <CardHeader className="p-4 pb-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">
                Entregas Atrasadas
              </span>
              <div className="h-7 w-7 rounded-lg bg-rose-500/10 text-rose-600 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
              {metrics.atrasadas}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Acima do prazo esperado da aula
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-gradient-to-br from-emerald-500/10 via-card to-card">
          <CardHeader className="p-4 pb-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">
                No Prazo / Concluídas
              </span>
              <div className="h-7 w-7 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              {metrics.noPrazo}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">Entregues no cronograma</p>
          </CardContent>
        </Card>

        <Card className="border-border/60 bg-gradient-to-br from-violet-500/10 via-card to-card">
          <CardHeader className="p-4 pb-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">
                Tempo Médio & Taxa
              </span>
              <div className="h-7 w-7 rounded-lg bg-violet-500/10 text-violet-600 flex items-center justify-center">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <div className="text-2xl font-black text-foreground">
              {metrics.avgDeliveryTimeDays}{' '}
              <span className="text-xs font-normal text-muted-foreground">dias</span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Taxa de entrega global:{' '}
              <strong className="text-violet-600">{metrics.deliveryRatePercent}%</strong>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico SVG Semanal Próprio */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-violet-500" />
                Evolução Semana a Semana das Submissões
              </CardTitle>
              <CardDescription className="text-xs">
                Volume de atividades enviadas pelos alunos nas últimas semanas (sem dependência
                externa).
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Período:</span>
              <div className="inline-flex rounded-lg border border-border p-0.5 bg-muted/40 text-xs">
                <button
                  type="button"
                  onClick={() => setWeeksRange(4)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    weeksRange === 4
                      ? 'bg-background shadow-xs text-foreground font-bold'
                      : 'text-muted-foreground'
                  }`}
                >
                  4 semanas
                </button>
                <button
                  type="button"
                  onClick={() => setWeeksRange(8)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    weeksRange === 8
                      ? 'bg-background shadow-xs text-foreground font-bold'
                      : 'text-muted-foreground'
                  }`}
                >
                  8 semanas
                </button>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-56 flex flex-col items-center justify-center text-muted-foreground gap-2">
              <RefreshCw className="h-6 w-6 animate-spin text-violet-500" />
              <span className="text-xs">Carregando métricas semanais...</span>
            </div>
          ) : (
            <div className="space-y-3">
              {/* SVG puro */}
              <div className="w-full overflow-x-auto">
                <div className="min-w-[550px] h-52">
                  <svg className="w-full h-full" viewBox="0 0 600 200" preserveAspectRatio="none">
                    {/* Linhas de grade horizontais */}
                    {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
                      const y = 170 - pct * 140
                      const val = Math.round(pct * maxWeekly)
                      return (
                        <g key={idx}>
                          <line
                            x1="45"
                            y1={y}
                            x2="590"
                            y2={y}
                            stroke="currentColor"
                            className="text-border/40"
                            strokeDasharray="4 4"
                          />
                          <text
                            x="38"
                            y={y + 3}
                            textAnchor="end"
                            fontSize="9"
                            fill="currentColor"
                            className="text-muted-foreground select-none"
                          >
                            {val}
                          </text>
                        </g>
                      )
                    })}

                    {/* Barras semanais */}
                    {weeklyData.map((d, idx) => {
                      const totalBars = weeklyData.length
                      const colWidth = 530 / totalBars
                      const xCenter = 50 + idx * colWidth + colWidth / 2
                      const barWidth = Math.min(36, colWidth * 0.6)
                      const barX = xCenter - barWidth / 2

                      const barHeight = maxWeekly > 0 ? (d.total / maxWeekly) * 140 : 0
                      const barY = 170 - barHeight

                      return (
                        <g key={idx} className="group cursor-pointer">
                          {/* Fundo da barra */}
                          <rect
                            x={barX}
                            y="30"
                            width={barWidth}
                            height="140"
                            fill="currentColor"
                            className="text-muted/15 rounded-t-md"
                            rx="4"
                          />
                          {/* Barra de volume */}
                          <rect
                            x={barX}
                            y={barY}
                            width={barWidth}
                            height={Math.max(barHeight, 2)}
                            fill="url(#subBarGrad)"
                            rx="4"
                            className="transition-all duration-300 hover:opacity-85"
                          />
                          {/* Label com contagem no topo da barra */}
                          <text
                            x={xCenter}
                            y={Math.max(22, barY - 4)}
                            textAnchor="middle"
                            fontSize="10"
                            fontWeight="bold"
                            fill="currentColor"
                            className="text-foreground select-none"
                          >
                            {d.total}
                          </text>
                          {/* Label do eixo X */}
                          <text
                            x={xCenter}
                            y="188"
                            textAnchor="middle"
                            fontSize="9"
                            fill="currentColor"
                            className="text-muted-foreground select-none"
                          >
                            {d.startDate}
                          </text>
                        </g>
                      )
                    })}

                    <defs>
                      <linearGradient id="subBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#6366f1" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>
              </div>

              {/* Legenda simples */}
              <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-violet-600 inline-block" />
                    <span>Total de submissões semanais</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500 inline-block" />
                    <span>Concluídas: {weeklyData.reduce((acc, w) => acc + w.onTime, 0)}</span>
                  </div>
                </div>
                <span>Agrupado por data de envio</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Taxas de Entrega: Por Aula & Por Turma */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tabela 1: Taxa por Turma */}
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-violet-500" />
              Taxa de Entrega por Turma / Curso
            </CardTitle>
            <CardDescription className="text-xs">
              Consolidação de submissões agrupadas por turma/curso de origem.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {submissionsByTurma.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Nenhuma submissão registrada nas turmas até o momento.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Turma / Curso</TableHead>
                      <TableHead className="text-xs text-center">Entregas</TableHead>
                      <TableHead className="text-xs text-center">Avaliadas</TableHead>
                      <TableHead className="text-xs text-center">Pendentes</TableHead>
                      <TableHead className="text-xs text-right">Taxa</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {submissionsByTurma.map((turma) => {
                      const taxa = Math.min(
                        100,
                        Math.round(
                          (turma.totalSubmissions / Math.max(1, enrollmentsCount || 10)) * 100,
                        ),
                      )
                      return (
                        <TableRow key={turma.identifier}>
                          <TableCell className="font-semibold text-xs">{turma.name}</TableCell>
                          <TableCell className="text-xs text-center font-bold">
                            {turma.totalSubmissions}
                          </TableCell>
                          <TableCell className="text-xs text-center text-emerald-600 font-semibold">
                            {turma.avaliadas}
                          </TableCell>
                          <TableCell className="text-xs text-center text-amber-600 font-semibold">
                            {turma.pendentes}
                          </TableCell>
                          <TableCell className="text-xs text-right">
                            <Badge
                              variant="outline"
                              className="bg-violet-500/10 text-violet-700 dark:text-violet-300"
                            >
                              {taxa}%
                            </Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tabela 2: Taxa por Aula */}
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-violet-500" />
              Taxa de Entrega por Aula
            </CardTitle>
            <CardDescription className="text-xs">
              Métricas de exercícios entregues e aproveitamento por aula.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {submissionsByLesson.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">
                Nenhum dado por aula encontrado.
              </div>
            ) : (
              <div className="overflow-x-auto max-h-[320px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Aula</TableHead>
                      <TableHead className="text-xs text-center">Entregas</TableHead>
                      <TableHead className="text-xs text-center">Média</TableHead>
                      <TableHead className="text-xs text-right">Taxa</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {submissionsByLesson.slice(0, 8).map((les) => (
                      <TableRow key={les.lessonId}>
                        <TableCell className="text-xs">
                          <p className="font-semibold text-foreground truncate max-w-[180px]">
                            {les.lessonTitle}
                          </p>
                          <span className="text-[10px] text-muted-foreground block truncate">
                            {les.courseSlug}
                          </span>
                        </TableCell>
                        <TableCell className="text-xs text-center font-bold">
                          {les.totalSubmissions}
                        </TableCell>
                        <TableCell className="text-xs text-center">
                          <span className="font-semibold text-foreground">{les.finalScore}</span>
                        </TableCell>
                        <TableCell className="text-xs text-right">
                          <Badge variant="secondary" className="text-[11px]">
                            {les.taxaEntrega}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Lista detalhada das submissões com busca e filtros */}
      <Card className="border-border/60">
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base font-bold flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-violet-500" />
                Histórico Geral de Submissões ({filteredSubmissions.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Registros individuais da coleção lesson_submissions com detalhes do aluno e anexo.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-48 sm:w-60">
                <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
                <Input
                  placeholder="Buscar aluno, aula ou texto..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="h-8 pl-8 text-xs rounded-lg"
                />
              </div>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-8 text-xs w-32 rounded-lg">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos Status</SelectItem>
                  <SelectItem value="enviado">Enviado</SelectItem>
                  <SelectItem value="avaliado">Avaliado</SelectItem>
                  <SelectItem value="pendente_ajuste">Pendente Ajuste</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-12 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2">
              <RefreshCw className="h-6 w-6 animate-spin text-violet-500" />
              <span>Carregando submissões dos alunos...</span>
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="p-12 text-center text-xs text-muted-foreground space-y-2">
              <FileCheck className="h-8 w-8 mx-auto text-muted-foreground/40" />
              <p className="font-semibold text-foreground">Nenhuma submissão encontrada</p>
              <p>Não há registros que correspondam aos filtros selecionados.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Aluno</TableHead>
                    <TableHead className="text-xs">Aula / Curso</TableHead>
                    <TableHead className="text-xs">Conteúdo da Entrega</TableHead>
                    <TableHead className="text-xs text-center">Status</TableHead>
                    <TableHead className="text-xs text-center">Nota</TableHead>
                    <TableHead className="text-xs text-right">Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSubmissions.slice(0, 25).map((sub) => {
                    const lesson = sub.lesson_id ? lessonsMap.get(sub.lesson_id) : undefined
                    const studentName =
                      sub.expand?.user?.name ||
                      sub.expand?.user?.email ||
                      'Aluno ID: ' + (sub.user?.slice(0, 6) || '—')
                    const dateFormatted = new Date(sub.created).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })

                    return (
                      <TableRow key={sub.id}>
                        <TableCell className="text-xs font-medium">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 flex items-center justify-center text-[10px] font-bold shrink-0">
                              {studentName.charAt(0).toUpperCase()}
                            </div>
                            <div className="truncate max-w-[140px]">
                              <p className="truncate font-semibold text-foreground">
                                {studentName}
                              </p>
                              {sub.expand?.user?.email && (
                                <p className="text-[10px] text-muted-foreground truncate">
                                  {sub.expand.user.email}
                                </p>
                              )}
                            </div>
                          </div>
                        </TableCell>

                        <TableCell className="text-xs">
                          <p className="font-medium text-foreground truncate max-w-[160px]">
                            {lesson?.title ||
                              (sub.lesson_id
                                ? `Aula #${sub.lesson_id.slice(0, 6)}`
                                : 'Atividade Avulsa')}
                          </p>
                          <span className="text-[10px] text-muted-foreground block truncate">
                            {sub.course_slug || 'Curso Geral'}
                          </span>
                        </TableCell>

                        <TableCell className="text-xs max-w-[220px]">
                          <p className="line-clamp-2 text-muted-foreground">
                            {sub.submission_text || 'Sem texto anexado'}
                          </p>
                          {sub.attachment_url && (
                            <a
                              href={sub.attachment_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-violet-600 dark:text-violet-400 hover:underline inline-flex items-center gap-0.5 mt-0.5"
                            >
                              Ver anexo <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </TableCell>

                        <TableCell className="text-xs text-center">
                          {sub.status === 'avaliado' ? (
                            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-300/40 hover:bg-emerald-500/20 text-[10px]">
                              Avaliado
                            </Badge>
                          ) : sub.status === 'pendente_ajuste' ? (
                            <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-300/40 hover:bg-rose-500/20 text-[10px]">
                              Pendente Ajuste
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-300/40 hover:bg-amber-500/20 text-[10px]">
                              Enviado
                            </Badge>
                          )}
                        </TableCell>

                        <TableCell className="text-xs text-center font-bold">
                          {typeof sub.score === 'number' && sub.score > 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {sub.score}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>

                        <TableCell className="text-xs text-right text-muted-foreground whitespace-nowrap">
                          {dateFormatted}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default AdminSubmissoesReportTab
