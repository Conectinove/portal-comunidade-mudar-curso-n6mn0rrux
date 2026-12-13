import type React from 'react'
import { CheckCircle2, Loader2, Tag, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export type LandingCouponFeedback =
  | { state: 'idle' | 'valid'; message: string }
  | { state: 'invalid'; message: string }

interface AppliedCoupon {
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  calculated_discount: number
}

interface Props {
  price: number
  coupon: AppliedCoupon | null
  feedback: LandingCouponFeedback
  typedCoupon: string
  applying: boolean
  onTypedCouponChange: (v: string) => void
  onApply: () => void
  onRemove: () => void
  accentColor: string
}

function formatBrl(v: number): string {
  return (Number(v) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function LandingCouponSummary({
  price,
  coupon,
  feedback,
  typedCoupon,
  applying,
  onTypedCouponChange,
  onApply,
  onRemove,
  accentColor,
}: Props) {
  const discount = coupon?.calculated_discount ?? 0
  const total = Math.max(0, (Number(price) || 0) - discount)
  const hasCoupon = Boolean(coupon)

  return (
    <div className="rounded-2xl border border-violet-100 bg-violet-50/40 p-3 space-y-2">
      {/* Campo de cupom — sempre visível quando não há cupom aplicado */}
      {!hasCoupon && (
        <div>
          <label
            htmlFor="lp-checkout-cupom"
            className="mb-1 block text-xs font-bold text-violet-950"
          >
            Cupom de desconto
          </label>
          <div className="flex gap-2">
            <Input
              id="lp-checkout-cupom"
              type="text"
              autoComplete="off"
              value={typedCoupon}
              onChange={(e) => onTypedCouponChange(e.target.value.toUpperCase())}
              onKeyDown={(e: React.KeyboardEvent) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  onApply()
                }
              }}
              placeholder="Ex: BEMVINDO10"
              aria-label="Código do cupom de desconto"
              className="rounded-xl border-violet-200 text-xs py-4 uppercase"
            />
            <Button
              type="button"
              onClick={onApply}
              disabled={applying || !typedCoupon.trim()}
              className="rounded-xl px-4 text-xs font-bold text-white"
              style={{ backgroundColor: accentColor }}
              aria-label="Aplicar cupom de desconto"
            >
              {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Aplicar'}
            </Button>
          </div>
          {feedback.state === 'invalid' && (
            <p role="alert" className="mt-1 text-[11px] font-bold text-red-600">
              {feedback.message}
            </p>
          )}
          {feedback.state === 'valid' && (
            <p className="mt-1 text-[11px] font-bold text-emerald-600">Cupom aplicado!</p>
          )}
        </div>
      )}

      {/* Cupom aplicado — chip removível */}
      {hasCoupon && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Cupom {coupon!.code}
          </span>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remover cupom ${coupon!.code}`}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 underline"
          >
            <X className="h-3 w-3" /> remover
          </button>
        </div>
      )}

      {/* Resumo do pagamento */}
      <div className="space-y-1 border-t border-violet-100 pt-2">
        {hasCoupon && (
          <>
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Valor original</span>
              <span className="line-through">{formatBrl(price)}</span>
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-emerald-600">
              <span className="inline-flex items-center gap-1">
                <Tag className="h-3 w-3" /> Desconto ({coupon!.code})
              </span>
              <span>-{formatBrl(discount)}</span>
            </div>
          </>
        )}
        <div className="flex items-center justify-between text-sm font-black text-violet-950">
          <span>Total</span>
          <span>{formatBrl(total)}</span>
        </div>
      </div>
    </div>
  )
}

export default LandingCouponSummary
