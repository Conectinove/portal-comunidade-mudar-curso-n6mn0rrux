import React from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  ShieldCheck,
  Award,
  ArrowRight,
  Share2,
  Sparkles,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default function LandingAfiliados() {
  const checkoutUrl = '/matricula/serpro?curso=afiliados-pro'

  const pillars = [
    {
      title: 'Pilar 1: Escolha dos Melhores Produtos & Plataformas',
      desc: 'Como garimpar ofertas com alta taxa de conversão na Hotmart, Kiwify, Monetizze e Eduzz.',
    },
    {
      title: 'Pilar 2: Tráfego Direto & Contingência Prática',
      desc: 'Campanhas no Meta Ads e Google Ads com esteiras validadas de baixo custo por lead.',
    },
    {
      title: 'Pilar 3: WhatsApp & Funis de Conversão Rápida',
      desc: 'Scripts e automações de atendimento para fechar vendas no 1 a 1 sem precisar aparecer.',
    },
    {
      title: 'Pilar 4: Gestão Profissional de Afiliados para Produtores',
      desc: 'Como ser contratado por grandes infoprodutores para gerenciar e multiplicar redes de afiliados.',
    },
  ]

  const benefits = [
    'Aulas práticas em vídeo do zero ao avançado',
    'Scripts prontos de WhatsApp de alta conversão',
    'Modelos de criativos e copys testadas',
    'Planilha de ROI e controle de comissões',
    'Certificado de Conclusão profissional',
    'Garantia de satisfação de 7 dias',
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-pink-500 selection:text-white">
      {/* Banner */}
      <div className="bg-gradient-to-r from-pink-700 via-rose-600 to-purple-700 py-2.5 px-4 text-center text-xs md:text-sm font-medium text-white flex items-center justify-center gap-2">
        <Sparkles className="w-4 h-4 animate-pulse" />
        <span>Vagas limitadas para a nova turma da Formação de Afiliados</span>
        <Badge variant="secondary" className="bg-white/20 text-white border-0 text-[11px]">
          Inscrições Abertas
        </Badge>
      </div>

      {/* Hero */}
      <section className="relative pt-12 pb-20 px-4 md:px-8 max-w-6xl mx-auto">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <Badge className="bg-pink-500/20 text-pink-300 border-pink-500/30 px-3 py-1 text-xs">
            Marketing Digital & Performance
          </Badge>
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Torne-se um{' '}
            <span className="bg-gradient-to-r from-pink-400 via-rose-400 to-purple-400 bg-clip-text text-transparent">
              Gestor de Afiliados
            </span>{' '}
            e Multiplique suas Comissões
          </h1>
          <p className="text-base md:text-xl text-slate-300 leading-relaxed">
            Aprenda a metodologia completa para faturar vendendo produtos de terceiros na internet
            com tráfego pago, copywriting persuasivo e funis de alta conversão.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-base px-8 py-6 rounded-xl shadow-lg shadow-pink-500/25 transition-all transform hover:-translate-y-0.5"
            >
              <Link to={checkoutUrl}>
                Quero Minha Vaga com Desconto
                <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full sm:w-auto border-slate-700 bg-slate-900/60 text-slate-200 hover:bg-slate-800"
            >
              <Link to="/catalogo">Explorar Catálogo de Cursos</Link>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 pt-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Acesso Imediato
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Garantia Incondicional de 7 Dias
            </span>
            <span className="flex items-center gap-1.5">
              <Award className="w-4 h-4 text-emerald-400" /> Certificado Incluso
            </span>
          </div>
        </div>
      </section>

      {/* Grid de Benefícios */}
      <section className="py-12 px-4 md:px-8 max-w-6xl mx-auto border-t border-slate-800/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center">
                <DollarSign className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Comissões Recorrentes</h3>
              <p className="text-sm text-slate-400">
                Aprenda a priorizar produtos com assinatura e recorrência para construir faturamento
                previsível todo mês.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                <Share2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Tráfego Validado</h3>
              <p className="text-sm text-slate-400">
                Campanhas direto para página de vendas ou para WhatsApp com baixo custo por clique e
                alto retorno.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Gestão para Produtores</h3>
              <p className="text-sm text-slate-400">
                Seja o profissional mais disputado do mercado gerenciando comunidades e redes de
                afiliados.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Conteúdo Programático */}
      <section className="py-16 px-4 md:px-8 max-w-4xl mx-auto">
        <div className="text-center space-y-3 mb-10">
          <Badge className="bg-slate-800 text-slate-300">Grade Curricular</Badge>
          <h2 className="text-2xl md:text-3xl font-bold text-white">Metodologia Passo a Passo</h2>
          <p className="text-sm text-slate-400">
            Aprenda com quem vive de mercado digital todos os dias.
          </p>
        </div>

        <div className="space-y-4">
          {pillars.map((p, idx) => (
            <div
              key={idx}
              className="p-5 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-pink-500/40 transition-colors flex items-start gap-4"
            >
              <div className="w-8 h-8 rounded-lg bg-pink-500/20 text-pink-300 font-bold flex items-center justify-center text-sm shrink-0">
                0{idx + 1}
              </div>
              <div>
                <h4 className="font-semibold text-white text-base">{p.title}</h4>
                <p className="text-sm text-slate-400 mt-1">{p.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Oferta / CTA Final */}
      <section className="py-16 px-4 md:px-8 max-w-4xl mx-auto">
        <Card className="bg-gradient-to-br from-pink-950/80 via-slate-900 to-purple-950/80 border-pink-800/50 shadow-2xl overflow-hidden relative">
          <div className="p-8 md:p-12 text-center space-y-6">
            <Badge className="bg-pink-500/20 text-pink-300 border-pink-500/30">
              Lote Promocional
            </Badge>
            <h3 className="text-2xl md:text-4xl font-extrabold text-white">
              Comece Hoje Sua Formação de Afiliados
            </h3>

            <div className="py-4">
              <span className="text-slate-400 line-through text-lg">De R$ 797,00</span>
              <div className="text-4xl md:text-5xl font-black text-white mt-1">
                Por apenas <span className="text-pink-400">R$ 397,00</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Ou em até 12x via Cartão, Pix ou Boleto no Asaas
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl mx-auto py-2">
              {benefits.map((b, i) => (
                <div key={i} className="flex items-center gap-2 text-xs md:text-sm text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-pink-400 shrink-0" />
                  <span>{b}</span>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-bold text-lg px-10 py-7 rounded-xl shadow-xl shadow-pink-500/30"
              >
                <Link to={checkoutUrl}>
                  Quero Garantir Minha Vaga Agora
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
            </div>

            <p className="text-xs text-slate-500 pt-2">
              Inscrição segura com liberação imediata de acesso ao portal do aluno.
            </p>
          </div>
        </Card>
      </section>
    </div>
  )
}
