// src/components/admin/LandingSalesChartCard.tsx
// FRENTE 2: gráfico de vendas/compras ao longo do tempo no painel de landings.
// Usa APENAS dados reais de course_payments (status confirmed, agrupados por dia).
// Sem números ilustrativos: sem dados → estado vazio honesto.

import { useMemo } from 'react'
import { BarChart3 } from 'lucide-react'
import { formatBRL } from '@/lib/utils'

export interface LandingSalesPoint {
  /** created (ISO) da compra confirmada em course_payments */
  created: string
  /** valor pago (amount) */
  amount: number
}

interface Props {
  /** Compras confirmadas (course_payments.status === 'confirmed'), mais recentes primeiro */
  payments: LandingSalesPoint[]
  /** Janela do gráfico em dias (padrão 30) */
  windowDays?: number
}

export function LandingSalesChartCard({ payments, windowDays = 30 }: Props) {
  const { buckets, total, revenue } = useMemo(() => {
    const now = new Date()
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - (windowDays - 1))

    const perDay = new Map<string, { count: number; amount: number }>()
    let totalCount = 0
    let totalAmount = 0
    for (const p of payments) {
      const d = new Date(p.created)
      if (isNaN(d.getTime()) || d < start || d > now) continue
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate(),
      ).padStart(2, '0')}`
      const cur = perDay.get(key) || { count: 0, amount: 0 }
      cur.count += 1
      cur.amount += Number(p.amount) || 0
      perDay.set(key, cur)
      totalCount += 1
      totalAmount += Number(p.amount) || 0
    }

    const list: { key: string; label: string; count: number; amount: number }[] = []
    for (let i = 0; i < windowDays; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate(),
      ).padStart(2, '0')}`
      const v = perDay.get(key) || { count: 0, amount: 0 }
      list.push({
        key,
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        count: v.count,
        amount: v.amount,
      })
    }
    return { buckets: list, total: totalCount, revenue: totalAmount }
  }, [payments, windowDays])

  const max = useMemo(() => Math.max(...buckets.map((b) => b.count), 1), [buckets])

  if (total === 0) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-sm p-6 text-center">
        <BarChart3 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <h3 className="font-bold text-slate-900 text-sm">Vendas dos últimos {windowDays} dias</h3>
        <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
          Nenhuma compra confirmada via course_payments neste período. O gráfico aparece assim que a
          primeira compra for confirmada — sem dados ilustrativos.
        </p>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-sm p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-purple-600" />
          Vendas dos últimos {windowDays} dias
        </h3>
        <div className="flex items-center gap-4 text-xs">
          <span className="text-slate-500">
            Compras: <strong className="text-purple-700">{total}</strong>
          </span>
          <span className="text-slate-500">
            Receita confirmada: <strong className="text-emerald-700">{formatBRL(revenue)}</strong>
          </span>
        </div>
      </div>

      <div
        className="flex items-end gap-[2px] h-32 overflow-x-auto"
        role="img"
        aria-label={`Compras por dia nos últimos ${windowDays} dias: total de ${total} compras, ${formatBRL(revenue)} em receita confirmada`}
      >
        {buckets.map((b) => (
          <div
            key={b.key}
            className="flex-1 min-w-[8px] flex flex-col items-center justify-end h-full group relative"
            title={`${b.label}: ${b.count} ${b.count === 1 ? 'compra' : 'compras'}${
              b.amount > 0 ? ` · ${formatBRL(b.amount)}` : ''
            }`}
          >
            <span
              className={`w-full rounded-t-[3px] transition-colors ${
                b.count > 0 ? 'bg-purple-500 group-hover:bg-purple-700' : 'bg-slate-100'
              }`}
              style={{ height: b.count > 0 ? `${Math.max(8, (b.count / max) * 100)}%` : '2px' }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-slate-400 mt-1 px-0.5">
        <span>{buckets[0]?.label}</span>
        <span>{buckets[buckets.length - 1]?.label}</span>
      </div>
      <p className="text-[10px] text-slate-400 mt-2">
        Fonte: course_payments com status &quot;confirmed&quot; (dados reais, por dia).
      </p>
    </div>
  )
}
