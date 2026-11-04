import React from 'react'
import { Link } from 'react-router-dom'
import {
  Rocket,
  Target,
  Sparkles,
  TrendingUp,
  CheckCircle2,
  ShieldCheck,
  Award,
  ArrowRight,
  Flame,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default function LandingLancamento() {
  const checkoutUrl = '/matricula/serpro?curso=lancamento-digital'

  const stages = [
    {
      title: 'Fase 1: Alinhamento de Oferta Irresistível',
      desc: 'Como desenhar promessas éticas e poderosas, empilhamento de bônus e ancoragem de preço.',
    },
    {
      title: 'Fase 2: Captação de Leads Baratos (PPL)',
      desc: 'Estratégias de tráfego pago em Meta e Google para encher grupos VIP no WhatsApp com baixo CPL.',
    },
    {
      title: 'Fase 3: Aquecimento & Quebra de Objeções (CPL)',
      desc: 'Conteúdos estratégicos e eventos ao vivo que geram pico de desejo e antecipação.',
    },
    {
      title: 'Fase 4: Abertura de Carrinho & Recuperação de Vendas',
      desc: 'Scripts de e-mail e WhatsApp para recuperar boletos e pix não pagos e bater metas no primeiro dia.',
    },
  ]

  const items = [
    'Checklists completos de cada dia do lançamento',
    'Modelos de páginas de captura e obrigado prontos',
    'Scripts de copy para e-mail marketing e WhatsApp',
    'Planilha de cálculo de investimento e retorno (ROI)',
    'Acesso a todas as atualizações de mercado',
    'Garantia total de 7 dias',
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-sky-500 selection:text-white">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-sky-700 via-blue-600 to-indigo-700 py-2.5 px-4 text-center text-xs md:text-sm font-medium text-white flex items-center justify-center gap-2">
        <Flame className="w-4 h-4 text-amber-300" />
        <span>Método validado em mais de 100 lançamentos digitais de sucesso</span>
        <Badge variant="secondary" className="bg-white/20 text-white border-0 text-[11px]">
          Edição Exclusiva
        </Badge>
      </div>

      {/* Hero */}
      <section className="relative pt-12 pb-20 px-4 md:px-8 max-w-6xl mx-auto">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <Badge className="bg-sky-500/20 text-sky-300 border-sky-500/30 px-3 py-1 text-xs">
            Lançamentos & Infoprodutos
          </Badge>
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Execute Lançamentos de{' '}
            <span className="bg-gradient-to-r from-sky-400 via-cyan-400 to-blue-400 bg-clip-text text-transparent">
              Alta Conversão
            </span>{' '}
            com Previsibilidade
          </h1>
          <p className="text-base md:text-xl text-slate-300 leading-relaxed">
            Domine as fases de um lançamento digital de sucesso: da captação de leads qualificados
            ao dia de abertura de carrinho que transforma seguidores em clientes apaixonados.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold text-base px-8 py-6 rounded-xl shadow-lg shadow-sky-500/25 transition-all transform hover:-translate-y-0.5"
            >
              <Link to={checkoutUrl}>
                Garantir Minha Vaga com Desconto
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full sm:w-auto border-slate-700 bg-slate-900/60 text-slate-200 hover:bg-slate-800"
            >
              <Link to="/catalogo">Conhecer Mais Cursos</Link>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 pt-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Acesso Instantâneo
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> 7 Dias de Garantia
            </span>
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-400" /> Certificado Reconhecido
            </span>
          </div>
        </div>
      </section>

      {/* Grid de Pilares */}
      <section className="py-12 px-4 md:px-8 max-w-6xl mx-auto border-t border-slate-800/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-sky-500/10 text-sky-400 flex items-center justify-center">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Captação Estratégica</h3>
              <p className="text-sm text-slate-400">
                Aprenda a lotar grupos de WhatsApp com leads interessados e prontos para comprar sua
                oferta.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <Rocket className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Eventos de Pico</h3>
              <p className="text-sm text-slate-400">
                Aulas e webinários ao vivo roteirizados com técnicas de PNL e storytelling que
                mantêm a audiência conectada.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Carrinho & Recuperação</h3>
              <p className="text-sm text-slate-400">
                Estratégias de escassez real e recuperação ativa para aumentar em até 40% o
                faturamento total.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Conteúdo Programático */}
      <section className="py-16 px-4 md:px-8 max-w-4xl mx-auto">
        <div className="text-center space-y-3 mb-10">
          <Badge className="bg-slate-800 text-slate-300">Grade Completa</Badge>
          <h2 className="text-2xl md:text-3xl font-bold text-white">O Funil de Lançamento</h2>
          <p className="text-sm text-slate-400">
            Tudo o que você precisa executar antes, durante e após o carrinho aberto.
          </p>
        </div>

        <div className="space-y-4">
          {stages.map((s, idx) => (
            <div
              key={idx}
              className="p-5 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-sky-500/40 transition-colors flex items-start gap-4"
            >
              <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-300 font-bold flex items-center justify-center text-sm shrink-0">
                0{idx + 1}
              </div>
              <div>
                <h4 className="font-semibold text-white text-base">{s.title}</h4>
                <p className="text-sm text-slate-400 mt-1">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Oferta / CTA Final */}
      <section className="py-16 px-4 md:px-8 max-w-4xl mx-auto">
        <Card className="bg-gradient-to-br from-sky-950/80 via-slate-900 to-blue-950/80 border-sky-800/50 shadow-2xl overflow-hidden relative">
          <div className="p-8 md:p-12 text-center space-y-6">
            <Badge className="bg-sky-500/20 text-sky-300 border-sky-500/30">
              Condição Especial
            </Badge>
            <h3 className="text-2xl md:text-4xl font-extrabold text-white">
              Pronto Para Escalar Seu Próximo Lançamento?
            </h3>

            <div className="py-4">
              <span className="text-slate-400 line-through text-lg">De R$ 1.297,00</span>
              <div className="text-4xl md:text-5xl font-black text-white mt-1">
                Por apenas <span className="text-sky-400">R$ 697,00</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Ou parcelado em até 12x no Cartão, Boleto ou Pix via Asaas
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl mx-auto py-2">
              {items.map((b, i) => (
                <div key={i} className="flex items-center gap-2 text-xs md:text-sm text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>{b}</span>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white font-bold text-lg px-10 py-7 rounded-xl shadow-xl shadow-sky-500/30"
              >
                <Link to={checkoutUrl}>
                  Quero Garantir Minha Vaga Agora
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
            </div>

            <p className="text-xs text-slate-500 pt-2">
              Acesso seguro e imediato através do portal Comunidade Mudar Curso.
            </p>
          </div>
        </Card>
      </section>
    </div>
  )
}
