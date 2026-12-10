import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookMarked,
  CheckCircle2,
  Crown,
  Headset,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { toast } from 'sonner'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/contexts/AuthContext'
import { createPremiumSubscription } from '@/services/premiumPayments'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PageHeader, Surface } from '@/components/community/CommunityUI'

const PREMIUM_PRICE_BRL = 29.9 // R$ 29,90/mês — decisão do usuário
const PREMIUM_PRICE_LABEL = 'R$ 29,90'

const BENEFITS = [
  {
    icon: BookMarked,
    title: 'Materiais exclusivos',
    description:
      'Desbloqueia os materiais de estudo marcados como Premium em /comunidade/materiais (apostilas, resumos e PDFs avançados).',
  },
  {
    icon: Award,
    title: 'Certificados diferenciados',
    description:
      'Certificados com o selo Premium para destacar sua jornada nos cursos e trilhas concluídos.',
  },
  {
    icon: Crown,
    title: 'Badge 👑 Premium',
    description:
      'Sua conta exibe o emblema Premium no perfil, no ranking de XP e em todo o portal da comunidade.',
  },
  {
    icon: Headset,
    title: 'Suporte prioritário',
    description:
      'Suporte com prioridade no atendimento para dúvidas, materiais e acompanhamento da sua meta de estudo.',
  },
  {
    icon: TrendingUp,
    title: 'Impulso na jornada',
    description:
      'Acompanhamento mais de perto pelo time pedagógico, com foco em constância e resultado.',
  },
  {
    icon: Sparkles,
    title: 'Novidades primeiro',
    description: 'Acesso antecipado a novidades, eventos e recursos lançados para a comunidade.',
  },
]

function isUserPremium(user: Record<string, unknown> | null | undefined): boolean {
  if (!user) return false
  if (user.role === 'estudante_premium') return true
  return Boolean((user as { is_premium?: boolean }).is_premium)
}

export default function PremiumPage() {
  const { user } = useAuth()
  const isAuthenticated = Boolean(user && pb.authStore.isValid)
  const premium = isUserPremium(user)

  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [cpf, setCpf] = useState('')
  const [method, setMethod] = useState<'pix' | 'cartao'>('pix')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!user) return
    setName((prev) => prev || user.name || '')
    setEmail((prev) => prev || user.email || '')
    if (!cpf) {
      const u = user as unknown as { cpf?: string }
      if (u.cpf) setCpf(u.cpf)
    }
  }, [user, cpf])

  // Redireciona para /login quando não autenticado tenta assinar
  const handleSubscribeClick = () => {
    if (!isAuthenticated) {
      toast.info('Faça login para assinar o Premium.')
      window.location.href = `/login?redirect=${encodeURIComponent('/comunidade/premium')}`
      return
    }
    setCheckoutOpen(true)
  }

  const handleCpfChange = (val: string) => {
    const raw = val.replace(/\D/g, '').slice(0, 11)
    if (raw.length <= 3) setCpf(raw)
    else if (raw.length <= 6) setCpf(`${raw.slice(0, 3)}.${raw.slice(3)}`)
    else if (raw.length <= 9) setCpf(`${raw.slice(0, 3)}.${raw.slice(3, 6)}.${raw.slice(6)}`)
    else setCpf(`${raw.slice(0, 3)}.${raw.slice(3, 6)}.${raw.slice(6, 9)}-${raw.slice(9)}`)
  }

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanCpf = cpf.replace(/\D/g, '')
    if (cleanCpf.length !== 11) {
      toast.error('Por favor, preencha um CPF válido com 11 dígitos.')
      return
    }
    setSubmitting(true)
    try {
      const res = await createPremiumSubscription({
        name: name.trim(),
        email: email.trim(),
        cpf: cleanCpf,
        method,
      })
      if (res.already_premium) {
        toast.success(res.message || 'Você já é Premium!')
        setCheckoutOpen(false)
        return
      }
      if (res.success && res.invoice_url) {
        toast.success(res.message || 'Assinatura criada! Abrindo o pagamento no Asaas...')
        window.open(res.invoice_url, '_blank', 'noopener')
        setCheckoutOpen(false)
      } else {
        toast.warning(res.message || 'Não foi possível criar a assinatura agora.')
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao criar a assinatura.'
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader
        eyebrow="COMUNIDADE MUDAR CURSO"
        title="Assinatura Premium"
        description="Eleve sua jornada de estudos: materiais exclusivos, certificados diferenciados, badge 👑 no ranking e suporte prioritário."
        action={
          <Button asChild variant="outline" size="sm" className="rounded-full text-xs font-bold">
            <Link to="/comunidade">Voltar à comunidade</Link>
          </Button>
        }
      />

      {/* Hero */}
      <Surface className="relative overflow-hidden p-8 text-center">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-violet-600/10 via-fuchsia-500/10 to-amber-400/10" />
        <div className="relative space-y-3">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-tr from-amber-400 to-violet-600 text-white shadow-lg">
            <Crown className="h-8 w-8" />
          </span>
          <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
            Assinatura <span className="text-violet-600 dark:text-violet-400">Premium</span> 👑
          </h2>
          <p className="mx-auto max-w-xl text-sm font-semibold text-muted-foreground">
            Tudo o que a comunidade oferece — e mais: materiais exclusivos, certificados com selo
            Premium, emblema 👑 no perfil e no ranking, e suporte prioritário para você chegar mais
            longe, mais rápido.
          </p>
          {premium && (
            <span className="mx-auto mt-1 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black uppercase tracking-wider text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Assinatura ativa
            </span>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {premium ? (
              <Button
                size="lg"
                disabled
                className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 font-black shadow-md"
              >
                <Crown className="mr-2 h-4 w-4" />
                Você já é Premium
              </Button>
            ) : (
              <Button
                size="lg"
                onClick={handleSubscribeClick}
                className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 font-black shadow-md hover:from-violet-700 hover:to-fuchsia-700"
              >
                <Crown className="mr-2 h-4 w-4" />
                Assinar Premium
              </Button>
            )}
            <Button asChild variant="outline" size="lg" className="rounded-full font-bold">
              <Link to="/comunidade/materiais">Ver materiais</Link>
            </Button>
          </div>
        </div>
      </Surface>

      {/* Grade de benefícios */}
      <section className="space-y-3">
        <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
          O que está incluído
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b) => (
            <Surface key={b.title} className="flex items-start gap-3 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                <b.icon className="h-5 w-5" />
              </span>
              <div>
                <h4 className="text-sm font-black">{b.title}</h4>
                <p className="mt-1 text-xs font-semibold text-muted-foreground">{b.description}</p>
              </div>
            </Surface>
          ))}
        </div>
      </section>

      {/* Planos */}
      <section className="space-y-3">
        <h3 className="text-sm font-black uppercase tracking-wider text-muted-foreground">
          Planos
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Surface className="flex flex-col gap-3 p-6">
            <div>
              <h4 className="text-lg font-black">Comunidade</h4>
              <p className="text-2xl font-black text-muted-foreground">Grátis</p>
            </div>
            <ul className="flex-1 space-y-2 text-xs font-semibold text-muted-foreground">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                Feed, grupos de estudo e ranking de XP
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                Materiais abertos e aulas publicadas
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                Missões, desafios e recompensas básicas
              </li>
            </ul>
            <Button asChild variant="outline" className="rounded-full font-bold">
              <Link to="/comunidade">Continuar grátis</Link>
            </Button>
          </Surface>

          <Surface className="relative flex flex-col gap-3 border-2 border-violet-400 p-6 dark:border-violet-600">
            <span className="absolute -top-3 right-4 rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-0.5 text-[10px] font-black uppercase text-white shadow">
              Recomendado
            </span>
            <div>
              <h4 className="text-lg font-black">
                Premium <span aria-hidden>👑</span>
              </h4>
              <div className="flex items-baseline gap-1.5">
                <p className="text-2xl font-black text-violet-600 dark:text-violet-400">
                  {PREMIUM_PRICE_LABEL}
                </p>
                <p className="text-xs font-bold text-muted-foreground">/mês</p>
              </div>
              <p className="text-[11px] font-semibold text-muted-foreground">
                Cobrança recorrente mensal via Asaas — cancele quando quiser.
              </p>
            </div>
            <ul className="flex-1 space-y-2 text-xs font-semibold text-muted-foreground">
              {BENEFITS.map((b) => (
                <li key={b.title} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-500" />
                  {b.title}
                </li>
              ))}
            </ul>
            {premium ? (
              <Button
                disabled
                className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 font-black"
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Assinatura ativa
              </Button>
            ) : (
              <Button
                onClick={handleSubscribeClick}
                className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 font-black hover:from-violet-700 hover:to-fuchsia-700"
              >
                <Crown className="mr-2 h-4 w-4" />
                Assinar por {PREMIUM_PRICE_LABEL}/mês
              </Button>
            )}
          </Surface>
        </div>
      </section>

      {/* Modal de checkout Asaas */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black">
              <Crown className="h-5 w-5 text-violet-600" />
              Assinar Premium — {PREMIUM_PRICE_LABEL}/mês
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              Cobrança recorrente mensal de {PREMIUM_PRICE_LABEL} processada com segurança pelo
              Asaas. Após o pagamento, seu acesso Premium é ativado automaticamente.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubscribe} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="premium-name" className="text-xs font-bold text-muted-foreground">
                Nome Completo
              </Label>
              <Input
                id="premium-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
                className="rounded-xl text-xs h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="premium-email" className="text-xs font-bold text-muted-foreground">
                E-mail
              </Label>
              <Input
                id="premium-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className="rounded-xl text-xs h-10"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="premium-cpf" className="text-xs font-bold text-muted-foreground">
                CPF (exigido pelo Asaas)
              </Label>
              <Input
                id="premium-cpf"
                required
                inputMode="numeric"
                value={cpf}
                onChange={(e) => handleCpfChange(e.target.value)}
                placeholder="000.000.000-00"
                className="rounded-xl text-xs h-10 font-mono"
              />
            </div>
            <fieldset className="space-y-1.5">
              <legend className="text-xs font-bold text-muted-foreground">
                Forma de pagamento
              </legend>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMethod('pix')}
                  aria-pressed={method === 'pix'}
                  className={`rounded-xl border p-3 text-left text-xs font-bold transition-all ${
                    method === 'pix'
                      ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40'
                      : 'border-border/80 hover:bg-muted/40'
                  }`}
                >
                  PIX — liberação imediata
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('cartao')}
                  aria-pressed={method === 'cartao'}
                  className={`rounded-xl border p-3 text-left text-xs font-bold transition-all ${
                    method === 'cartao'
                      ? 'border-violet-600 bg-violet-50/60 dark:bg-violet-950/40'
                      : 'border-border/80 hover:bg-muted/40'
                  }`}
                >
                  Cartão de crédito — recorrente
                </button>
              </div>
            </fieldset>
            <DialogFooter>
              <Button
                type="submit"
                disabled={submitting}
                className="gradient-button w-full rounded-2xl h-11 text-sm font-black gap-2 shadow-lg"
              >
                {submitting ? (
                  <>
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Criando assinatura no Asaas...
                  </>
                ) : (
                  <>
                    <Crown className="h-4 w-4" />
                    Assinar por {PREMIUM_PRICE_LABEL}/mês
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
