import { useMemo } from 'react'
import { formatBRL } from '@/lib/utils'
import { AlertCircle, BadgePercent, CheckCircle2, Loader2 } from 'lucide-react'

export interface LandingCouponFeedback {
  state: 'idle' | 'invalid' | 'valid'
  message: string
}

export interface LandingCouponSummaryProps {
  /** Preço cheio do produto (preco_numerico da landing) */
  price: number
  /** Cupom validado pelo hook /backend/v1/coupons/validate (null = sem cupom) */
  coupon: {
    code: string
    discount_type: 'percentage' | 'fixed'
    discount_value: number
    calculated_discount: number
  } | null
  /** Estado da tentativa de aplicação do cupom */
  feedback: LandingCouponFeedback
  /** Cupom digitado (para pré-preencher o input quando o checkout rejeita) */
  typedCoupon: string
  onTypedCouponChange: (value: string) => void
  onApply: () => void
  onRemove: () => void
  applying: boolean
  /** Cor de destaque da landing (primaryColor) */
  accentColor: string
}

/**
 * Bloco de cupom + resumo do pedido do checkout público da landing (/lp/:slug).
 * Mostra o desconto aplicado ao valor, o resumo (preço cheio, desconto, total)
 * e mensagens de erro claras — nunca aplica desconto que o backend não validou.
 */
export function LandingCouponSummary({
  price,
  coupon,
  feedback,
  typedCoupon,
  onTypedCouponChange,
  onApply,
  onRemove,
  applying,
  accentColor,
}: LandingCouponSummaryProps) {
  const discount = coupon?.calculated_discount ?? 0
  const total = useMemo(() => Math.max(0, price - discount), [price, discount])

  if (price <= 0) return null

  return (
    <div className="space-y-2" data-testid="lp-coupon-summary">
      {/* Campo de cupom */}
      {!coupon && (
        <div>
          <label
            htmlFor="lp-coupon-input"
            className="mb-1 block text-[11px] font-black uppercase tracking-wider text-violet-900"
          >
            Cupom de desconto
          </label>
          <div className="flex gap-2">
            <input
              id="lp-coupon-input"
              type="text"
              value={typedCoupon}
              onChange={(e) => onTypedCouponChange(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  onApply()
                }
              }}
              placeholder="Ex.: BEMVINDO10"
              autoComplete="off"
              className="h-10 min-h-[40px] w-full min-w-0 flex-1 rounded-lg border-2 border-violet-200 bg-white px-3 text-sm font-bold text-violet-950 placeholder:font-normal placeholder:text-violet-300 focus:border-violet-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-violet-600"
            />
            <button
              type="button"
              onClick={onApply}
              disabled={applying || !typedCoupon.trim()}
              className="inline-flex h-10 min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-black uppercase tracking-wide text-white disabled:opacity-50"
              style={{ backgroundColor: accentColor }}
            >
              {applying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <BadgePercent className="h-4 w-4" />
              )}
              {applying ? 'Validando…' : 'Aplicar'}
            </button>
          </div>
          {feedback.state === 'invalid' && (
            <p
              role="alert"
              className="mt-1.5 flex items-start gap-1.5 text-[11px] font-bold text-red-600"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {feedback.message}
            </p>
          )}
        </div>
      )}

      {/* Resumo do pedido com desconto aplicado */}
      {coupon && (
        <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50/60 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Cupom {coupon.code} aplicado
            </span>
            <button
              type="button"
              onClick={onRemove}
              className="min-h-[40px] rounded-md px-2 text-[11px] font-black uppercase text-emerald-700 underline hover:text-emerald-900"
            >
              Remover
            </button>
          </div>
          <dl className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <dt className="font-bold text-violet-900">Preço</dt>
              <dd className="font-bold text-violet-950">{formatBRL(price)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="font-bold text-emerald-700">
                Desconto (
                {coupon.discount_type === 'percentage' ? `${coupon.discount_value}%` : 'fixo'})
              </dt>
              <dd className="font-bold text-emerald-700">− {formatBRL(discount)}</dd>
            </div>
            <div className="flex items-center justify-between border-t border-emerald-200 pt-1">
              <dt className="text-sm font-black text-violet-950">Total</dt>
              <dd className="text-base font-black text-violet-950">{formatBRL(total)}</dd>
            </div>
          </dl>
          <p className="mt-1.5 text-[10px] text-muted-foreground">
            O valor com desconto é o que será cobrado no pagamento.
          </p>
        </div>
      )}
    </div>
  )
}
