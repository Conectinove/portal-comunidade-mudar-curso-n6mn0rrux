import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookMarked,
  CheckCircle2,
  Crown,
  Headset,
  MessageCircle,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PageHeader, Surface } from '@/components/community/CommunityUI'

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

const STEPS = [
  {
    title: '1. Fale com a equipe',
    text: 'Use o WhatsApp ou o e-mail oficial do curso (contatos divulgados pela equipe/suporte) e informe que deseja assinar o Premium.',
  },
  {
    title: '2. Consulte os valores',
    text: 'Consulte os valores com a equipe — não há pagamento automático dentro do portal. A equipe envia todas as instruções.',
  },
  {
    title: '3. Ativação manual',
    text: 'Após a confirmação, a equipe ativa seu plano manualmente. Em pouco tempo o badge 👑 Premium aparece no seu perfil.',
  },
]

export default function PremiumPage() {
  const [modalOpen, setModalOpen] = useState(false)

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
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <Button
              size="lg"
              onClick={() => setModalOpen(true)}
              className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 font-black shadow-md hover:from-violet-700 hover:to-fuchsia-700"
            >
              <Crown className="mr-2 h-4 w-4" />
              Assinar Premium
            </Button>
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
              <p className="text-sm font-bold text-violet-600 dark:text-violet-400">
                Consultar valores com a equipe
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
            <Button
              onClick={() => setModalOpen(true)}
              className="rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-600 font-black hover:from-violet-700 hover:to-fuchsia-700"
            >
              <Crown className="mr-2 h-4 w-4" />
              Assinar Premium
            </Button>
          </Surface>
        </div>
      </section>

      {/* Modal explicativo — ativação manual, sem gateway */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg font-black">
              <Crown className="h-5 w-5 text-violet-600" />
              Como assinar o Premium
            </DialogTitle>
            <DialogDescription className="text-xs font-semibold">
              A ativação do plano é manual, feita pela equipe Mudar Curso — nenhum pagamento é
              processado dentro do portal.
            </DialogDescription>
          </DialogHeader>
          <ol className="space-y-3">
            {STEPS.map((s) => (
              <li key={s.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-[11px] font-black text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                  {s.title.charAt(0)}
                </span>
                <div>
                  <p className="text-sm font-black">{s.title.replace(/^\d+\.\s*/, '')}</p>
                  <p className="mt-0.5 text-xs font-semibold text-muted-foreground">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
            <MessageCircle className="mt-0.5 h-4 w-4 shrink-0" />
            Contato: use o WhatsApp e o e-mail de suporte oficiais do curso, divulgados pela equipe.
            Os valores também são informados por lá ("Consultar valores com a equipe").
          </div>
          <DialogFooter>
            <Button
              onClick={() => setModalOpen(false)}
              className="w-full rounded-full font-black sm:w-auto"
            >
              Entendi, quero falar com a equipe
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
