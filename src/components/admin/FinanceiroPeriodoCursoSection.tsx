import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Loader2,
  RefreshCw,
  Receipt,
  Users,
  TrendingUp,
  CalendarDays,
  Lock,
  Search,
  BadgeDollarSign,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { EmptyState } from '@/components/design/PortalPrimitives'
import { getUserPermissions, type UserRecord } from '@/lib/roles'
import { useToast } from '@/hooks/use-toast'

interface PaymentRecord {
  id: string
  amount?: number
  value?: number
  paid_amount?: number
  status?: string
  course?: string
  course_name?: string
  billing_type?: string
  payment_date?: string
  confirmed_at?: string
  created?: string
  [k: string]: any
}

interface CourseOption {
  id: string
  name: string
}

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

function toISODate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/**
 * Dashboard financeiro com filtros de período (datas) + curso + status +
 * faixa de valor + busca por nome do aluno.
 * Lê pagamentos REAIS de course_payments. Sem dados reais: vazio honesto.
 */
export function FinanceiroPeriodoCursoSection({ user }: { user: UserRecord | null }) {
  const perms = getUserPermissions(user)
  const canView = perms.isAdminMaster || perms.isVendedor
  const { toast } = useToast()

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [payments, setPayments] = useState<PaymentRecord[]>([])
  const [courses, setCourses] = useState<CourseOption[]>([])
  const [courseFilter, setCourseFilter] = useState<string>('todos')
  const [fromDate, setFromDate] = useState<string>(toISODate(new Date(Date.now() - 30 * 86400000)))
  const [toDate, setToDate] = useState<string>(toISODate(new Date()))
  const [statusFilter, setStatusFilter] = useState<'confirmed' | 'pending' | 'todos'>('confirmed')
  const [valueMin, setValueMin] = useState<string>('')
  const [valueMax, setValueMax] = useState<string>('')
  const [studentQuery, setStudentQuery] = useState<string>('')
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const load = useCallback(async () => {
    if (!user || !canView) return
    setLoading(true)
    setError(null)
    try {
      // 1) Pagamentos reais (confirmados, pendentes ou todos)
      const all: PaymentRecord[] = []
      let page = 1
      const perPage = 200
      const statusFilterStr =
        statusFilter === 'todos'
          ? ''
          : `status='${statusFilter === 'pending' ? 'pending' : 'confirmed'}'`
      for (;;) {
        const res = await pb.collection('course_payments').getList(page, perPage, {
          filter: statusFilterStr || undefined,
          sort: '-created',
          requestKey: null,
        })
        all.push(...(res.items as unknown as PaymentRecord[]))
        if (page >= res.totalPages || res.items.length === 0) break
        page += 1
      }

      // 2) Cursos para o filtro (coleção courses)
      let courseOpts: CourseOption[] = []
      try {
        const cres = await pb.collection('courses').getList(1, 200, {
          sort: '-created',
          requestKey: null,
        })
        courseOpts = cres.items.map((c: any) => ({
          id: c.id,
          name: String(c.name || c.title || c.id),
        }))
      } catch {
        courseOpts = []
      }

      if (mountedRef.current) {
        setPayments(all)
        setCourses(courseOpts)
        setHasLoadedOnce(true)
      }
    } catch (e: any) {
      if (!mountedRef.current) return
      setError(e?.message || 'Erro ao carregar pagamentos confirmados')
      setPayments([])
      setHasLoadedOnce(true)
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }, [user, canView, statusFilter])

  useEffect(() => {
    load()
  }, [load])

  const paymentValue = (p: PaymentRecord): number =>
    Number(p.amount ?? p.value ?? p.paid_amount ?? 0) || 0

  const paymentDate = (p: PaymentRecord): string | null => {
    const raw = p.payment_date || p.confirmed_at || p.created
    if (!raw) return null
    const d = new Date(raw)
    return isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10)
  }

  const studentNameOf = (p: PaymentRecord): string => {
    const ex = p.expand?.student || p.expand?.user
    return String(
      p.student_name ||
        p.payer_name ||
        p.customer_name ||
        (ex as any)?.name ||
        (ex as any)?.email ||
        '',
    ).toLowerCase()
  }

  const filtered = useMemo(() => {
    const min = valueMin.trim() === '' ? null : Number(valueMin.replace(',', '.'))
    const max = valueMax.trim() === '' ? null : Number(valueMax.replace(',', '.'))
    const q = studentQuery.trim().toLowerCase()
    return payments.filter((p) => {
      const d = paymentDate(p)
      if (fromDate && (!d || d < fromDate)) return false
      if (toDate && (!d || d > toDate)) return false
      if (courseFilter !== 'todos' && String(p.course || '') !== courseFilter) return false
      const v = paymentValue(p)
      if (min !== null && !isNaN(min) && v < min) return false
      if (max !== null && !isNaN(max) && v > max) return false
      if (q && !studentNameOf(p).includes(q)) return false
      return true
    })
  }, [payments, fromDate, toDate, courseFilter, valueMin, valueMax, studentQuery])

  const stats = useMemo(() => {
    const total = filtered.reduce((acc, p) => acc + paymentValue(p), 0)
    const ticketsAvg = filtered.length > 0 ? total / filtered.length : 0
    const byCourse = new Map<string, { name: string; count: number; total: number }>()
    filtered.forEach((p) => {
      const id = String(p.course || 'sem-curso')
      const name = String(p.course_name || courses.find((c) => c.id === id)?.name || 'Sem curso')
      const cur = byCourse.get(id) || { name, count: 0, total: 0 }
      cur.count += 1
      cur.total += paymentValue(p)
      byCourse.set(id, cur)
    })
    const courseList = Array.from(byCourse.values()).sort((a, b) => b.total - a.total)
    return { total, count: filtered.length, ticketsAvg, courseList }
  }, [filtered, courses])

  if (!user) return null

  if (!canView) {
    return (
      <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-6">
        <EmptyState
          icon={<Lock className="h-8 w-8 text-amber-500" />}
          title="Acesso restrito"
          description="O dashboard financeiro é restrito a Admin Master e Vendedor."
        />
      </div>
    )
  }

  const hasLoadedEmpty = hasLoadedOnce && !loading && !error && payments.length === 0
  const hasFilteredEmpty =
    hasLoadedOnce && !loading && !error && payments.length > 0 && filtered.length === 0

  return (
    <section
      className="rounded-2xl border border-emerald-100 dark:border-emerald-900/40 bg-card p-5 sm:p-6 space-y-5"
      aria-label="Dashboard financeiro por período e curso"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div>
          <h3 className="text-base font-black text-foreground flex items-center gap-2">
            💰 Dashboard Financeiro — Período, Curso & Filtros
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pagamentos reais de <code className="font-mono text-[10px]">course_payments</code>,
            filtráveis por datas, curso, status, faixa de valor e nome do aluno.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            load()
            toast({ description: 'Pagamentos recarregados.' })
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:underline"
          aria-label="Recarregar pagamentos"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Recarregar
        </button>
      </div>

      {/* Filtros: período + curso + status + faixa de valor + aluno */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 rounded-2xl border bg-muted/20 p-4">
        <div className="space-y-1.5">
          <label
            htmlFor="fin-from"
            className="text-xs font-black text-foreground flex items-center gap-1.5"
          >
            <CalendarDays className="h-3.5 w-3.5 text-emerald-600" /> De
          </label>
          <input
            id="fin-from"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border bg-background px-3 py-2 text-sm"
            aria-label="Data inicial do período"
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="fin-to"
            className="text-xs font-black text-foreground flex items-center gap-1.5"
          >
            <CalendarDays className="h-3.5 w-3.5 text-emerald-600" /> Até
          </label>
          <input
            id="fin-to"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border bg-background px-3 py-2 text-sm"
            aria-label="Data final do período"
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="fin-course"
            className="text-xs font-black text-foreground flex items-center gap-1.5"
          >
            <Users className="h-3.5 w-3.5 text-emerald-600" /> Curso
          </label>
          <select
            id="fin-course"
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="w-full min-h-[44px] rounded-xl border bg-background px-3 py-2 text-sm"
            aria-label="Filtrar por curso"
          >
            <option value="todos">Todos os cursos</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="fin-status"
            className="text-xs font-black text-foreground flex items-center gap-1.5"
          >
            <BadgeDollarSign className="h-3.5 w-3.5 text-emerald-600" /> Status
          </label>
          <select
            id="fin-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="w-full min-h-[44px] rounded-xl border bg-background px-3 py-2 text-sm"
            aria-label="Filtrar por status de pagamento"
          >
            <option value="confirmed">Confirmados</option>
            <option value="pending">Pendentes</option>
            <option value="todos">Todos os status</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="fin-min"
            className="text-xs font-black text-foreground flex items-center gap-1.5"
          >
            <BadgeDollarSign className="h-3.5 w-3.5 text-emerald-600" /> Valor mín. (R$)
          </label>
          <input
            id="fin-min"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={valueMin}
            onChange={(e) => setValueMin(e.target.value)}
            placeholder="0,00"
            className="w-full min-h-[44px] rounded-xl border bg-background px-3 py-2 text-sm"
            aria-label="Valor mínimo em reais"
          />
        </div>
        <div className="space-y-1.5">
          <label
            htmlFor="fin-max"
            className="text-xs font-black text-foreground flex items-center gap-1.5"
          >
            <BadgeDollarSign className="h-3.5 w-3.5 text-emerald-600" /> Valor máx. (R$)
          </label>
          <input
            id="fin-max"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            value={valueMax}
            onChange={(e) => setValueMax(e.target.value)}
            placeholder="Sem limite"
            className="w-full min-h-[44px] rounded-xl border bg-background px-3 py-2 text-sm"
            aria-label="Valor máximo em reais"
          />
        </div>
        <div className="space-y-1.5 sm:col-span-3 lg:col-span-3">
          <label
            htmlFor="fin-student"
            className="text-xs font-black text-foreground flex items-center gap-1.5"
          >
            <Search className="h-3.5 w-3.5 text-emerald-600" /> Buscar aluno
          </label>
          <input
            id="fin-student"
            type="search"
            value={studentQuery}
            onChange={(e) => setStudentQuery(e.target.value)}
            placeholder="Nome ou e-mail do aluno…"
            autoComplete="off"
            className="w-full min-h-[44px] rounded-xl border bg-background px-3 py-2 text-sm"
            aria-label="Buscar pagamentos por nome do aluno"
          />
        </div>
      </div>

      {loading && !hasLoadedOnce ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-500" />
          <span className="ml-2 text-xs text-muted-foreground">Carregando pagamentos…</span>
        </div>
      ) : error ? (
        <EmptyState
          icon={<Lock className="h-8 w-8 text-rose-500" />}
          title="Não foi possível carregar"
          description={error}
        />
      ) : hasLoadedEmpty ? (
        <EmptyState
          icon={<Receipt className="h-8 w-8 text-emerald-400" />}
          title="Nenhum pagamento confirmado"
          description="Não há pagamentos com status 'confirmed' em course_payments ainda. Vendas via checkout Asaas aparecerão aqui automaticamente."
        />
      ) : hasFilteredEmpty ? (
        <EmptyState
          icon={<Receipt className="h-8 w-8 text-muted-foreground" />}
          title="Nenhum resultado com os filtros ativos"
          description="Ajuste datas, curso, status, faixa de valor (mín/máx) ou a busca por aluno para ver outros resultados."
          action={
            <button
              type="button"
              onClick={() => {
                setFromDate(toISODate(new Date(Date.now() - 30 * 86400000)))
                setToDate(toISODate(new Date()))
                setCourseFilter('todos')
                setStatusFilter('confirmed')
                setValueMin('')
                setValueMax('')
                setStudentQuery('')
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white hover:bg-emerald-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              aria-label="Limpar todos os filtros"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Limpar filtros
            </button>
          }
        />
      ) : (
        <div className="space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border bg-gradient-to-br from-emerald-500/10 to-transparent p-4">
              <TrendingUp className="h-4 w-4 text-emerald-500 mb-2" />
              <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Receita confirmada
              </span>
              <span className="text-2xl font-black text-foreground">
                {currency.format(stats.total)}
              </span>
            </div>
            <div className="rounded-2xl border bg-gradient-to-br from-blue-500/10 to-transparent p-4">
              <Receipt className="h-4 w-4 text-blue-500 mb-2" />
              <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Pagamentos no período
              </span>
              <span className="text-2xl font-black text-foreground">{stats.count}</span>
            </div>
            <div className="rounded-2xl border bg-gradient-to-br from-violet-500/10 to-transparent p-4">
              <Users className="h-4 w-4 text-violet-500 mb-2" />
              <span className="block text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Ticket médio
              </span>
              <span className="text-2xl font-black text-foreground">
                {currency.format(stats.ticketsAvg)}
              </span>
            </div>
          </div>

          {/* Por curso */}
          {stats.courseList.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Receita por curso
              </h4>
              <ul className="divide-y divide-border/60 rounded-xl border">
                {stats.courseList.map((c) => (
                  <li key={c.name} className="flex items-center justify-between gap-3 p-3 text-xs">
                    <span className="font-bold text-foreground truncate">{c.name}</span>
                    <span className="shrink-0 text-right">
                      <span className="block font-black text-foreground">
                        {currency.format(c.total)}
                      </span>
                      <span className="block text-[10px] text-muted-foreground">
                        {c.count} pagamento{c.count !== 1 ? 's' : ''}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default FinanceiroPeriodoCursoSection
