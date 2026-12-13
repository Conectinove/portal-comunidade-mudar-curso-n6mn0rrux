/**
 * Histórico de Pagamentos — seção do PERFIL do aluno (src/pages/Perfil.tsx).
 * Lista apenas os pagamentos do PRÓPRIO usuário logado (coleção course_payments,
 * cujas regras de list/view já são dono-only: user = @request.auth.id).
 * Colunas: data, curso/plano, valor, método (pix/boleto/crédito) e status.
 */
import { useEffect, useState } from 'react'
import { CalendarDays, CreditCard, GraduationCap, Receipt } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Surface } from '@/components/community/CommunityUI'
import { EmptyState, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { useAuth } from '@/contexts/AuthContext'
import { cn } from '@/lib/utils'
import { listUserCoursePayments, type CoursePaymentRecord } from '@/services/coursePayments'

const METHOD_LABELS: Record<string, string> = {
  pix: 'Pix',
  boleto: 'Boleto',
  cartao: 'Cartão',
  credito: 'Cartão',
}

const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Pago',
  pending: 'Pendente',
  expired: 'Expirada',
  refunded: 'Estornada',
  cancelled: 'Cancelada',
  canceled: 'Cancelada',
}

const STATUS_STYLES: Record<string, string> = {
  confirmed: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  pending: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
  expired: 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300',
  refunded: 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300',
  cancelled: 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300',
  canceled: 'border-slate-500/30 bg-slate-500/10 text-slate-600 dark:text-slate-300',
}

function paymentDate(p: CoursePaymentRecord): string {
  return p.paid_at || p.created
}

function formatBrl(v: number): string {
  return (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function formatDate(s: string): string {
  try {
    return new Date(s).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })
  } catch {
    return s
  }
}

export function PaymentHistorySection() {
  const { user } = useAuth()
  const [payments, setPayments] = useState<CoursePaymentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    if (!user?.id) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(false)
    listUserCoursePayments(user.id)
      .then((items) => {
        if (!cancelled) setPayments(items)
      })
      .catch((err) => {
        console.error('[PaymentHistorySection] Erro ao carregar pagamentos:', err)
        if (!cancelled) setError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user?.id])

  if (!user?.id) return null

  return (
    <Surface className="rounded-[28px] border border-emerald-200/60 bg-card/80 p-5 sm:p-6 dark:border-emerald-900/40">
      <div className="flex items-center gap-2">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
          <Receipt className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-black text-foreground">Histórico de pagamentos</h2>
          <p className="text-xs text-muted-foreground">
            Suas compras e assinaturas — só você vê este histórico.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="mt-4">
          <SkeletonCardRows rows={3} />
        </div>
      ) : error ? (
        <EmptyState
          icon={<Receipt className="h-10 w-10 text-emerald-500" />}
          title="Não foi possível carregar seu histórico"
          description="Ocorreu um erro ao buscar seus pagamentos. Tente recarregar a página em alguns instantes."
          className="mt-4"
        />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={<Receipt className="h-10 w-10 text-emerald-500" />}
          title="Nenhum pagamento registrado ainda"
          description="Quando você comprar um curso ou assinar o plano mensal, os pagamentos aparecem aqui automaticamente."
          className="mt-4"
        />
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <caption className="sr-only">Histórico dos seus pagamentos</caption>
            <thead>
              <tr className="border-b text-[10px] font-black uppercase tracking-wide text-muted-foreground">
                <th scope="col" className="px-2 py-2">
                  Data
                </th>
                <th scope="col" className="px-2 py-2">
                  Curso / Plano
                </th>
                <th scope="col" className="px-2 py-2">
                  Método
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
              {payments.map((p) => {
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
                        <GraduationCap className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                        <span className="max-w-[220px] truncate">
                          {curso?.title || 'Curso removido'}
                        </span>
                      </span>
                    </td>
                    <td className="px-2 py-2.5">
                      <Badge variant="outline" className="text-[11px] font-bold">
                        <CreditCard aria-hidden="true" className="mr-1 h-3 w-3" />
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
    </Surface>
  )
}

export default PaymentHistorySection
