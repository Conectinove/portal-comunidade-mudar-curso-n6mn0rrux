import React, { useState, useEffect, useMemo } from 'react'
import {
  Users,
  Calendar,
  Download,
  Filter,
  RefreshCw,
  TrendingUp,
  Award,
  Layers,
  Sparkles,
  BarChart3,
  HelpCircle,
  Clock,
  ShieldCheck,
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { pb } from '@/lib/pocketbase/client'
import { toast } from 'sonner'

export interface CohortCell {
  monthIndex: number // 0 = M0, 1 = M1, ...
  activeCount: number
  retentionPercent: number
  isFutureOrEmpty: boolean
}

export interface CohortRow {
  cohortKey: string // "2026-09"
  cohortLabel: string // "Set/2026"
  cohortSize: number
  cells: CohortCell[] // 12 items: M0 to M11
  trackBreakdown?: Record<string, number>
}

export interface CohortReportStats {
  totalCohorts: number
  totalUsersTracked: number
  aggregateM1Retention: number
  aggregateM2Retention: number
  aggregateM3Retention: number
  bestCohort: { label: string; m1Percent: number } | null
}

const MONTH_NAMES_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
]

function formatCohortLabel(year: number, month: number): string {
  return `${MONTH_NAMES_PT[month]}/${year}`
}

export function AdminCohortReportTab() {
  const [loading, setLoading] = useState(true)
  const [cohortRows, setCohortRows] = useState<CohortRow[]>([])
  const [availableTracks, setAvailableTracks] = useState<string[]>([])
  const [selectedTrack, setSelectedTrack] = useState<string>('all')
  const [activityMode, setActivityMode] = useState<'all' | 'lessons' | 'posts' | 'xp'>('all')

  const loadCohortData = async () => {
    setLoading(true)
    try {
      // 1. Carregar todos os usuários (criados = mês da coorte)
      const allUsers = await pb.collection('users').getFullList({
        sort: 'created',
        fields: 'id,created,name,email,role,disabled',
      })

      // 2. Carregar registros de atividade real do backend
      // - lesson_progress
      const progressRecords = await pb
        .collection('lesson_progress')
        .getFullList({
          sort: 'created',
          fields: 'id,user,created,status',
        })
        .catch(() => [])

      // - posts
      const postsRecords = await pb
        .collection('posts')
        .getFullList({
          sort: 'created',
          fields: 'id,author,created',
        })
        .catch(() => [])

      // - xp_history
      const xpRecords = await pb
        .collection('xp_history')
        .getFullList({
          sort: 'created',
          fields: 'id,user,created,amount',
        })
        .catch(() => [])

      // - student_journey_events
      const journeyRecords = await pb
        .collection('student_journey_events')
        .getFullList({
          sort: 'created',
          fields: 'id,person_id,created,course_id',
        })
        .catch(() => [])

      // - enrollments para cruzamento de trilha/curso
      const enrollments = await pb
        .collection('enrollments')
        .getFullList({
          sort: 'created',
          fields: 'id,student,course,product_slug',
        })
        .catch(() => [])

      // Mapear cursos conhecidos
      const courses = await pb
        .collection('courses')
        .getFullList({
          fields: 'id,title,slug',
        })
        .catch(() => [])
      const courseMap = new Map<string, string>()
      courses.forEach((c) => {
        courseMap.set(c.id, c.title)
      })

      // Mapear usuário -> cursos/trilhas associadas
      const userTrackMap = new Map<string, Set<string>>()
      enrollments.forEach((en) => {
        const studentId = en.student
        if (!studentId) return
        const courseName = courseMap.get(en.course) || en.product_slug || 'Geral'
        if (!userTrackMap.has(studentId)) {
          userTrackMap.set(studentId, new Set())
        }
        userTrackMap.get(studentId)!.add(courseName)
      })

      const foundTracks = new Set<string>()
      userTrackMap.forEach((tracks) => {
        tracks.forEach((t) => foundTracks.add(t))
      })
      // Trilha padrão 'Geral' se vazio
      if (foundTracks.size === 0) {
        foundTracks.add('Geral')
      }
      setAvailableTracks(Array.from(foundTracks))

      // Extrair todas as atividades com timestamp por usuário
      // userActivityMonths: Map<userId, Set<"YYYY-MM">>
      const userActivityMonths = new Map<string, Set<string>>()

      const registerUserMonth = (userId: string | undefined, dateStr: string | undefined) => {
        if (!userId || !dateStr) return
        const d = new Date(dateStr)
        if (isNaN(d.getTime())) return
        const y = d.getFullYear()
        const m = d.getMonth()
        const ymKey = `${y}-${String(m + 1).padStart(2, '0')}`

        if (!userActivityMonths.has(userId)) {
          userActivityMonths.set(userId, new Set())
        }
        userActivityMonths.get(userId)!.add(ymKey)
      }

      // Adicionar progressos
      if (activityMode === 'all' || activityMode === 'lessons') {
        progressRecords.forEach((pr) => registerUserMonth(pr.user, pr.created))
      }

      // Adicionar posts
      if (activityMode === 'all' || activityMode === 'posts') {
        postsRecords.forEach((p) => registerUserMonth(p.author, p.created))
      }

      // Adicionar xp_history
      if (activityMode === 'all' || activityMode === 'xp') {
        xpRecords.forEach((x) => registerUserMonth(x.user, x.created))
      }

      // Adicionar eventos de jornada
      if (activityMode === 'all') {
        journeyRecords.forEach((j) => registerUserMonth(j.person_id, j.created))
      }

      // Agrupar usuários por mês de criação (coorte)
      // Cohort Map: key "YYYY-MM" -> { year, month, users: UserRecord[] }
      const cohortMap = new Map<
        string,
        {
          year: number
          month: number
          users: typeof allUsers
        }
      >()

      const now = new Date()
      const currentYear = now.getFullYear()
      const currentMonth = now.getMonth()

      allUsers.forEach((u) => {
        if (!u.created) return
        const d = new Date(u.created)
        if (isNaN(d.getTime())) return
        const y = d.getFullYear()
        const m = d.getMonth()
        const key = `${y}-${String(m + 1).padStart(2, '0')}`

        if (!cohortMap.has(key)) {
          cohortMap.set(key, { year: y, month: m, users: [] })
        }
        cohortMap.get(key)!.users.push(u)
      })

      // Ordenar coortes por data (crescente)
      const sortedCohortKeys = Array.from(cohortMap.keys()).sort()

      // Construir as linhas de coorte (M0 a M11)
      const rows: CohortRow[] = []

      for (const key of sortedCohortKeys) {
        const info = cohortMap.get(key)!
        const { year, month, users } = info

        // Filtrar por trilha se selecionada
        const cohortUsers = users.filter((u) => {
          if (selectedTrack === 'all') return true
          const tracks = userTrackMap.get(u.id)
          return tracks?.has(selectedTrack)
        })

        const cohortSize = cohortUsers.length
        if (cohortSize === 0) continue

        const cells: CohortCell[] = []

        // 12 meses: M0 até M11
        for (let mOffset = 0; mOffset < 12; mOffset++) {
          // Data do mês de referência do offset
          const targetDate = new Date(year, month + mOffset, 1)
          const targetY = targetDate.getFullYear()
          const targetM = targetDate.getMonth()
          const targetKey = `${targetY}-${String(targetM + 1).padStart(2, '0')}`

          // Se targetDate está no futuro em relação ao mês atual
          const isFuture =
            targetY > currentYear || (targetY === currentYear && targetM > currentMonth)

          if (isFuture) {
            cells.push({
              monthIndex: mOffset,
              activeCount: 0,
              retentionPercent: 0,
              isFutureOrEmpty: true,
            })
            continue
          }

          if (mOffset === 0) {
            // No M0, por definição todos os usuários cadastrados naquele mês estavam ativos na criação (100%)
            cells.push({
              monthIndex: 0,
              activeCount: cohortSize,
              retentionPercent: 100,
              isFutureOrEmpty: false,
            })
            continue
          }

          // Para M1..M11: quantos usuários da coorte tiveram atividade no mês alvo?
          let activeCount = 0
          for (const u of cohortUsers) {
            const monthsActive = userActivityMonths.get(u.id)
            if (monthsActive && monthsActive.has(targetKey)) {
              activeCount++
            }
          }

          const retentionPercent = Math.round((activeCount / cohortSize) * 100)
          cells.push({
            monthIndex: mOffset,
            activeCount,
            retentionPercent,
            isFutureOrEmpty: false,
          })
        }

        rows.push({
          cohortKey: key,
          cohortLabel: formatCohortLabel(year, month),
          cohortSize,
          cells,
        })
      }

      setCohortRows(rows)
    } catch (err) {
      console.error('Erro ao compilar coorte:', err)
      toast.error('Erro ao compilar dados do relatório de coorte.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadCohortData()
  }, [selectedTrack, activityMode])

  // KPIs Agregados
  const stats: CohortReportStats = useMemo(() => {
    if (cohortRows.length === 0) {
      return {
        totalCohorts: 0,
        totalUsersTracked: 0,
        aggregateM1Retention: 0,
        aggregateM2Retention: 0,
        aggregateM3Retention: 0,
        bestCohort: null,
      }
    }

    let totalUsers = 0
    let m1EligibleUsers = 0
    let m1ActiveUsers = 0
    let m2EligibleUsers = 0
    let m2ActiveUsers = 0
    let m3EligibleUsers = 0
    let m3ActiveUsers = 0

    let bestCohort: { label: string; m1Percent: number } | null = null

    cohortRows.forEach((row) => {
      totalUsers += row.cohortSize

      // M1
      const cellM1 = row.cells[1]
      if (cellM1 && !cellM1.isFutureOrEmpty) {
        m1EligibleUsers += row.cohortSize
        m1ActiveUsers += cellM1.activeCount

        if (!bestCohort || cellM1.retentionPercent > bestCohort.m1Percent) {
          bestCohort = {
            label: row.cohortLabel,
            m1Percent: cellM1.retentionPercent,
          }
        }
      }

      // M2
      const cellM2 = row.cells[2]
      if (cellM2 && !cellM2.isFutureOrEmpty) {
        m2EligibleUsers += row.cohortSize
        m2ActiveUsers += cellM2.activeCount
      }

      // M3
      const cellM3 = row.cells[3]
      if (cellM3 && !cellM3.isFutureOrEmpty) {
        m3EligibleUsers += row.cohortSize
        m3ActiveUsers += cellM3.activeCount
      }
    })

    const aggregateM1Retention =
      m1EligibleUsers > 0 ? Math.round((m1ActiveUsers / m1EligibleUsers) * 100) : 0
    const aggregateM2Retention =
      m2EligibleUsers > 0 ? Math.round((m2ActiveUsers / m2EligibleUsers) * 100) : 0
    const aggregateM3Retention =
      m3EligibleUsers > 0 ? Math.round((m3ActiveUsers / m3EligibleUsers) * 100) : 0

    return {
      totalCohorts: cohortRows.length,
      totalUsersTracked: totalUsers,
      aggregateM1Retention,
      aggregateM2Retention,
      aggregateM3Retention,
      bestCohort,
    }
  }, [cohortRows])

  // Função para cor de calor violeta por intensidade (claro -> escuro)
  const getHeatmapColorStyle = (percent: number, isFutureOrEmpty: boolean) => {
    if (isFutureOrEmpty) {
      return {
        className: 'bg-muted/30 text-muted-foreground/40 border border-transparent',
        label: '-',
      }
    }

    if (percent === 100) {
      return {
        className:
          'bg-violet-600 text-white font-black shadow-xs border border-violet-700 dark:bg-violet-600 dark:text-white',
        label: '100%',
      }
    }
    if (percent >= 75) {
      return {
        className:
          'bg-violet-500 text-white font-extrabold border border-violet-600 dark:bg-violet-600/90 dark:text-white',
        label: `${percent}%`,
      }
    }
    if (percent >= 50) {
      return {
        className:
          'bg-violet-400 text-purple-950 font-bold border border-violet-500/40 dark:bg-violet-700/80 dark:text-violet-100',
        label: `${percent}%`,
      }
    }
    if (percent >= 25) {
      return {
        className:
          'bg-violet-200 text-violet-900 font-bold border border-violet-300 dark:bg-violet-800/60 dark:text-violet-200',
        label: `${percent}%`,
      }
    }
    if (percent > 0) {
      return {
        className:
          'bg-violet-100/90 text-violet-800 font-semibold border border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-900',
        label: `${percent}%`,
      }
    }

    return {
      className:
        'bg-slate-50 text-slate-400 font-medium border border-slate-100 dark:bg-slate-900/40 dark:text-slate-500 dark:border-slate-800/50',
      label: '0%',
    }
  }

  // Exportar matriz como CSV
  const handleExportCsv = () => {
    if (cohortRows.length === 0) {
      toast.error('Nenhum dado de coorte para exportar.')
      return
    }

    const headers = [
      'Mês de Cadastro (Coorte)',
      'Tamanho da Coorte',
      ...Array.from({ length: 12 }, (_, i) => `M${i}`),
    ]

    const rows = cohortRows.map((row) => {
      const cellValues = row.cells.map((cell) =>
        cell.isFutureOrEmpty ? 'N/A' : `${cell.retentionPercent}% (${cell.activeCount})`,
      )
      return [`"${row.cohortLabel}"`, row.cohortSize, ...cellValues]
    })

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `relatorio_coorte_mudarcurso_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)

    toast.success('Relatório de coorte exportado em CSV com sucesso!')
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/60 pb-4">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-indigo-600 text-white shadow-sm">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-foreground">
                Relatório de Retenção por Coorte
              </h2>
              <Badge className="bg-amber-400 text-purple-950 font-black text-[10px] uppercase">
                Exclusivo Admin Master
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Análise longitudinal de retenção: usuários agrupados pelo mês de cadastro e o % ativo
              nos meses subsequentes (M0 a M11).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filtro por Trilha/Curso */}
          {availableTracks.length > 0 && (
            <Select value={selectedTrack} onValueChange={setSelectedTrack}>
              <SelectTrigger className="h-9 w-[180px] rounded-xl text-xs font-bold border-border/80">
                <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Todas as Trilhas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as Trilhas/Cursos</SelectItem>
                {availableTracks.map((trk) => (
                  <SelectItem key={trk} value={trk}>
                    {trk}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Filtro por Tipo de Atividade */}
          <Select
            value={activityMode}
            onValueChange={(v) => setActivityMode(v as 'all' | 'lessons' | 'posts' | 'xp')}
          >
            <SelectTrigger className="h-9 w-[160px] rounded-xl text-xs font-bold border-border/80">
              <Layers className="h-3.5 w-3.5 mr-1.5 text-violet-600" />
              <SelectValue placeholder="Tipo de Atividade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toda Atividade</SelectItem>
              <SelectItem value="lessons">Aulas Assistidas</SelectItem>
              <SelectItem value="posts">Posts & Comunidade</SelectItem>
              <SelectItem value="xp">Pontos XP Conquistados</SelectItem>
            </SelectContent>
          </Select>

          {/* Botão Exportar CSV */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={loading || cohortRows.length === 0}
            className="rounded-xl text-xs font-bold gap-1.5 h-9"
          >
            <Download className="h-3.5 w-3.5 text-muted-foreground" />
            Exportar CSV
          </Button>

          {/* Recarregar */}
          <Button
            variant="ghost"
            size="sm"
            onClick={loadCohortData}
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
            Compilando histórico longitudinal de coortes e retenção mensal...
          </p>
        </Card>
      ) : cohortRows.length === 0 ? (
        <Card className="p-12 text-center space-y-3 bg-card border-border/70">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="text-base font-black text-foreground">
            Ainda não há dados suficientes para o relatório de coorte
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            Assim que novos alunos se cadastrarem e completarem atividades nos meses subsequentes, a
            matriz de retenção M0–M11 será construída automaticamente.
          </p>
        </Card>
      ) : (
        <>
          {/* 1. KPIS PRINCIPAIS */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Total de Coortes
                </span>
                <Calendar className="h-4 w-4 text-violet-600" />
              </div>
              <div className="text-2xl font-black text-foreground">{stats.totalCohorts}</div>
              <p className="text-[10px] text-muted-foreground font-medium">Meses acompanhados</p>
            </Card>

            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Usuários Rastreados
                </span>
                <Users className="h-4 w-4 text-purple-600" />
              </div>
              <div className="text-2xl font-black text-foreground">{stats.totalUsersTracked}</div>
              <p className="text-[10px] text-purple-600 font-bold">Total cadastrados</p>
            </Card>

            <Card className="p-4 rounded-2xl border-violet-200 dark:border-violet-900 bg-violet-50/50 dark:bg-violet-950/20 shadow-xs space-y-1">
              <div className="flex items-center justify-between text-violet-700 dark:text-violet-300">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Retenção M1 Agregada
                </span>
                <TrendingUp className="h-4 w-4 text-violet-600" />
              </div>
              <div className="text-2xl font-black text-violet-700 dark:text-violet-300">
                {stats.aggregateM1Retention}%
              </div>
              <p className="text-[10px] text-violet-600 dark:text-violet-400 font-bold">
                Mês seguinte ao cadastro
              </p>
            </Card>

            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Retenção M2 Agregada
                </span>
                <Clock className="h-4 w-4 text-indigo-500" />
              </div>
              <div className="text-2xl font-black text-foreground">
                {stats.aggregateM2Retention}%
              </div>
              <p className="text-[10px] text-muted-foreground font-medium">60 dias após cadastro</p>
            </Card>

            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Retenção M3 Agregada
                </span>
                <Sparkles className="h-4 w-4 text-pink-500" />
              </div>
              <div className="text-2xl font-black text-foreground">
                {stats.aggregateM3Retention}%
              </div>
              <p className="text-[10px] text-muted-foreground font-medium">90 dias após cadastro</p>
            </Card>

            <Card className="p-4 rounded-2xl border-border/80 shadow-xs space-y-1 bg-card">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Melhor Coorte (M1)
                </span>
                <Award className="h-4 w-4 text-amber-500" />
              </div>
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
                {stats.bestCohort ? `${stats.bestCohort.m1Percent}%` : 'N/A'}
              </div>
              <p className="text-[10px] text-muted-foreground font-medium truncate">
                {stats.bestCohort?.label || 'Sem dados'}
              </p>
            </Card>
          </div>

          {/* 2. LEGENDA DO GRADIENTE DE INTENSIDADE VIOLETA */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-muted/40 border border-border/60 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-violet-600" />
              <span className="font-bold text-foreground">
                Legenda de Retenção (Gradiente Violeta Oficial):
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                <span className="h-3 w-3 rounded-md bg-violet-600 border border-violet-700" />
                100%
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                <span className="h-3 w-3 rounded-md bg-violet-500 border border-violet-600" />
                75%–99%
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                <span className="h-3 w-3 rounded-md bg-violet-400 border border-violet-500/40" />
                50%–74%
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                <span className="h-3 w-3 rounded-md bg-violet-200 border border-violet-300" />
                25%–49%
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                <span className="h-3 w-3 rounded-md bg-violet-100 border border-violet-200" />
                1%–24%
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                <span className="h-3 w-3 rounded-md bg-slate-50 border border-slate-200 dark:bg-slate-900" />
                0%
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                <span className="h-3 w-3 rounded-md bg-muted/30 border border-border/50" />-
                (Futuro)
              </span>
            </div>
          </div>

          {/* 3. MATRIZ DE COORTE COM ROLAGEM HORIZONTAL RESPONSIVA (M0 A M11) */}
          <Card className="p-5 rounded-2xl border-border/80 shadow-xs bg-card space-y-4 overflow-hidden">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-violet-600" />
                <h3 className="text-sm font-extrabold text-foreground">
                  Matriz Longitudinal de Retenção (M0 a M11)
                </h3>
              </div>
              <span className="text-[11px] text-muted-foreground font-medium">
                Atividade aferida em: aulas assistidas, publicações no feed, eventos de jornada e XP
              </span>
            </div>

            <div className="overflow-x-auto pb-2">
              <TooltipProvider delayDuration={150}>
                <table className="w-full text-left border-collapse min-w-[850px]">
                  <thead>
                    <tr className="border-b border-border/80 text-[11px] font-black uppercase text-muted-foreground">
                      <th className="py-2.5 px-3 min-w-[130px]">Coorte</th>
                      <th className="py-2.5 px-3 text-center min-w-[80px]">Usuários</th>
                      {Array.from({ length: 12 }, (_, i) => (
                        <th key={i} className="py-2.5 px-2 text-center min-w-[55px]">
                          M{i}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {cohortRows.map((row) => (
                      <tr key={row.cohortKey} className="hover:bg-muted/20 transition-colors">
                        {/* Nome da Coorte */}
                        <td className="py-2.5 px-3">
                          <div className="font-extrabold text-xs text-foreground">
                            {row.cohortLabel}
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            {row.cohortKey}
                          </span>
                        </td>

                        {/* Tamanho da Coorte */}
                        <td className="py-2.5 px-3 text-center">
                          <Badge
                            variant="secondary"
                            className="font-black text-xs px-2.5 py-0.5 rounded-lg"
                          >
                            {row.cohortSize}
                          </Badge>
                        </td>

                        {/* Células M0 a M11 */}
                        {row.cells.map((cell) => {
                          const styleInfo = getHeatmapColorStyle(
                            cell.retentionPercent,
                            cell.isFutureOrEmpty,
                          )
                          return (
                            <td key={cell.monthIndex} className="py-1.5 px-1 text-center">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <div
                                    className={`mx-auto h-8 w-11 rounded-lg flex items-center justify-center text-xs transition-transform hover:scale-105 cursor-default ${styleInfo.className}`}
                                  >
                                    {styleInfo.label}
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent className="text-xs space-y-1">
                                  <p className="font-bold">
                                    Coorte {row.cohortLabel} • Mês M{cell.monthIndex}
                                  </p>
                                  {cell.isFutureOrEmpty ? (
                                    <p className="text-muted-foreground">
                                      Mês futuro ou sem histórico
                                    </p>
                                  ) : (
                                    <>
                                      <p>
                                        Retenção: <strong>{cell.retentionPercent}%</strong>
                                      </p>
                                      <p className="text-muted-foreground text-[10px]">
                                        {cell.activeCount} de {row.cohortSize} usuários ativos
                                      </p>
                                    </>
                                  )}
                                </TooltipContent>
                              </Tooltip>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TooltipProvider>
            </div>
          </Card>

          {/* 4. GUIA INTERPRETATIVO / INSIGHTS PEDAGÓGICOS */}
          <Card className="p-5 rounded-2xl border-border/80 shadow-xs bg-card space-y-3">
            <div className="flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-violet-600" />
              <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                Como interpretar a Matriz de Coorte
              </h4>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-muted-foreground leading-relaxed">
              <div className="p-3 rounded-xl bg-muted/30 space-y-1 border border-border/50">
                <strong className="text-foreground block font-bold">1. Retenção M0 (100%)</strong>
                <p>
                  Representa o mês de entrada do aluno na plataforma. Todo usuário cadastrado está
                  ativo na sua respectiva coorte de origem.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-muted/30 space-y-1 border border-border/50">
                <strong className="text-foreground block font-bold">2. O Efeito Drop-off M1</strong>
                <p>
                  A queda entre M0 e M1 é o indicador mais crítico de ativação e onboarding. Taxas
                  acima de 40% em M1 indicam excelente aderência inicial aos cursos.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-muted/30 space-y-1 border border-border/50">
                <strong className="text-foreground block font-bold">
                  3. LTV & Retenção de Longo Prazo
                </strong>
                <p>
                  A estabilização da curva a partir de M3 revela a base fiel de alunos que consom
                  conteúdos contínuos, participam dos simulados e interagem no feed.
                </p>
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  )
}
export default AdminCohortReportTab
