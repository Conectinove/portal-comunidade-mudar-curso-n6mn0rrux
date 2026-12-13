// src/components/landing/LandingPlanSubscribeSection.tsx
// FRENTE 2: botão/fluxo "Assinar R$ 49,90/mês" na landing — cria cliente + assinatura
// mensal recorrente no Asaas via hook asaas_plan_subscription.js.

import { useState } from 'react'
import { CheckCircle2, Copy, Loader2, Lock } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { subscribeToPlan, PLAN_PRICE_LABEL } from '@/services/planSubscription'

type Step = 'form' | 'pix' | 'boleto' | 'sub_ok'

interface Props {
  accentColor: string
}

export function LandingPlanSubscribeSection({ accentColor }: Props) {
  const [step, setStep] = useState<Step>('form')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [cpf, setCpf] = useState('')
  const [method, setMethod] = useState<'pix' | 'boleto' | 'credito'>('pix')
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<Awaited<ReturnType<typeof subscribeToPlan>> | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || cpf.replace(/\D/g, '').length !== 11) {
      toast.error('Preencha nome, e-mail e CPF válidos (11 dígitos).')
      return
    }
    setSubmitting(true)
    try {
      const res = await subscribeToPlan({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        cpf,
        payment_method: method,
      })
      if (!res.success) {
        toast.error(res.message || 'Não foi possível criar a assinatura.')
        return
      }
      setResult(res)
      if (method === 'credito') {
        setStep('sub_ok')
        toast.success('Assinatura criada! Acesso liberado aos cursos inclusos.')
      } else {
        setStep(method === 'pix' ? 'pix' : 'boleto')
        toast.success('Assinatura criada! Pague a primeira cobrança para liberar o acesso.')
      }
    } catch (err) {
      toast.error((err as { message?: string })?.message || 'Erro ao assinar o plano.')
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

  if (step === 'pix' && result) {
    return (
      <div
        id="plano-assinatura"
        className="mx-auto max-w-xl space-y-5 rounded-3xl border-2 bg-white p-8 text-center shadow-2xl"
        style={{ borderColor: accentColor }}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-black text-violet-950">Assinatura criada!</h3>
        <p className="text-xs text-violet-800/80">
          Pague a primeira cobrança ({PLAN_PRICE_LABEL}) para liberar o acesso aos cursos inclusos.
        </p>
        {result.asaas?.pix_qrcode_image && (
          <img
            src={result.asaas.pix_qrcode_image}
            alt="QR Code Pix da assinatura"
            width={200}
            height={200}
            className="mx-auto rounded-xl border border-violet-100"
          />
        )}
        {result.asaas?.pix_payload && (
          <div className="space-y-2">
            <p className="max-h-20 overflow-auto rounded-lg bg-slate-50 p-2 px-2 font-mono text-[11px] break-all text-slate-500">
              {result.asaas.pix_payload}
            </p>
            <Button type="button" onClick={copyPix} variant="outline" className="gap-1.5 text-xs">
              <Copy className="h-3.5 w-3.5" /> Copiar código Pix
            </Button>
          </div>
        )}
      </div>
    )
  }

  if (step === 'boleto' && result) {
    return (
      <div
        id="plano-assinatura"
        className="mx-auto max-w-xl space-y-5 rounded-3xl border-2 bg-white p-8 text-center shadow-2xl"
        style={{ borderColor: accentColor }}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-black text-violet-950">Assinatura criada!</h3>
        <p className="text-xs text-violet-800/80">
          Pague o boleto ({PLAN_PRICE_LABEL}) para liberar o acesso aos cursos inclusos.
        </p>
        {result.asaas?.bank_slip_code && (
          <p className="rounded-lg bg-slate-50 p-2 font-mono text-[11px] break-all">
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
      </div>
    )
  }

  if (step === 'sub_ok') {
    return (
      <div
        id="plano-assinatura"
        className="mx-auto max-w-xl space-y-5 rounded-3xl border-2 bg-white p-8 text-center shadow-2xl"
        style={{ borderColor: accentColor }}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="text-xl font-black text-violet-950">Assinatura ativa! 🎉</h3>
        <p className="text-xs text-violet-800/80">
          {PLAN_PRICE_LABEL} · renovação automática mensal. Os cursos inclusos já estão liberados na
          sua conta.
        </p>
        {result?.asaas?.invoice_url && (
          <a
            href={result.asaas.invoice_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 underline"
          >
            Ver fatura no Asaas
          </a>
        )}
      </div>
    )
  }

  return (
    <section
      id="plano-assinatura"
      className="mx-auto max-w-xl space-y-5 rounded-3xl border-2 bg-white p-7 text-center shadow-2xl sm:p-10"
      style={{ borderColor: accentColor }}
    >
      <div>
        <span
          className="mb-2 inline-block rounded-full px-3 py-1 text-[10px] font-black tracking-wider uppercase"
          style={{ backgroundColor: `${accentColor}1a`, color: accentColor }}
        >
          Plano de assinatura
        </span>
        <h3 className="text-2xl font-black text-violet-950">Assinar {PLAN_PRICE_LABEL}</h3>
        <p className="mt-1 text-xs text-violet-800/80">
          Acesso a todos os cursos marcados como inclusos no plano. Cancele quando quiser.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div>
          <label htmlFor="lp-plan-nome" className="mb-1 block text-xs font-bold text-violet-950">
            Nome Completo *
          </label>
          <Input
            id="lp-plan-nome"
            type="text"
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: João Pedro Silveira"
            className="rounded-xl border-violet-200 py-5 text-xs"
          />
        </div>
        <div>
          <label htmlFor="lp-plan-email" className="mb-1 block text-xs font-bold text-violet-950">
            E-mail *
          </label>
          <Input
            id="lp-plan-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nome@exemplo.com"
            className="rounded-xl border-violet-200 py-5 text-xs"
          />
        </div>
        <div>
          <label htmlFor="lp-plan-cpf" className="mb-1 block text-xs font-bold text-violet-950">
            CPF (somente números) *
          </label>
          <Input
            id="lp-plan-cpf"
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
            className="rounded-xl border-violet-200 py-5 text-xs"
          />
        </div>
        <div>
          <span className="mb-1 block text-xs font-bold text-violet-950">Forma de pagamento</span>
          <div className="grid grid-cols-3 gap-2">
            {(['pix', 'boleto', 'credito'] as const).map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={method === m}
                onClick={() => setMethod(m)}
                className={`rounded-xl border-2 py-3 text-xs font-bold transition ${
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

        <Button
          type="submit"
          disabled={submitting}
          className="mt-2 w-full rounded-2xl py-6 font-black text-xs tracking-wider uppercase text-white shadow-xl transition hover:opacity-95"
          style={{ backgroundColor: accentColor }}
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            `ASSINAR ${PLAN_PRICE_LABEL}`
          )}
        </Button>

        <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-slate-500">
          <Lock className="h-3 w-3 text-emerald-600" />
          <span>Cobrança recorrente via Asaas. Cancele quando quiser.</span>
        </div>
      </form>
    </section>
  )
}

export default LandingPlanSubscribeSection
