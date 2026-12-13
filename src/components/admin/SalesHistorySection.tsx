/**
 * Histórico de Vendas — visão geral de TODOS os pagamentos do portal
 * (course_payments: confirmados E pendentes), expande aluno/curso e mostra
 * data, aluno, curso, valor, forma de pagamento, status + total recebido.
 * Reutiliza o serviço coursePayments.ts (mesmo padrão do painel de landings).
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarDays, GraduationCap, Receipt, RefreshCw, TrendingUp, User, X } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { CARD_BASE } from '@/lib/designTokens'
import { cn } from '@/lib/utils'
import { listAllCoursePayments, type CoursePaymentRecord } from '@/services/coursePayments'

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

const METHOD_LABELS: Record<string, string> = {
  pix: 'Pix',
  cartao: 'Cartão',
  credito: 'Cartão',
}

const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Pago',
  pending: 'Pendente',
  failed: 'Falhou',
  refunded: 'Estornada',
  canceled: 'Cancelada',
  expired: 'Expirada',
}

const STATUS_STYLES: Record<string, string> = {
  confirmed: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  pending: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  failed: 'border-destructive/30 bg-destructive/10 text-destructive',
  refunded: 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300',
  canceled: 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300',
  expired: 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300',
}

function paymentDate(p: CoursePaymentRecord): string {
  return p.paid_at || p.created
}

function formatBrl(v: number): string {
  return (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatDate(s: string): string {
  try {
    return new Date(s).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return s
  }
}

export function SalesHistorySection() {
  const { toast } = useToast()
  const [payments, setPayments] = useState<CoursePaymentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [range, setRange] = useState<'all' | 'period'>('all')
  const [startDate, setStartDate] = useState(daysAgoIso(30))
  const [endDate, setEndDate] = useState(todayIso())
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState<string>('all')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const all = await listAllCoursePayments()
      setPayments(all)
    } catch (err) {
      console.error('[SalesHistorySection] Erro ao carregar vendas:', err)
      toast({
        title: 'Erro ao carregar o histórico de vendas',
        description: 'Não foi possível buscar os pagamentos no banco de dados.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void load()
  }, [load])

  // Cursos que têm pelo menos um pagamento no histórico (base do filtro por curso)
  const courseOptions = useMemo(() => {
    const byId = new Map<string, { id: string; title: string }>()
    for (const p of payments) {
      const id = p.expand?.course?.id || p.course
      if (!id || byId.has(id)) continue
      byId.set(id, { id, title: p.expand?.course?.title || 'Curso removido' })
    }
    return Array.from(byId.values()).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
  }, [payments])

  const filtered = useMemo(() => {
    // Relatório por período: data início/fim inclusivos (fim = 23:59:59 do dia)
    const startMs =
      range === 'period' && startDate ? new Date(`${startDate}T00:00:00`).getTime() : null
    const endMs =
      range === 'period' && endDate ? new Date(`${endDate}T23:59:59.999`).getTime() : null
    const term = search.trim().toLowerCase()

    return payments
      .filter((p) => {
        // Filtro por curso: compara pelo id do curso (expand ou campo cru)
        if (courseFilter !== 'all' && (p.expand?.course?.id || p.course) !== courseFilter) {
          return false
        }
        if (startMs !== null || endMs !== null) {
          const d = new Date(paymentDate(p)).getTime()
          if (Number.isNaN(d)) return false
          if (startMs !== null && d < startMs) return false
          if (endMs !== null && d > endMs) return false
        }
        if (term) {
          const aluno = (p.expand?.user?.name || p.expand?.user?.email || '').toLowerCase()
          const curso = (p.expand?.course?.title || '').toLowerCase()
          const method = METHOD_LABELS[p.method]?.toLowerCase() || ''
          if (!aluno.includes(term) && !curso.includes(term) && !method.includes(term)) {
            return false
          }
        }
        return true
      })
      .sort((a, b) => new Date(paymentDate(b)).getTime() - new Date(paymentDate(a)).getTime())
  }, [payments, range, startDate, endDate, search, courseFilter])

  // Totais do relatório: valor total, nº de vendas (pagas) e ticket médio
  const stats = useMemo(() => {
    const confirmed = filtered.filter((p) => p.status === 'confirmed')
    const totalValue = confirmed.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
    return {
      totalValue,
      salesCount: confirmed.length,
      ticket: confirmed.length > 0 ? totalValue / confirmed.length : 0,
    }
  }, [filtered])

  return (
    <section className={cn(CARD_BASE, 'p-5')} aria-labelledby="sales-history-title">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h2 id="sales-history-title" className="text-lg font-black text-foreground">
              Histórico de Vendas
            </h2>
            <p className="text-xs text-muted-foreground">
              Todos os pagamentos do portal (pagos e pendentes) — do mais recente para o mais
              antigo.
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

      {/* Total acumulado + filtros */}
      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-baseline gap-2">
          <TrendingUp className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          <span className="text-xs font-bold text-muted-foreground">Total recebido:</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {formatBrl(stats.totalValue)}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={range === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setRange('all')}
            className="h-8 rounded-full text-xs font-bold"
          >
            Tudo
          </Button>
          <Button
            type="button"
            variant={range === 'period' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setRange('period')}
            className="h-8 rounded-full text-xs font-bold"
          >
            Período
          </Button>
          <Select value={courseFilter} onValueChange={setCourseFilter}>
            <SelectTrigger
              aria-label="Filtrar vendas por curso"
              className="h-8 w-full rounded-full text-xs font-bold sm:w-56"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <GraduationCap className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <SelectValue placeholder="Todos os cursos" />
              </span>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os cursos</SelectItem>
              {courseOptions.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {courseFilter !== 'all' && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setCourseFilter('all')}
              className="h-8 rounded-full px-2 text-xs font-bold text-muted-foreground"
              aria-label="Limpar filtro de curso"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
          {range === 'period' && (
            <div className="flex flex-wrap items-center gap-2 rounded-full border bg-background/60 px-3 py-1">
              <Label
                htmlFor="vendas-inicio"
                className="text-[10px] font-black text-muted-foreground"
              >
                Início
              </Label>
              <Input
                id="vendas-inicio"
                type="date"
                value={startDate}
                max={endDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-7 w-[128px] rounded-full border-0 bg-transparent px-1 text-xs"
              />
              <Label htmlFor="vendas-fim" className="text-[10px] font-black text-muted-foreground">
                Fim
              </Label>
              <Input
                id="vendas-fim"
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-7 w-[128px] rounded-full border-0 bg-transparent px-1 text-xs"
              />
            </div>
          )}
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar aluno, curso ou forma de pagamento"
            aria-label="Buscar no histórico de vendas"
            className="h-8 w-full rounded-full text-xs sm:w-64"
          />
        </div>
      </div>

      {/* Totais do relatório (período ou tudo) */}
      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border bg-emerald-500/5 p-3">
          <dt className="text-[10px] font-black uppercase tracking-wide text-muted-foreground">
            {courseFilter !== 'all' ? 'Valor total do curso (pagos)' : 'Valor total (pagos)'}
          </dt>
          <dd className="text-xl font-black text-emerald-600 dark:text-emerald-400">
            {formatBrl(stats.totalValue)}
          </dd>
        </div>
        <div className="rounded-2xl border bg-violet-500/5 p-3">
          <dt className="text-[10px] font-black uppercase tracking-wide text-muted-foreground">
            Nº de vendas
          </dt>
          <dd className="text-xl font-black text-violet-600 dark:text-violet-400">
            {stats.salesCount}
          </dd>
        </div>
        <div className="rounded-2xl border bg-amber-500/5 p-3">
          <dt className="text-[10px] font-black uppercase tracking-wide text-muted-foreground">
            Ticket médio
          </dt>
          <dd className="text-xl font-black text-amber-600 dark:text-amber-500">
            {formatBrl(stats.ticket)}
          </dd>
        </div>
      </dl>

      {loading ? (
        <div className="mt-4">
          <SkeletonCardRows rows={5} />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-10 w-10 text-emerald-500" />}
          title="Nenhum pagamento registrado ainda"
          description={
            payments.length > 0
              ? 'Nenhum pagamento no período/filtro selecionado — ajuste os filtros ou atualize.'
              : 'Assim que os checkout forem gerados e confirmados no Asaas, aparecem aqui automaticamente.'
          }
          className="mt-4"
        />
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <caption className="sr-only">Histórico de pagamentos do portal</caption>
            <thead>
              <tr className="border-b text-[10px] font-black uppercase tracking-wide text-muted-foreground">
                <th scope="col" className="px-2 py-2">
                  Data
                </th>
                <th scope="col" className="px-2 py-2">
                  Aluno
                </th>
                <th scope="col" className="px-2 py-2">
                  Curso
                </th>
                <th scope="col" className="px-2 py-2">
                  Forma de pagamento
                </th>
                <th scope="col" className="px-2 py-2">
                  Status
                </th>
                <th scope="col" className="px-2 py-2 text-right">
                  Valor
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const aluno = p.expand?.user
                const curso = p.expand?.course
                return (
                  <tr
                    key={p.id}
                    className="border-b last:border-0 transition hover:bg-emerald-500/5"
                  >
                    <td className="whitespace-nowrap px-2 py-2.5 text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        {formatDate(paymentDate(p))}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 font-bold text-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="max-w-[180px] truncate">
                          {aluno?.name || aluno?.email || '—'}
                        </span>
                      </span>
                    </td>
                    <td className="px-2 py-2.5 text-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <GraduationCap className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="max-w-[220px] truncate">
                          {curso?.title || 'Curso removido'}
                        </span>
                      </span>
                    </td>
                    <td className="px-2 py-2.5">
                      <Badge variant="outline" className="text-[11px] font-bold">
                        {METHOD_LABELS[p.method] || p.method || '—'}
                        {p.method === 'credito' && p.installments > 1 && ` (${p.installments}x)`}
                      </Badge>
                    </td>
                    <td className="px-2 py-2.5">
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-[11px] font-bold',
                          STATUS_STYLES[p.status] || STATUS_STYLES.pending,
                        )}
                      >
                        {STATUS_LABELS[p.status] || p.status || '—'}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-right font-black text-foreground">
                      {formatBrl(Number(p.amount) || 0)}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default SalesHistorySection
