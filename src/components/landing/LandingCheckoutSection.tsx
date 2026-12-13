// src/components/landing/LandingCheckoutSection.tsx
// FRENTE D: checkout Asaas público da landing (/lp/:slug).
// Chama o hook asaas_lp_checkout.js (rota pública /backend/v1/asaas/lp-checkout)
// que grava course_payments com user+course preenchidos para o webhook ativar a matrícula.

import { useMemo, useState } from 'react'
import {
  createLandingCheckout,
  validateLandingCoupon,
  type LandingCheckoutResponse,
} from '@/services/landingPages'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Loader2, Lock, CheckCircle2, Copy } from 'lucide-react'
import { toast } from 'sonner'
import {
  LandingCouponSummary,
  type LandingCouponFeedback,
} from '@/components/landing/LandingCouponSummary'
import {
  LandingCardForm,
  EMPTY_CARD_DATA,
  parseCardExpiry,
  validateCardFields,
  type CardFormData,
} from '@/components/landing/LandingCardForm'

type CheckoutStep = 'form' | 'pix' | 'boleto' | 'card_ok'
type PaymentMethod = 'pix' | 'boleto' | 'credito'

interface Props {
  landingSlug: string
  landingId?: string
  accentColor: string
  priceDisplay?: string
  priceNumeric?: number
  ctaText: string
}

export function LandingCheckoutSection({
  landingSlug,
  accentColor,
  priceDisplay,
  priceNumeric,
  ctaText,
}: Props) {
  const [step, setStep] = useState<CheckoutStep>('form')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [cpf, setCpf] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('pix')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<LandingCheckoutResponse | null>(null)
  // FRENTE 3: cartão de crédito (número/validade/CVV/titular/CEP/telefone + parcelas)
  const [cardData, setCardData] = useState<CardFormData>(EMPTY_CARD_DATA)
  const [installments, setInstallments] = useState(1)

  // FRENTE 1: cupom de desconto (validação real via /backend/v1/coupons/validate)
  const basePrice = priceNumeric ?? 0
  const [typedCoupon, setTypedCoupon] = useState('')
  const [applyingCoupon, setApplyingCoupon] = useState(false)
  const [couponFeedback, setCouponFeedback] = useState<LandingCouponFeedback>({
    state: 'idle',
    message: '',
  })
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string
    discount_type: 'percentage' | 'fixed'
    discount_value: number
    calculated_discount: number
  } | null>(null)

  const handleApplyCoupon = async () => {
    const code = typedCoupon.trim().toUpperCase()
    if (!code || basePrice <= 0) return
    setApplyingCoupon(true)
    setCouponFeedback({ state: 'idle', message: '' })
    const res = await validateLandingCoupon(code, landingSlug, basePrice)
    setApplyingCoupon(false)
    if (!res.valid) {
      setAppliedCoupon(null)
      setCouponFeedback({ state: 'invalid', message: res.message || 'Cupom inválido.' })
      return
    }
    setAppliedCoupon({
      code: res.code || code,
      discount_type: res.discount_type || 'percentage',
      discount_value: res.discount_value || 0,
      calculated_discount: res.calculated_discount || 0,
    })
    setCouponFeedback({ state: 'valid', message: '' })
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null)
    setTypedCoupon('')
    setCouponFeedback({ state: 'idle', message: '' })
  }

  const discountAmount = useMemo(() => appliedCoupon?.calculated_discount ?? 0, [appliedCoupon])
  const finalPrice = useMemo(
    () => Math.max(0, basePrice - discountAmount),
    [basePrice, discountAmount],
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || cpf.replace(/\D/g, '').length !== 11) {
      toast.error('Preencha nome, e-mail e CPF válidos (11 dígitos).')
      return
    }
    if (method === 'credito') {
      const cardError = validateCardFields(cardData)
      if (cardError) {
        toast.error(cardError)
        return
      }
      const parsedExpiry = parseCardExpiry(cardData.card_expiry)
      if (!parsedExpiry) {
        toast.error('Validade do cartão incompleta.')
        return
      }
    }
    setSubmitting(true)
    try {
      const expiry = method === 'credito' ? parseCardExpiry(cardData.card_expiry) : null
      const res = await createLandingCheckout({
        landing_slug: landingSlug,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        cpf: cpf,
        payment_method: method,
        coupon: appliedCoupon?.code,
        ...(method === 'credito' && expiry
          ? {
              installments,
              card_holder_name: cardData.card_holder_name.trim(),
              card_number: cardData.card_number.replace(/\D/g, ''),
              card_expiry_month: expiry.month,
              card_expiry_year: expiry.year,
              card_ccv: cardData.card_ccv.replace(/\D/g, ''),
              postal_code: cardData.postal_code.replace(/\D/g, ''),
              address_number: cardData.address_number.trim(),
              phone: cardData.phone.replace(/\D/g, ''),
            }
          : {}),
      })
      setResult(res)
      // Se o backend rejeitou o cupom na hora de cobrar (expirou, esgotou…),
      // avisa com clareza — a cobrança segue com o valor cheio, sem desconto fingido.
      if (res.coupon_rejected) {
        toast.warning(
          res.coupon_rejected.message || 'Cupom não pôde ser aplicado; valor cheio cobrado.',
        )
        setAppliedCoupon(null)
        setTypedCoupon(res.coupon_rejected.code || '')
        setCouponFeedback({
          state: 'invalid',
          message: res.coupon_rejected.message || 'Cupom não pôde ser aplicado.',
        })
      }
      // Cartão: processamento imediato — mostra a fatura (invoiceUrl) na própria landing
      // em vez de redirecionar (o pagador precisa ver o comprovante do parcelamento).
      if (method === 'credito') {
        if (res.success) {
          setStep('card_ok')
          toast.success(
            installments > 1 ? `Pagamento aprovado em ${installments}x!` : 'Pagamento aprovado!',
          )
          return
        }
        // res.success false: mensagem do backend (recusa) já vem em res.message
        toast.error(res.message || 'Pagamento recusado. Verifique os dados do cartão.')
        return
      }
      // FRENTE 2: pós-compra cai na página /obrigado com o token da cobrança
      // (asaas_payment_id — o mesmo ref que o hook public-summary aceita),
      // que mostra curso/valor/forma de pagamento e o status em tempo real.
      const obrigadoToken = res.asaas?.payment_id || res.payment_id || ''
      if (obrigadoToken) {
        window.location.assign(`/obrigado?token=${encodeURIComponent(obrigadoToken)}`)
        return
      }
      // Fallback raro (cobrança sem id): mantém o fluxo antigo na própria landing.
      setStep(method === 'pix' ? 'pix' : 'boleto')
      toast.success('Cobrança gerada! Conclua o pagamento para liberar sua matrícula.')
    } catch (err) {
      const msg = (err as { message?: string })?.message || 'Erro ao iniciar o pagamento.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const copyPix = () => {
    if (result?.asaas?.pix_payload) {
      navigator.clipboard.writeText(result.asaas.pix_payload)
      toast.success('Código Pix copiado!')
    }
  }

  // ---- PASSO 2: PIX / BOLETO GERADOS ----
  if (step === 'pix' && result) {
    return (
      <div
        id="checkout"
        className="max-w-xl mx-auto p-8 rounded-3xl bg-white border-2 shadow-2xl space-y-5 text-center"
        style={{ borderColor: accentColor }}
      >
        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-black text-violet-950">Pagamento Pix gerado</h3>
        <p className="text-xs text-violet-800/80">
          Valor: <strong>{result.amount ? `R$ ${result.amount.toFixed(2)}` : '—'}</strong> ·
          Vencimento: {result.due_date}
        </p>
        {result.asaas?.pix_qrcode_image && (
          <img
            src={result.asaas.pix_qrcode_image}
            alt="QR Code Pix"
            width={200}
            height={200}
            className="mx-auto rounded-xl border border-violet-100"
          />
        )}
        {result.asaas?.pix_payload && (
          <div className="space-y-2">
            <p className="text-[11px] text-slate-500 break-all px-2 max-h-20 overflow-auto font-mono bg-slate-50 rounded-lg p-2">
              {result.asaas.pix_payload}
            </p>
            <Button type="button" onClick={copyPix} variant="outline" className="gap-1.5 text-xs">
              <Copy className="h-3.5 w-3.5" /> Copiar código Pix
            </Button>
          </div>
        )}
        <p className="text-[11px] text-slate-500">
          Após o pagamento, a matrícula no curso é ativada automaticamente.
        </p>
      </div>
    )
  }

  if (step === 'boleto' && result) {
    return (
      <div
        id="checkout"
        className="max-w-xl mx-auto p-8 rounded-3xl bg-white border-2 shadow-2xl space-y-5 text-center"
        style={{ borderColor: accentColor }}
      >
        <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-black text-violet-950">Boleto gerado</h3>
        <p className="text-xs text-violet-800/80">
          Valor: <strong>{result.amount ? `R$ ${result.amount.toFixed(2)}` : '—'}</strong> ·
          Vencimento: {result.due_date}
        </p>
        {result.asaas?.bank_slip_code && (
          <p className="text-[11px] font-mono break-all bg-slate-50 rounded-lg p-2">
            Linha digitável: {result.asaas.bank_slip_code}
          </p>
        )}
        {result.asaas?.bank_slip_url && (
          <a
            href={result.asaas.bank_slip_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 underline"
          >
            Abrir boleto em PDF
          </a>
        )}
        <p className="text-[11px] text-slate-500">
          A matrícula é ativada automaticamente após a compensação do boleto (até 2 dias úteis).
        </p>
      </div>
    )
  }

  // ---- PASSO 2: CARTÃO APROVADO (comprovante com a fatura) ----
  if (step === 'card_ok' && result) {
    return (
      <div
        id="checkout"
        className="max-w-xl mx-auto p-8 rounded-3xl bg-white border-2 shadow-2xl space-y-5 text-center"
        style={{ borderColor: accentColor }}
      >
        <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-black text-violet-950">Pagamento aprovado!</h3>
        <p className="text-xs text-violet-800/80">
          {installments > 1
            ? `Parcelado em ${installments}x de R$ ${(result.amount / installments).toFixed(2)}`
            : 'Pagamento à vista confirmado'}{' '}
          · Total: <strong>R$ {result.amount.toFixed(2)}</strong>
        </p>
        {result.asaas?.invoice_url && (
          <a
            href={result.asaas.invoice_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 underline"
          >
            Ver fatura completa no Asaas
          </a>
        )}
        <p className="text-[11px] text-slate-500">
          Sua matrícula no curso já está sendo liberada. Acesse a comunidade para começar.
        </p>
      </div>
    )
  }

  // ---- PASSO 1: FORMULÁRIO DE COMPRA ----
  return (
    <section
      id="checkout"
      className="max-w-xl mx-auto p-7 sm:p-10 rounded-3xl bg-white border-2 shadow-2xl space-y-5 text-center"
      style={{ borderColor: accentColor }}
    >
      <div>
        <span
          className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider mb-2"
          style={{ backgroundColor: `${accentColor}1a`, color: accentColor }}
        >
          Compra Segura
        </span>
        <h3 className="text-2xl font-black text-violet-950">Finalizar Matrícula</h3>
        {priceDisplay && <p className="text-xs text-violet-800/80 mt-1">{priceDisplay}</p>}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div>
          <label
            htmlFor="lp-checkout-nome"
            className="block text-xs font-bold text-violet-950 mb-1"
          >
            Nome Completo *
          </label>
          <Input
            id="lp-checkout-nome"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: João Pedro Silveira"
            className="rounded-xl text-xs py-5 border-violet-200"
          />
        </div>
        <div>
          <label
            htmlFor="lp-checkout-email"
            className="block text-xs font-bold text-violet-950 mb-1"
          >
            E-mail *
          </label>
          <Input
            id="lp-checkout-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@exemplo.com"
            className="rounded-xl text-xs py-5 border-violet-200"
          />
        </div>
        <div>
          <label htmlFor="lp-checkout-cpf" className="block text-xs font-bold text-violet-950 mb-1">
            CPF (somente números) *
          </label>
          <Input
            id="lp-checkout-cpf"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            required
            maxLength={14}
            value={cpf}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 11)
              const p1 = digits.slice(0, 3)
              const p2 = digits.slice(3, 6)
              const p3 = digits.slice(6, 9)
              const p4 = digits.slice(9, 11)
              setCpf([p1, p2, p3].filter(Boolean).join('.') + (p4 ? `-${p4}` : ''))
            }}
            placeholder="000.000.000-00"
            className="rounded-xl text-xs py-5 border-violet-200"
          />
        </div>
        <div>
          <span className="block text-xs font-bold text-violet-950 mb-1">Forma de pagamento</span>
          <div className="grid grid-cols-3 gap-2">
            {(['pix', 'boleto', 'credito'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={method === m}
                onClick={() => setMethod(m)}
                className={`py-3 rounded-xl text-xs font-bold border-2 transition ${
                  method === m
                    ? 'border-violet-600 bg-violet-50 text-violet-800'
                    : 'border-slate-200 text-slate-500 hover:border-violet-200'
                }`}
              >
                {m === 'pix' ? 'Pix' : m === 'boleto' ? 'Boleto' : 'Cartão de crédito'}
              </button>
            ))}
          </div>
        </div>

        {/* FRENTE 3: formulário do cartão + parcelamento (só quando Cartão selecionado) */}
        {method === 'credito' && (
          <LandingCardForm
            data={cardData}
            onChange={setCardData}
            installments={installments}
            onInstallmentsChange={setInstallments}
            finalPrice={finalPrice}
            accentColor={accentColor}
          />
        )}

        {/* FRENTE 1: CUPOM + RESUMO DO PEDIDO (com desconto aplicado ao valor) */}
        <LandingCouponSummary
          price={basePrice}
          coupon={appliedCoupon}
          feedback={couponFeedback}
          typedCoupon={typedCoupon}
          onTypedCouponChange={setTypedCoupon}
          onApply={handleApplyCoupon}
          onRemove={handleRemoveCoupon}
          applying={applyingCoupon}
          accentColor={accentColor}
        />

        <Button
          type="submit"
          disabled={submitting}
          className="w-full py-6 rounded-2xl font-black text-xs uppercase tracking-wider text-white shadow-xl hover:opacity-95 transition mt-2"
          style={{ backgroundColor: accentColor }}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            ctaText || 'GERAR PAGAMENTO AGORA'
          )}
        </Button>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
          <Lock className="h-3 w-3 text-emerald-600" />
          <span>Pagamento processado via Asaas de forma 100% segura.</span>
        </div>
      </form>
    </section>
  )
}
