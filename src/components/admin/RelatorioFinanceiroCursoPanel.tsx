// Relatório Financeiro por Curso — Frente 4 (/gestao)
// Consome a rota admin real /backend/v1/financeiro/course-report (hook financeiro_course_report.js):
// receita por curso na janela, por método (pix/cartão/boleto), ticket médio e export CSV.
import { useCallback, useEffect, useState } from 'react'
import { BarChart3, Download, FileText, Loader2, RefreshCw, Filter } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { formatBRL } from '@/lib/utils'
import pb from '@/lib/pocketbase/client'
import {
  fetchCourseFinancialReport,
  type CourseReportData,
  type ReportPeriod,
  type ReportMethod,
} from '@/services/financeiroCursoReport'
import { exportFinancialReportPdf } from '@/lib/pdfReport'

const PERIODS: { value: ReportPeriod; label: string }[] = [
  { value: 'day', label: 'Hoje' },
  { value: 'week', label: '7 dias' },
  { value: 'month', label: 'Mês corrente' },
  { value: 'custom', label: 'Personalizado' },
]

const METHOD_LABELS: Record<string, string> = {
  pix: 'Pix',
  cartao: 'Cartão',
  boleto: 'Boleto',
  outros: 'Outros',
}

const METHOD_OPTIONS: { value: ReportMethod; label: string }[] = [
  { value: 'todos', label: 'Todos os métodos' },
  { value: 'pix', label: 'Pix' },
  { value: 'cartao', label: 'Cartão' },
  { value: 'boleto', label: 'Boleto' },
]

interface CourseOption {
  id: string
  title: string
}

export function RelatorioFinanceiroCursoPanel() {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<CourseReportData | null>(null)
  const [period, setPeriod] = useState<ReportPeriod>('month')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [courseId, setCourseId] = useState('')
  const [method, setMethod] = useState<ReportMethod>('todos')
  const [courses, setCourses] = useState<CourseOption[]>([])

  useEffect(() => {
    let alive = true
    pb.collection('courses')
      .getFullList({ fields: 'id,title', sort: 'title', requestKey: null })
      .then((recs) => {
        if (!alive) return
        setCourses(
          recs.map((r) => ({
            id: r.id,
            title: (r as unknown as { title?: string }).title || r.id,
          })),
        )
      })
      .catch(() => {
        /* sem lista de cursos, o filtro fica com "Todos os cursos" */
      })
    return () => {
      alive = false
    }
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchCourseFinancialReport({
        courseId: courseId.trim() || undefined,
        period,
        method,
        from: from || undefined,
        to: to || undefined,
      })
      setData(res)
    } catch (err) {
      console.error('Erro ao carregar relatório financeiro', err)
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar o relatório financeiro.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [courseId, period, method, from, to, toast])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, method])

  function handleExportCsv() {
    if (!data) return
    const filtros = [
      data.period_label,
      data.applied_filters?.course_id
        ? 'Curso: ' +
          (courses.find((c) => c.id === data.applied_filters.course_id)?.title ||
            data.applied_filters.course_id)
        : null,
      data.applied_filters?.method && data.applied_filters.method !== 'todos'
        ? 'Método: ' + (METHOD_LABELS[data.applied_filters.method] || data.applied_filters.method)
        : null,
    ]
      .filter(Boolean)
      .join(' | ')
    const header = 'Curso;Receita;Pagamentos;Ticket médio;Pix;Cartão;Boleto;Outros;Filtros'
    const lines = data.courses.map((c) =>
      [
        '"' + (c.course_title || c.course_id).replace(/"/g, "'") + '"',
        c.total.toFixed(2).replace('.', ','),
        c.count,
        (c.average_ticket || 0).toFixed(2).replace('.', ','),
        (c.by_method.pix || 0).toFixed(2).replace('.', ','),
        (c.by_method.cartao || 0).toFixed(2).replace('.', ','),
        (c.by_method.boleto || 0).toFixed(2).replace('.', ','),
        (c.by_method.outros || 0).toFixed(2).replace('.', ','),
        '"' + filtros.replace(/"/g, "'") + '"',
      ].join(';'),
    )
    const csv = '\uFEFF' + header + '\n' + lines.join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'relatorio-financeiro-cursos.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-emerald-600" />
          <CardTitle className="text-base font-black">Relatório financeiro por curso</CardTitle>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Período do relatório" className="flex items-center gap-1">
            {PERIODS.map((p) => (
              <button
                key={p.value}
                type="button"
                role="tab"
                aria-selected={period === p.value}
                onClick={() => setPeriod(p.value)}
                className={`inline-flex items-center rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-500 ${
                  period === p.value
                    ? 'bg-emerald-600 text-white'
                    : 'border border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          {period === 'custom' && (
            <div className="flex items-center gap-1.5">
              <div>
                <Label htmlFor="rel-fin-de" className="sr-only">
                  Data inicial
                </Label>
                <Input
                  id="rel-fin-de"
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="h-9 w-[10.5rem] text-xs"
                  aria-label="Data inicial"
                />
              </div>
              <span className="text-xs text-muted-foreground">até</span>
              <div>
                <Label htmlFor="rel-fin-ate" className="sr-only">
                  Data final
                </Label>
                <Input
                  id="rel-fin-ate"
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="h-9 w-[10.5rem] text-xs"
                  aria-label="Data final"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={load}
                className="rounded-xl text-xs font-bold"
              >
                Aplicar
              </Button>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <div>
              <Label htmlFor="rel-fin-curso" className="sr-only">
                Filtrar por curso
              </Label>
              <select
                id="rel-fin-curso"
                aria-label="Filtrar por curso"
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                className="h-9 rounded-lg border bg-background px-2 text-xs font-bold"
              >
                <option value="">Todos os cursos</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="rel-fin-metodo" className="sr-only">
                Filtrar por método de pagamento
              </Label>
              <select
                id="rel-fin-metodo"
                aria-label="Filtrar por método de pagamento"
                value={method}
                onChange={(e) => setMethod(e.target.value as ReportMethod)}
                className="h-9 rounded-lg border bg-background px-2 text-xs font-bold"
              >
                {METHOD_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            {loading ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-1 h-4 w-4" />
            )}
            Atualizar
          </Button>
          <Button size="sm" onClick={handleExportCsv} disabled={!data || data.courses.length === 0}>
            <Download className="mr-1 h-4 w-4" /> CSV
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => data && exportFinancialReportPdf(data)}
            disabled={!data}
          >
            <FileText className="mr-1 h-4 w-4" /> Exportar PDF
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading && !data ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : !data ? null : (
          <>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              <div className="rounded-2xl border p-3">
                <p className="text-[10px] font-black uppercase tracking-wide text-muted-foreground">
                  Receita total ({data.period_label})
                </p>
                <p className="mt-1 text-lg font-black text-emerald-600">
                  {formatBRL(data.totals.total_revenue)}
                </p>
              </div>
              <div className="rounded-2xl border p-3">
                <p className="text-[10px] font-black uppercase tracking-wide text-muted-foreground">
                  Pagamentos
                </p>
                <p className="mt-1 text-lg font-black">{data.totals.payments_count}</p>
              </div>
              <div className="rounded-2xl border p-3">
                <p className="text-[10px] font-black uppercase tracking-wide text-muted-foreground">
                  Ticket médio
                </p>
                <p className="mt-1 text-lg font-black">{formatBRL(data.totals.average_ticket)}</p>
              </div>
              <div className="rounded-2xl border p-3">
                <p className="text-[10px] font-black uppercase tracking-wide text-muted-foreground">
                  Pendente
                </p>
                <p className="mt-1 text-lg font-black text-amber-600">
                  {formatBRL(data.totals.pending_amount)}
                  <span className="ml-1 text-xs font-bold text-muted-foreground">
                    ({data.totals.pending_count})
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['pix', 'cartao', 'boleto', 'outros'] as const).map((m) => (
                <Badge key={m} variant="secondary" className="rounded-lg text-[11px] font-bold">
                  {METHOD_LABELS[m]}: {formatBRL(data.by_method[m] || 0)}
                </Badge>
              ))}
            </div>

            {data.courses.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Nenhum pagamento confirmado em {data.period_label}.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border">
                <table className="w-full text-left text-xs">
                  <caption className="sr-only">
                    Receita por curso no período selecionado, com método de pagamento e ticket médio
                  </caption>
                  <thead>
                    <tr className="border-b bg-muted/50">
                      <th scope="col" className="p-2.5 font-black">
                        Curso
                      </th>
                      <th scope="col" className="p-2.5 text-right font-black">
                        Receita
                      </th>
                      <th scope="col" className="p-2.5 text-right font-black">
                        Pgts
                      </th>
                      <th scope="col" className="p-2.5 text-right font-black">
                        Ticket médio
                      </th>
                      <th scope="col" className="p-2.5 text-right font-black">
                        Pix
                      </th>
                      <th scope="col" className="p-2.5 text-right font-black">
                        Cartão
                      </th>
                      <th scope="col" className="p-2.5 text-right font-black">
                        Boleto
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.courses.map((c) => (
                      <tr key={c.course_id} className="border-b last:border-0">
                        <td className="max-w-[16rem] truncate p-2.5 font-bold">{c.course_title}</td>
                        <td className="p-2.5 text-right font-black text-emerald-600">
                          {formatBRL(c.total)}
                        </td>
                        <td className="p-2.5 text-right">{c.count}</td>
                        <td className="p-2.5 text-right">{formatBRL(c.average_ticket || 0)}</td>
                        <td className="p-2.5 text-right">{formatBRL(c.by_method.pix || 0)}</td>
                        <td className="p-2.5 text-right">{formatBRL(c.by_method.cartao || 0)}</td>
                        <td className="p-2.5 text-right">{formatBRL(c.by_method.boleto || 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Fonte: course_payments confirmados no período (agregação no servidor). Pendentes são
              exibidos separadamente, sem entrar na receita nem no ticket médio.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export default RelatorioFinanceiroCursoPanel
