import React from 'react'
import { Link } from 'react-router-dom'
import {
  ShoppingBag,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Award,
  ArrowRight,
  Star,
  Users,
  Sparkles,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

export default function LandingMarketplaceDigital() {
  const checkoutUrl = '/matricula/serpro?curso=marketplace-digital'

  const modules = [
    {
      title: 'Módulo 1: Fundação do E-commerce & Escolha de Nicho',
      desc: 'Como minerar produtos vencedores com alta margem e fornecedores confiáveis no Brasil.',
    },
    {
      title: 'Módulo 2: Domínio do Mercado Livre & Mercado Envios',
      desc: 'Do cadastro à reputação Platinum: anúncios que convertem, SEO de busca e Full.',
    },
    {
      title: 'Módulo 3: Escala Acelerada na Shopee',
      desc: 'Estratégias de cupons, transmissões ao vivo, Shopee Ads e logística expressa.',
    },
    {
      title: 'Módulo 4: Amazon Brasil & Magalu Empresas',
      desc: 'Como cadastrar marcas próprias (Buy Box) e integrar estoque multicanal com Bling/Tiny.',
    },
    {
      title: 'Módulo 5: Precificação, Margem Líquida & Gestão Fiscal',
      desc: 'Planilhas automáticas para cálculo de impostos, taxas de marketplace e lucro real.',
    },
  ]

  const benefits = [
    'Acesso imediato às aulas práticas passo a passo',
    'Certificado de Conclusão reconhecido no mercado',
    'Modelos prontos de anúncios e descrição SEO',
    'Planilha de precificação e controle multicanal',
    'Suporte direto para dúvidas com especialistas',
    'Garantia incondicional de 7 dias',
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-purple-500 selection:text-white">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-indigo-600 to-purple-800 py-2.5 px-4 text-center text-xs md:text-sm font-medium text-white flex items-center justify-center gap-2">
        <Sparkles className="w-4 h-4 animate-pulse" />
        <span>Vagas promocionais com 50% de desconto por tempo limitado</span>
        <Badge variant="secondary" className="bg-white/20 text-white border-0 text-[11px]">
          Lote Exclusivo
        </Badge>
      </div>

      {/* Hero Section */}
      <section className="relative pt-12 pb-20 px-4 md:px-8 max-w-6xl mx-auto">
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 px-3 py-1 text-xs">
            E-commerce & Marketplaces
          </Badge>
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
            Construa um Negócio Lucrativo no{' '}
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400 bg-clip-text text-transparent">
              Marketplace Digital
            </span>
          </h1>
          <p className="text-base md:text-xl text-slate-300 leading-relaxed">
            Aprenda a estruturar, operar e faturar múltiplos dígitos vendendo produtos no Mercado
            Livre, Shopee, Amazon e Magalu — mesmo começando do zero e sem estoque próprio gigante.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              asChild
              size="lg"
              className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-base px-8 py-6 rounded-xl shadow-lg shadow-purple-500/25 transition-all transform hover:-translate-y-0.5"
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
              <Link to="/catalogo">Ver Outros Cursos do Catálogo</Link>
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

      {/* Grid de Destaques */}
      <section className="py-12 px-4 md:px-8 max-w-6xl mx-auto border-t border-slate-800/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Multicanal Integrado</h3>
              <p className="text-sm text-slate-400">
                Aprenda a sincronizar estoque e pedidos em tempo real em todas as plataformas com os
                melhores ERPs.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Anúncios que Vendem</h3>
              <p className="text-sm text-slate-400">
                Técnicas de copywriting, fotos de alta conversão e SEO para ranquear na primeira
                página das buscas.
              </p>
            </CardContent>
          </Card>

          <Card className="bg-slate-900/60 border-slate-800 text-slate-200">
            <CardContent className="p-6 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Escala & Logística</h3>
              <p className="text-sm text-slate-400">
                Aproveite a logística do Mercado Livre Full e Shopee Xpress para reduzir custos e
                entregar rápido.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Conteúdo Programático */}
      <section className="py-16 px-4 md:px-8 max-w-4xl mx-auto">
        <div className="text-center space-y-3 mb-10">
          <Badge className="bg-slate-800 text-slate-300">Grade do Curso</Badge>
          <h2 className="text-2xl md:text-3xl font-bold text-white">O Que Você Vai Dominar</h2>
          <p className="text-sm text-slate-400">
            Conteúdo 100% focado no campo de batalha e na prática diária.
          </p>
        </div>

        <div className="space-y-4">
          {modules.map((m, idx) => (
            <div
              key={idx}
              className="p-5 rounded-xl bg-slate-900/50 border border-slate-800 hover:border-purple-500/40 transition-colors flex items-start gap-4"
            >
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-300 font-bold flex items-center justify-center text-sm shrink-0">
                0{idx + 1}
              </div>
              <div>
                <h4 className="font-semibold text-white text-base">{m.title}</h4>
                <p className="text-sm text-slate-400 mt-1">{m.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Oferta / CTA Final */}
      <section className="py-16 px-4 md:px-8 max-w-4xl mx-auto">
        <Card className="bg-gradient-to-br from-purple-950/80 via-slate-900 to-indigo-950/80 border-purple-800/50 shadow-2xl overflow-hidden relative">
          <div className="p-8 md:p-12 text-center space-y-6">
            <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">
              Oferta Especial
            </Badge>
            <h3 className="text-2xl md:text-4xl font-extrabold text-white">
              Pronto Para Começar a Vender com Escala?
            </h3>

            <div className="py-4">
              <span className="text-slate-400 line-through text-lg">De R$ 997,00</span>
              <div className="text-4xl md:text-5xl font-black text-white mt-1">
                Por apenas <span className="text-purple-400">R$ 497,00</span>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Ou parcelado no Cartão, Boleto ou Pix em até 12x via Asaas
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl mx-auto py-2">
              {benefits.map((b, i) => (
                <div key={i} className="flex items-center gap-2 text-xs md:text-sm text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-purple-400 shrink-0" />
                  <span>{b}</span>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-lg px-10 py-7 rounded-xl shadow-xl shadow-purple-500/30"
              >
                <Link to={checkoutUrl}>
                  Garantir Minha Vaga Agora
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
            </div>

            <p className="text-xs text-slate-500 pt-2">
              Pagamento 100% seguro processado via Asaas. Acesso liberado instantaneamente no
              portal.
            </p>
          </div>
        </Card>
      </section>
    </div>
  )
}
