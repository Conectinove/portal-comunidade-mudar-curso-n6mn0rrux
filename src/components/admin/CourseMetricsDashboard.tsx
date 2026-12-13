/**
 * Dashboard de métricas dos cursos — aba "Métricas" da /gestao.
 * Cards por curso (matrículas, receita, avaliações) com ordenação e filtro,
 * resumo geral no topo e estados honestos (skeleton, vazio, erro).
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownUp,
  BarChart3,
  BookOpen,
  GraduationCap,
  RefreshCw,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react'
import { cn, formatBRL } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  EmptyState,
  ErrorState,
  PortalCard,
  SkeletonBlock,
} from '@/components/design/PortalPrimitives'
import {
  fetchCourseMetrics,
  type CourseMetricsResult,
  type CourseMetricsRow,
} from '@/services/courseMetricsService'

type SortKey = 'revenue' | 'students' | 'rating' | 'title'

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'revenue', label: 'Maior receita' },
  { value: 'students', label: 'Mais alunos' },
  { value: 'rating', label: 'Melhor avaliação' },
  { value: 'title', label: 'Ordem alfabética' },
]

function formatBrl(v: number): string {
  return formatBRL(v)
}

function SummaryCard({
  icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: React.ReactNode
  label: string
  value: string
  hint?: string
  tone: string
}) {
  return (
    <PortalCard className="p-4">
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white shadow-sm',
            tone,
          )}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
            {label}
          </p>
          <p className="truncate text-lg font-black text-foreground">{value}</p>
          {hint && <p className="truncate text-[10px] text-muted-foreground">{hint}</p>}
        </div>
      </div>
    </PortalCard>
  )
}

function CourseCard({ row }: { row: CourseMetricsRow }) {
  const hasAnyData =
    row.students > 0 || row.revenue > 0 || row.reviewsCount > 0 || row.cancelledCount > 0

  return (
    <PortalCard
      className="flex h-full flex-col gap-3 p-4"
      aria-label={`Métricas do curso ${row.title}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2.5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-black text-foreground" title={row.title}>
              {row.title}
            </h3>
            <p className="text-[11px] text-muted-foreground">
              {hasAnyData
                ? `${row.salesCount} venda${row.salesCount === 1 ? '' : 's'} confirmada${row.salesCount === 1 ? '' : 's'}`
                : 'Nenhum dado ainda'}
            </p>
          </div>
        </div>
        {row.reviewsCount > 0 ? (
          <span
            className="flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
            title={`${row.reviewsCount} avaliação(ões)`}
          >
            <Star className="h-3 w-3 fill-current" aria-hidden="true" />
            {row.ratingAverage.toFixed(1)}
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
            Sem avaliações
          </span>
        )}
      </div>

      <dl className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-muted/50 p-2.5">
          <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            <Users className="h-3 w-3" aria-hidden="true" /> Alunos
          </dt>
          <dd className="mt-0.5 text-base font-black text-foreground">{row.students}</dd>
          {row.cancelledCount > 0 && (
            <dd className="text-[10px] text-muted-foreground">
              {row.cancelledCount} cancelada{row.cancelledCount === 1 ? '' : 's'}
            </dd>
          )}
        </div>
        <div className="rounded-xl bg-muted/50 p-2.5">
          <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            <TrendingUp className="h-3 w-3" aria-hidden="true" /> Receita
          </dt>
          <dd className="mt-0.5 text-sm font-black text-emerald-600 dark:text-emerald-400">
            {formatBrl(row.revenue)}
          </dd>
        </div>
        <div className="rounded-xl bg-muted/50 p-2.5">
          <dt className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
            <Star className="h-3 w-3" aria-hidden="true" /> Nota
          </dt>
          <dd className="mt-0.5 text-base font-black text-foreground">
            {row.reviewsCount > 0 ? row.ratingAverage.toFixed(1) : '—'}
          </dd>
        </div>
      </dl>

      {row.progressingCount === 1 && (
        <p className="text-[10px] text-muted-foreground">
          Você já concluiu aulas neste curso (progresso agregado só fica visível para o próprio
          aluno).
        </p>
      )}

      {!hasAnyData && (
        <p className="text-[11px] text-muted-foreground">
          Sem matrículas, vendas ou avaliações registradas até agora.
        </p>
      )}
    </PortalCard>
  )
}

export function CourseMetricsDashboard() {
  const [data, setData] = useState<CourseMetricsResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [sortKey, setSortKey] = useState<SortKey>('revenue')
  const [courseFilter, setCourseFilter] = useState<string>('all')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchCourseMetrics()
      setData(result)
    } catch (err) {
      console.error('[CourseMetricsDashboard] Erro ao carregar métricas:', err)
      setError('Não foi possível carregar as métricas dos cursos.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const rows = useMemo(() => {
    if (!data) return []
    const filtered =
      courseFilter === 'all' ? data.rows : data.rows.filter((r) => r.courseId === courseFilter)
    const sorted = [...filtered]
    sorted.sort((a, b) => {
      switch (sortKey) {
        case 'revenue':
          return b.revenue - a.revenue || b.students - a.students
        case 'students':
          return b.students - a.students || b.revenue - a.revenue
        case 'rating':
          return b.ratingAverage - a.ratingAverage || b.reviewsCount - a.reviewsCount
        case 'title':
          return a.title.localeCompare(b.title, 'pt-BR')
        default:
          return 0
      }
    })
    return sorted
  }, [data, courseFilter, sortKey])

  const courseOptions = useMemo(() => {
    if (!data) return []
    return [...data.rows].sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
  }, [data])

  if (loading) {
    return (
      <section aria-busy="true" aria-label="Métricas dos cursos — carregando">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <PortalCard key={i} className="p-4">
              <SkeletonBlock className="h-4 w-1/3" />
              <SkeletonBlock className="mt-3 h-6 w-1/2" />
            </PortalCard>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <PortalCard key={i} className="p-4">
              <SkeletonBlock className="h-4 w-2/3" />
              <SkeletonBlock className="mt-3 h-3 w-full" />
              <SkeletonBlock className="mt-2 h-3 w-1/2" />
            </PortalCard>
          ))}
        </div>
      </section>
    )
  }

  if (error || !data) {
    return (
      <ErrorState
        title="Erro nas métricas dos cursos"
        description={error || 'Tente atualizar a página.'}
        onRetry={() => void load()}
      />
    )
  }

  if (data.rows.length === 0) {
    return (
      <EmptyState
        icon={<BarChart3 className="h-5 w-5" aria-hidden="true" />}
        title="Nenhum curso para mostrar"
        description="Quando houver cursos criados (ou pagamentos/matrículas registrados), as métricas aparecem aqui."
        action={
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Atualizar
          </Button>
        }
      />
    )
  }

  const s = data.summary

  return (
    <section aria-labelledby="course-metrics-title" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="course-metrics-title" className="text-lg font-black text-foreground">
              Métricas dos Cursos
            </h2>
            <p className="text-xs text-muted-foreground">
              Alunos matriculados, receita acumulada e avaliações — por curso, com dados reais do
              banco.
            </p>
          </div>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void load()}
          disabled={loading}
          className="h-9 shrink-0 text-xs font-bold"
        >
          <RefreshCw className={cn('mr-1.5 h-3.5 w-3.5', loading && 'animate-spin')} />
          Atualizar
        </Button>
      </div>

      {/* Resumo geral */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          icon={<GraduationCap className="h-5 w-5" aria-hidden="true" />}
          label="Cursos"
          value={String(s.totalCourses)}
          hint="com dados no portal"
          tone="bg-gradient-to-br from-violet-500 to-purple-600"
        />
        <SummaryCard
          icon={<Users className="h-5 w-5" aria-hidden="true" />}
          label="Alunos matriculados"
          value={String(s.totalStudents)}
          hint={`${s.totalSales} venda(s) confirmada(s)`}
          tone="bg-gradient-to-br from-blue-500 to-indigo-600"
        />
        <SummaryCard
          icon={<TrendingUp className="h-5 w-5" aria-hidden="true" />}
          label="Receita total"
          value={formatBrl(s.totalRevenue)}
          hint="pagamentos confirmados"
          tone="bg-gradient-to-br from-emerald-500 to-teal-600"
        />
        <SummaryCard
          icon={<Star className="h-5 w-5 fill-current" aria-hidden="true" />}
          label="Nota média geral"
          value={s.totalReviews > 0 ? s.ratingAverage.toFixed(1) : '—'}
          hint={s.totalReviews > 0 ? `${s.totalReviews} avaliação(ões)` : 'sem avaliações ainda'}
          tone="bg-gradient-to-br from-amber-500 to-orange-500"
        />
      </div>

      {/* Filtro por curso + ordenação */}
      <div className="flex flex-wrap items-center gap-2">
        <Select value={courseFilter} onValueChange={setCourseFilter}>
          <SelectTrigger
            aria-label="Filtrar métricas por curso"
            className="h-8 w-full rounded-full text-xs font-bold sm:w-64"
          >
            <SelectValue placeholder="Todos os cursos" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os cursos</SelectItem>
            {courseOptions.map((c) => (
              <SelectItem key={c.courseId} value={c.courseId}>
                {c.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
          <SelectTrigger
            aria-label="Ordenar métricas"
            className="h-8 w-full rounded-full text-xs font-bold sm:w-48"
          >
            <ArrowDownUp className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {rows.length !== data.rows.length && (
          <span className="text-[11px] font-bold text-muted-foreground">
            {rows.length} de {data.rows.length} curso(s)
          </span>
        )}
      </div>

      {/* Grid de cursos */}
      {rows.length === 0 ? (
        <EmptyState
          icon={<AlertTriangle className="h-5 w-5" aria-hidden="true" />}
          title="Nada neste filtro"
          description="Nenhum curso corresponde ao filtro selecionado — volte para “Todos os cursos”."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCourseFilter('all')}
            >
              Limpar filtro
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) => (
            <CourseCard key={row.courseId} row={row} />
          ))}
        </div>
      )}
    </section>
  )
}
