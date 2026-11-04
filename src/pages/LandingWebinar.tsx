import React from 'react'
import { Link } from 'react-router-dom'
import {
  Video,
  Presentation,
  Flame,
  CheckCircle2,
  ShieldCheck,
  Award,
  ArrowRight,
  TrendingUp,
  Sparkles,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default function LandingWebinar() {
  const checkoutUrl = '/matricula/serpro?curso=webinar-alta-conversao'

  const stages = [
    {
      title: 'Parte 1: A Estrutura do Pitch Invisível',
      desc: 'Como montar uma apresentação onde a venda acontece naturalmente do início ao fim.',
    },
    {
      title: 'Parte 2: Slides e Roteiro Visual de Alta Retenção',
      desc: 'Templates prontos de apresentação corporativa e educacional para manter mais de 70% da audiência conectada até o final.',
    },
    {
      title: 'Parte 3: O Momento da Transição de Oferta',
      desc: 'Frases e gatilhos exatos para apresentar o preço com segurança e sem constrangimento.',
    },
    {
      title: 'Parte 4: Webinários Gravados & Automação Perpétua',
      desc: 'Como transformar seu melhor webinário ao vivo em uma máquina automática de vendas 24/7.',
    },
  ]

  const benefits = [
    'Roteiro passo a passo com scripts editáveis',
    'Templates de slides prontos no PowerPoint e Canva',
    'Técnicas de quebra de objeções ao vivo',
    'Estratégias de comparecimento para aumentar presença',
    'Certificado de conclusão do curso',
    'Garantia de 7 dias com devolução integral',
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-indigo-500 selection:text-white">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-indigo-700 via-purple-600 to-indigo-800 py-2.5 px-4 text-center text-xs md:text-sm font-medium text-white flex items-center justify-center gap-2">
        <Sparkles className="w-4 h-4 animate-pulse" />
        <span>Vagas com 50% de desconto para o treinamento de Webinários de Alta Conversão</span>
        <Badge variant="secondary" className="bg-white/20 text-white border-0 text-[11px]">
          Lote Promocional
        </Badge>
      </div>

      {/* Hero */}
      <section className="relative pt-12 pb-20 px-4 md:px-8 max-w-6xl mx-auto">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30 px-3 py-1 text-xs">
            Vendas Ao Vivo & Webinários
          </Badge>
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Venda Todos os Dias com{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Webinários de Alta Conversão
            </span>
          </h1>
          <p className="text-base md:text-xl text-slate-300 leading-relaxed">
            Aprenda o roteiro infalível para estruturar aulas ao vivo e apresentações gravadas que
            convertem visitantes desconhecidos em alunos matriculados e compradores de alto ticket.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-base px-8 py-6 rounded-xl shadow-lg shadow-indigo-500/25 transition-all transform hover:-translate-y-0.5"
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
              <Link to="/catalogo">Ver Catálogo Completo</Link>
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 pt-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Acesso Imediato
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Garantia de 7 Dias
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
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Presentation className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Retenção de Audiência</h3>
              <p className="text-sm text-slate-400">
                Aprenda a prender a atenção das pessoas do primeiro minuto até o fechamento da
                oferta.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                <Flame className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Pitch Sem Pressão</h3>
              <p className="text-sm text-slate-400">
                Uma metodologia que conduz a audiência a pedir para comprar sem parecer vendedor
                insistente.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center">
                <Video className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Funil Automático 24/7</h3>
              <p className="text-sm text-slate-400">
                Configure salas simuladas com chat automático para faturar todos os dias no piloto
                automático.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Conteúdo Programático */}
      <section className="py-16 px-4 md:px-8 max-w-4xl mx-auto">
        <div className="text-center space-y-3 mb-10">
          <Badge className="bg-slate-800 text-slate-300">Grade do Curso</Badge>
          <h2 className="text-2xl md:text-3xl font-bold text-white">O Roteiro Completo</h2>
          <p className="text-sm text-slate-400">
            Cada minuto da sua apresentação estruturado para converter.
          </p>
        </div>

        <div className="space-y-4">
          {stages.map((s, idx) => (
            <div
              key={idx}
              className="p-5 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-indigo-500/40 transition-colors flex items-start gap-4"
            >
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-300 font-bold flex items-center justify-center text-sm shrink-0">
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
        <Card className="bg-gradient-to-br from-indigo-950/80 via-slate-900 to-purple-950/80 border-indigo-800/50 shadow-2xl overflow-hidden relative">
          <div className="p-8 md:p-12 text-center space-y-6">
            <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">
              Oferta Especial
            </Badge>
            <h3 className="text-2xl md:text-4xl font-extrabold text-white">
              Aprenda a Fazer Apresentações que Convertem
            </h3>

            <div className="py-4">
              <span className="text-slate-400 line-through text-lg">De R$ 597,00</span>
              <div className="text-4xl md:text-5xl font-black text-white mt-1">
                Por apenas <span className="text-indigo-400">R$ 297,00</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Ou parcelado em até 12x no Cartão, Pix ou Boleto no Asaas
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl mx-auto py-2">
              {benefits.map((b, i) => (
                <div key={i} className="flex items-center gap-2 text-xs md:text-sm text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>{b}</span>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-lg px-10 py-7 rounded-xl shadow-xl shadow-indigo-500/30"
              >
                <Link to={checkoutUrl}>
                  Garantir Minha Vaga com Desconto
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
            </div>

            <p className="text-xs text-slate-500 pt-2">
              Processamento seguro via Asaas. Início imediato das aulas no portal.
            </p>
          </div>
        </Card>
      </section>
    </div>
  )
}
