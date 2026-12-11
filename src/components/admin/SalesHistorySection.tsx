/**
 * Histórico de Vendas — visão geral de TODAS as vendas confirmadas do portal.
 * Lê a coleção `course_payments` (status confirmed), expande aluno/curso e mostra
 * data, aluno, curso, valor, forma de pagamento + total acumulado.
 * Reutiliza o serviço coursePayments.ts (mesmo padrão do painel de landings).
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { CalendarDays, GraduationCap, Receipt, RefreshCw, TrendingUp, User } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useToast } from '@/hooks/use-toast'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { CARD_BASE } from '@/lib/designTokens'
import { cn } from '@/lib/utils'
import { listAllCoursePayments, type CoursePaymentRecord } from '@/services/coursePayments'

type RangeFilter = 'all' | '7d' | '30d' | '90d'

const RANGE_LABELS: Record<RangeFilter, string> = {
  all: 'Tudo',
  '7d': '7 dias',
  '30d': '30 dias',
  '90d': '90 dias',
}

const METHOD_LABELS: Record<string, string> = {
  pix: 'Pix',
  cartao: 'Cartão',
  boleto: 'Boleto',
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
  const [range, setRange] = useState<RangeFilter>('all')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const all = await listAllCoursePayments()
      setPayments(all.filter((p) => p.status === 'confirmed'))
    } catch (err) {
      console.error('[SalesHistorySection] Erro ao carregar vendas:', err)
      toast({
        title: 'Erro ao carregar o histórico de vendas',
        description: 'Não foi possível buscar os pagamentos confirmados no banco de dados.',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const now = Date.now()
    const daysMap: Record<Exclude<RangeFilter, 'all'>, number> = { '7d': 7, '30d': 30, '90d': 90 }
    const cutoff = range === 'all' ? null : now - daysMap[range] * 24 * 60 * 60 * 1000
    const term = search.trim().toLowerCase()

    return payments
      .filter((p) => {
        if (cutoff) {
          const d = new Date(paymentDate(p)).getTime()
          if (Number.isNaN(d) || d < cutoff) return false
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
  }, [payments, range, search])

  const total = useMemo(
    () => filtered.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [filtered],
  )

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
              Todas as vendas confirmadas do portal — ordenadas da mais recente para a mais antiga.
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
          <span className="text-xs font-bold text-muted-foreground">Total acumulado:</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {formatBrl(total)}
          </span>
          <span className="text-xs font-bold text-muted-foreground">
            ({filtered.length} {filtered.length === 1 ? 'venda' : 'vendas'})
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(RANGE_LABELS) as RangeFilter[]).map((r) => (
            <Button
              key={r}
              type="button"
              variant={range === r ? 'default' : 'outline'}
              size="sm"
              onClick={() => setRange(r)}
              className="h-8 rounded-full text-xs font-bold"
            >
              {RANGE_LABELS[r]}
            </Button>
          ))}
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar aluno, curso ou forma de pagamento"
            aria-label="Buscar no histórico de vendas"
            className="h-8 w-full rounded-full text-xs sm:w-64"
          />
        </div>
      </div>

      {loading ? (
        <div className="mt-4">
          <SkeletonCardRows rows={5} />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-10 w-10 text-emerald-500" />}
          title="Nenhuma venda confirmada ainda"
          description={
            payments.length > 0
              ? 'Nenhuma venda no período/filtro selecionado — ajuste os filtros ou atualize.'
              : 'Assim que os pagamentos forem confirmados no Asaas, aparecem aqui automaticamente.'
          }
          className="mt-4"
        />
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <caption className="sr-only">Histórico de vendas confirmadas do portal</caption>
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
                      <Badge
                        variant="outline"
                        className="border-emerald-500/30 bg-emerald-500/10 text-[11px] font-bold text-emerald-700 dark:text-emerald-400"
                      >
                        {METHOD_LABELS[p.method] || p.method || '—'}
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
