import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  Loader2,
  RefreshCw,
  Star,
  Users,
  Wallet,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { getUserPermissions } from '@/lib/roles'
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { Download } from 'lucide-react'
import { exportStudentsCsv, fetchInstructorMetrics } from '@/services/instructorMetrics'
import type { InstructorCourseMetrics, InstructorReviewStats } from '@/services/instructorMetrics'
import { formatBRL } from '@/lib/utils'
import { ReviewStatsSection } from '@/components/ratings/ReviewStatsSection'

function formatBRLSafe(v: number): string {
  try {
    return formatBRL(v)
  } catch {
    return 'R$ ' + v.toFixed(2)
  }
}

export default function InstructorMetricsPanel() {
  const { user } = useAuth()
  const perms = useMemo(() => getUserPermissions(user), [user])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [courses, setCourses] = useState<InstructorCourseMetrics[]>([])
  const [totals, setTotals] = useState({
    courses: 0,
    students: 0,
    revenue: 0,
    reviews_count: 0,
    reviews_avg: 0,
    lessons: 0,
  })
  const [reviewStats, setReviewStats] = useState<InstructorReviewStats | null>(null)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  const load = useCallback(async () => {
    if (!user?.id) return
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await fetchInstructorMetrics()
      if (res.success && res.courses) {
        setCourses(res.courses)
        if (res.totals) setTotals(res.totals)
        // Frente 2 — estatísticas de avaliações do instrutor
        setReviewStats(res.review_stats || null)
      } else {
        setErrorMsg(res.message || 'Não foi possível carregar as métricas agora.')
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao carregar métricas do instrutor.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    if (!perms.isProfessor) {
      setLoading(false)
      return
    }
    load()
  }, [perms.isProfessor, load])

  if (!user) return null
  if (!perms.isProfessor) {
    return (
      <EmptyState
        icon={<Award className="h-10 w-10" aria-hidden="true" />}
        title="Painel do instrutor"
        description="Esta área é exclusiva para instrutores e administradores."
      />
    )
  }

  const kpis = [
    {
      label: 'Cursos',
      value: String(totals.courses),
      icon: BookOpen,
      tone: 'text-violet-600 dark:text-violet-400',
    },
    {
      label: 'Alunos matriculados',
      value: String(totals.students),
      icon: Users,
      tone: 'text-sky-600 dark:text-sky-400',
    },
    {
      label: 'Receita (pagos)',
      value: formatBRLSafe(totals.revenue),
      icon: Wallet,
      tone: 'text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Média de avaliações',
      value: totals.reviews_avg > 0 ? totals.reviews_avg.toFixed(1) : '—',
      icon: Star,
      tone: 'text-amber-500 dark:text-amber-400',
    },
    {
      label: 'Avaliações recebidas',
      value: String(totals.reviews_count),
      icon: GraduationCap,
      tone: 'text-fuchsia-600 dark:text-fuchsia-400',
    },
    {
      label: 'Aulas publicadas',
      value: String(totals.lessons),
      icon: BookOpen,
      tone: 'text-orange-600 dark:text-orange-400',
    },
  ]

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight">Painel do instrutor</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Métricas dos seus cursos: alunos matriculados, receita paga e avaliações dos alunos.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportStudentsCsv(
                courses.flatMap((c) => c.students_list || []),
                'alunos-geral',
              )
            }
            disabled={loading || courses.length === 0}
            className="rounded-full font-bold"
          >
            <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Exportar CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={load}
            disabled={loading}
            className="rounded-full font-bold"
          >
            {loading ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            )}
            Atualizar
          </Button>
        </div>
      </div>

      {errorMsg ? (
        <p
          className="rounded-md bg-red-50 px-3 py-2 text-sm font-semibold text-red-700 dark:bg-red-950/40 dark:text-red-300"
          role="alert"
        >
          {errorMsg}
        </p>
      ) : null}

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-sm font-semibold text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Carregando métricas…
        </div>
      ) : courses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-10 w-10" aria-hidden="true" />}
          title="Nenhum curso encontrado"
          description="Não há cursos com seu nome como instrutor. Publique um curso ou ajuste o campo instructor_name no curso."
        />
      ) : (
        <>
          {/* KPIs totais */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {kpis.map((k) => (
              <Card key={k.label} className="p-3">
                <div className="flex items-center gap-2">
                  <k.icon className={`h-4 w-4 shrink-0 ${k.tone}`} aria-hidden="true" />
                  <p className="truncate text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                    {k.label}
                  </p>
                </div>
                <p className="mt-1 text-xl font-black">{k.value}</p>
              </Card>
            ))}
          </div>

          {/* Frente 2 — estatísticas de avaliações do instrutor */}
          <ReviewStatsSection stats={reviewStats} />

          {/* Cards por curso */}
          <div className="space-y-3">
            <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
              Seus cursos
            </h3>
            {courses.map((c) => {
              const isOpen = Boolean(expanded[c.course_id])
              return (
                <Card key={c.course_id}>
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base font-black">{c.title}</CardTitle>
                        <CardDescription className="text-xs font-semibold">
                          {c.lessons} aula{c.lessons === 1 ? '' : 's'} • {c.students} aluno
                          {c.students === 1 ? '' : 's'}
                        </CardDescription>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="rounded-full text-xs font-bold"
                        >
                          <Link to={`/curso/${c.course_id}`}>Ver curso</Link>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={!c.students_list || c.students_list.length === 0}
                          onClick={() =>
                            exportStudentsCsv(c.students_list || [], 'alunos-curso-' + c.slug)
                          }
                          className="rounded-full text-xs font-bold"
                        >
                          <Download className="mr-1 h-4 w-4" aria-hidden="true" />
                          Exportar CSV
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setExpanded((p) => ({ ...p, [c.course_id]: !isOpen }))}
                          aria-expanded={isOpen}
                          aria-controls={`alunos-${c.course_id}`}
                          className="rounded-full text-xs font-bold"
                        >
                          {isOpen ? (
                            <ChevronDown className="mr-1 h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="mr-1 h-4 w-4" aria-hidden="true" />
                          )}
                          Alunos
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded-lg border bg-muted/30 p-2">
                        <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                          <Users className="h-3 w-3" aria-hidden="true" /> Alunos
                        </p>
                        <p className="text-lg font-black">{c.students}</p>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-2">
                        <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                          <Wallet className="h-3 w-3" aria-hidden="true" /> Receita
                        </p>
                        <p className="text-lg font-black">{formatBRLSafe(c.revenue)}</p>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-2">
                        <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                          <Star className="h-3 w-3" aria-hidden="true" /> Avaliações
                        </p>
                        <p className="text-lg font-black">
                          {c.reviews_avg > 0 ? c.reviews_avg.toFixed(1) : '—'}
                          <span className="ml-1 text-[10px] font-bold text-muted-foreground">
                            ({c.reviews_count})
                          </span>
                        </p>
                      </div>
                    </div>

                    {isOpen ? (
                      <div id={`alunos-${c.course_id}`} className="rounded-lg border p-3">
                        <p className="mb-2 text-xs font-black uppercase tracking-wide text-muted-foreground">
                          Alunos matriculados
                        </p>
                        {c.students_list && c.students_list.length > 0 ? (
                          <ul className="divide-y text-sm font-semibold">
                            {c.students_list.map((s, i) => (
                              <li key={i} className="flex items-center justify-between py-1.5">
                                <span className="truncate">
                                  {s.name}
                                  {s.email ? (
                                    <span className="block text-[11px] font-medium text-muted-foreground">
                                      {s.email}
                                    </span>
                                  ) : null}
                                </span>
                                <span className="ml-2 shrink-0 text-[11px] font-bold text-muted-foreground">
                                  {s.status === 'paga'
                                    ? 'paga'
                                    : s.status === 'pendente'
                                      ? 'pendente'
                                      : s.status || '—'}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-xs font-semibold text-muted-foreground">
                            Nenhum aluno matriculado ainda.
                          </p>
                        )}
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
