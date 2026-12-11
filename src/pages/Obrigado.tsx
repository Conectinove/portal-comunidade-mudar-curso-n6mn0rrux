// src/pages/Obrigado.tsx — FRENTE 2: página pública de agradecimento pós-compra (/obrigado).
// Acessada com o token do pagamento (?token=<asaas_payment_id ou id de course_payments>),
// consulta o hook obrigado_payment.js (GET /backend/v1/payments/public-summary?ref=...)
// e mostra curso, valor e forma de pagamento — sem login e sem expor dados de terceiros.
// Estados: carregando (skeleton) · não encontrado · pendente (Pix/boleto compensando)
// · confirmado (resumo + CTA para a área do aluno).

import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Clock, BookOpen, SearchX, ShieldCheck, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'
import { PageShell, PortalCard, SkeletonCardRows } from '@/components/design/PortalPrimitives'
import { BrandLogo } from '@/components/common/BrandLogo'
import { formatBRL } from '@/lib/utils'
import { getPublicPaymentSummary, type PublicPaymentSummary } from '@/services/paymentPublic'

type LoadState =
  | { kind: 'loading' }
  | { kind: 'missing' }
  | { kind: 'error' }
  | { kind: 'ready'; payment: PublicPaymentSummary }

const METHOD_LABEL: Record<string, string> = {
  pix: 'Pix',
  boleto: 'Boleto bancário',
  cartao: 'Cartão de crédito',
}

function methodLabel(method: string): string {
  return METHOD_LABEL[method] || 'Pagamento'
}

/** Bloco comum: logo do portal + moldura da página. */
function ObrigadoShell({ children }: { children: React.ReactNode }) {
  return (
    <PageShell className="max-w-lg pt-6 sm:pt-10">
      <div className="mb-4 flex justify-center">
        <BrandLogo size="md" interactive={false} animateEntrance={false} />
      </div>
      {children}
    </PageShell>
  )
}

/** Estado 1: carregando — skeleton na altura aproximada do card final. */
function ObrigadoLoading() {
  return (
    <ObrigadoShell>
      <PortalCard className="p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Skeleton className="h-12 w-12 rounded-full" />
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3 w-56" />
        </div>
        <div className="mt-6 space-y-3">
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
          <Skeleton className="h-10 w-full rounded-xl" />
        </div>
      </PortalCard>
    </ObrigadoShell>
  )
}

/** Estado 2: token ausente ou pagamento não encontrado — sem dados de ninguém. */
function ObrigadoNotFound({ hasToken }: { hasToken: boolean }) {
  return (
    <ObrigadoShell>
      <PortalCard className="p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-muted">
            <SearchX className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-black">Pagamento não localizado</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            {hasToken
              ? 'Não encontramos uma compra para este link. Confira se o endereço está completo, exatamente como você recebeu.'
              : 'Este link precisa do código da compra. Abra o link que você recebeu após finalizar o pagamento.'}
          </p>
          <Button asChild className="mt-3">
            <Link to="/planos-e-cursos">Ver cursos disponíveis</Link>
          </Button>
        </div>
      </PortalCard>
    </ObrigadoShell>
  )
}

/** Estado 3: pagamento pendente — Pix/boleto ainda compensando (com instruções para pagar). */
function ObrigadoPending({ payment }: { payment: PublicPaymentSummary }) {
  const isBoleto = payment.method === 'boleto'
  const instr = payment.instructions
  const [copied, setCopied] = useState(false)

  const copyPix = () => {
    if (!instr?.pix_payload) return
    navigator.clipboard
      .writeText(instr.pix_payload)
      .then(() => {
        setCopied(true)
        toast.success('Código Pix copiado!')
      })
      .catch(() => toast.error('Não foi possível copiar o código Pix.'))
  }

  return (
    <ObrigadoShell>
      <PortalCard className="border-amber-300/60 bg-amber-50/40 p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-amber-100">
            <Clock className="h-6 w-6 text-amber-600" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-black">Pedido recebido — pagamento em processamento</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            {isBoleto
              ? 'Recebemos seu pedido de boleto. A compensação bancária leva até 2 dias úteis; assim que confirmar, seu acesso é liberado automaticamente.'
              : 'Recebemos seu pedido Pix. Se você ainda não pagou, use o código abaixo; se já pagou, a compensação pode levar alguns minutos e o acesso é liberado automaticamente.'}
          </p>
        </div>

        {/* Instruções de pagamento do próprio comprador (protegidas pelo token) */}
        {!isBoleto && instr?.pix_qrcode_image && (
          <img
            src={instr.pix_qrcode_image}
            alt="QR Code Pix para pagamento"
            width={200}
            height={200}
            loading="lazy"
            className="mx-auto mt-4 rounded-xl border border-amber-200 bg-white p-1"
          />
        )}
        {!isBoleto && instr?.pix_payload && (
          <div className="mt-3 space-y-2">
            <p className="mx-auto max-w-sm break-all rounded-lg bg-slate-50 p-2 font-mono text-[11px] text-slate-600">
              {instr.pix_payload}
            </p>
            <div className="flex justify-center">
              <Button
                type="button"
                onClick={copyPix}
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                {copied ? 'Copiado!' : 'Copiar código Pix'}
              </Button>
            </div>
          </div>
        )}
        {isBoleto && instr?.bank_slip_code && (
          <p className="mx-auto mt-3 max-w-sm break-all rounded-lg bg-slate-50 p-2 font-mono text-[11px] text-slate-600">
            Linha digitável: {instr.bank_slip_code}
          </p>
        )}
        {isBoleto && instr?.bank_slip_url && (
          <div className="mt-2 flex justify-center">
            <Button asChild variant="outline" size="sm" className="text-xs">
              <a href={instr.bank_slip_url} target="_blank" rel="noopener noreferrer">
                Abrir boleto em PDF
              </a>
            </Button>
          </div>
        )}

        <PaymentSummaryCard payment={payment} className="mt-5" />
        <p className="mt-4 text-center text-[11px] text-muted-foreground">
          Guarde esta página: ela mostra o status atualizado da sua compra.
        </p>
      </PortalCard>
    </ObrigadoShell>
  )
}

/** Estado 4: pagamento confirmado — resumo + CTA para o curso / área do aluno. */
function ObrigadoConfirmed({ payment }: { payment: PublicPaymentSummary }) {
  const courseHref = payment.course?.id ? `/curso/${payment.course.id}` : '/planos-e-cursos'
  return (
    <ObrigadoShell>
      <PortalCard className="border-emerald-300/60 bg-emerald-50/40 p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-emerald-100">
            <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-black">Obrigado! Pagamento confirmado</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            Sua matrícula foi registrada. Bem-vindo(a) à Comunidade MudarCurso!
          </p>
        </div>
        <PaymentSummaryCard payment={payment} className="mt-5" />
        <div className="mt-5 flex flex-col items-center gap-2">
          <Button asChild className="w-full">
            <Link to={courseHref}>
              <BookOpen className="mr-1.5 h-4 w-4" aria-hidden="true" />
              Acessar meu curso
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link to="/aluno">Ir para a área do aluno</Link>
          </Button>
        </div>
      </PortalCard>
    </ObrigadoShell>
  )
}

/** Resumo em comum entre pendente e confirmado: curso, valor e forma de pagamento. */
function PaymentSummaryCard({
  payment,
  className,
}: {
  payment: PublicPaymentSummary
  className?: string
}) {
  return (
    <dl className={'divide-y rounded-2xl border bg-card text-sm ' + (className ? className : '')}>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <dt className="shrink-0 text-xs font-semibold text-muted-foreground">Curso</dt>
        <dd className="min-w-0 text-right font-bold">
          {payment.course?.title || 'Curso MudarCurso'}
        </dd>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <dt className="shrink-0 text-xs font-semibold text-muted-foreground">Valor</dt>
        <dd className="text-right font-bold">{formatBRL(payment.amount || 0)}</dd>
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <dt className="shrink-0 text-xs font-semibold text-muted-foreground">Forma de pagamento</dt>
        <dd className="text-right">
          <Badge variant="outline" className="font-semibold">
            {methodLabel(payment.method)}
          </Badge>
        </dd>
      </div>
      {payment.coupon_code ? (
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <dt className="shrink-0 text-xs font-semibold text-muted-foreground">Cupom</dt>
          <dd className="text-right text-xs font-bold text-emerald-700">
            {payment.coupon_code}
            {payment.coupon_discount > 0 ? ` (−${formatBRL(payment.coupon_discount)})` : ''}
          </dd>
        </div>
      ) : null}
      {payment.status === 'confirmed' && (
        <div className="flex items-center justify-center gap-1.5 px-4 py-2.5 text-[11px] text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Pagamento verificado — matrícula garantida
        </div>
      )}
    </dl>
  )
}

export default function ObrigadoPage() {
  const [params] = useSearchParams()
  const token = (params.get('token') || '').trim()
  const [state, setState] = useState<LoadState>({ kind: 'loading' })

  useEffect(() => {
    let cancelled = false
    if (!token) {
      setState({ kind: 'missing' })
      return
    }
    setState({ kind: 'loading' })
    getPublicPaymentSummary(token)
      .then((res) => {
        if (cancelled) return
        if (res.found && res.payment) setState({ kind: 'ready', payment: res.payment })
        else setState({ kind: 'missing' })
      })
      .catch(() => {
        if (!cancelled) setState({ kind: 'missing' })
      })
    return () => {
      cancelled = true
    }
  }, [token])

  if (state.kind === 'loading') return <ObrigadoLoading />
  if (state.kind === 'missing') return <ObrigadoNotFound hasToken={Boolean(token)} />

  const { payment } = state
  if (payment.status === 'confirmed') return <ObrigadoConfirmed payment={payment} />
  if (payment.status === 'pending') return <ObrigadoPending payment={payment} />

  // expired / refunded / cancelled — não é sucesso nem "aguardando": trata como não encontrado
  // para não sugerir acesso liberado, mas com a mensagem honesta do status.
  return (
    <ObrigadoShell>
      <PortalCard className="p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-muted">
            <SearchX className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
          </div>
          <h1 className="text-lg font-black">Pagamento não confirmado</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            Esta compra não está ativa (status: {payment.status}). Se você acha que isso é um erro,
            fale com o suporte informando o código da compra.
          </p>
          <Button asChild className="mt-3">
            <Link to="/planos-e-cursos">Ver cursos disponíveis</Link>
          </Button>
        </div>
      </PortalCard>
    </ObrigadoShell>
  )
}
