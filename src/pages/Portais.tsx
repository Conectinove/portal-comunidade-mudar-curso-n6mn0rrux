import React from 'react'
import { Link } from 'react-router-dom'
import {
  Store,
  ShoppingBag,
  Users,
  Rocket,
  Video,
  BookOpen,
  ArrowRight,
  ExternalLink,
  Sparkles,
  CreditCard,
  ShieldCheck,
  Compass,
  LayoutDashboard,
  MessageSquare,
  GraduationCap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

interface PortalCardItem {
  id: string
  title: string
  subtitle: string
  description: string
  badge: string
  path: string
  icon: React.ComponentType<{ className?: string }>
  accentColor: string
  gradientFrom: string
  gradientTo: string
  borderHover: string
  checkoutUrl?: string
  checkoutLabel?: string
  courseSlug?: string
  highlight?: boolean
}

export default function Portais() {
  const portais: PortalCardItem[] = [
    {
      id: 'venda-cursos',
      title: 'Venda de Cursos',
      subtitle: 'Vitrine Oficial & Formações',
      description:
        'Página de vendas geral com seleção das formações mais procuradas, valores promocionais e acesso imediato.',
      badge: 'Vitrine Oficial',
      path: '/venda-cursos',
      icon: Store,
      accentColor: 'text-purple-400',
      gradientFrom: 'from-purple-500/20',
      gradientTo: 'to-indigo-500/10',
      borderHover: 'hover:border-purple-500/50',
      checkoutUrl: '/venda-cursos',
      checkoutLabel: 'Explorar Vitrine',
      highlight: true,
    },
    {
      id: 'marketplace-digital',
      title: 'Marketplace Digital & E-commerce',
      subtitle: 'Mercado Livre, Shopee & Amazon',
      description:
        'Operação prática para faturar múltiplos dígitos vendendo produtos físicos e digitais com estoques validados.',
      badge: 'E-commerce',
      path: '/marketplace-digital',
      icon: ShoppingBag,
      accentColor: 'text-violet-400',
      gradientFrom: 'from-violet-500/20',
      gradientTo: 'to-purple-500/10',
      borderHover: 'hover:border-violet-500/50',
      checkoutUrl: '/matricula/serpro?curso=marketplace-digital',
      checkoutLabel: 'Matrícula com Desconto',
      courseSlug: 'marketplace-digital',
    },
    {
      id: 'afiliados',
      title: 'Formação Afiliados Pro',
      subtitle: 'Gestão de Afiliados & Comissões',
      description:
        'Metodologia completa de tráfego pago, esteiras de conversão no WhatsApp e coprodução para faturar comissões.',
      badge: 'Marketing & Vendas',
      path: '/afiliados',
      icon: Users,
      accentColor: 'text-pink-400',
      gradientFrom: 'from-pink-500/20',
      gradientTo: 'to-rose-500/10',
      borderHover: 'hover:border-pink-500/50',
      checkoutUrl: '/matricula/serpro?curso=afiliados-pro',
      checkoutLabel: 'Matrícula com Desconto',
      courseSlug: 'afiliados-pro',
    },
    {
      id: 'lancamento',
      title: 'Método Lançamento Digital 360',
      subtitle: 'Captação, Aquecimento & Carrinho',
      description:
        'Passo a passo comprovado para estruturar lançamentos meteóricos, captação barata de leads e abertura de turmas.',
      badge: 'Lançamentos',
      path: '/lancamento',
      icon: Rocket,
      accentColor: 'text-sky-400',
      gradientFrom: 'from-sky-500/20',
      gradientTo: 'to-cyan-500/10',
      borderHover: 'hover:border-sky-500/50',
      checkoutUrl: '/matricula/serpro?curso=lancamento-digital',
      checkoutLabel: 'Matrícula com Desconto',
      courseSlug: 'lancamento-digital',
    },
    {
      id: 'webinar',
      title: 'Webinar de Alta Conversão',
      subtitle: 'Aulas Ao Vivo & Vendas Perpétuas',
      description:
        'Roteiros de pitch invisível, templates de slides e gatilhos para fechar vendas em eventos ao vivo ou gravados.',
      badge: 'Vendas Ao Vivo',
      path: '/webinar',
      icon: Video,
      accentColor: 'text-indigo-400',
      gradientFrom: 'from-indigo-500/20',
      gradientTo: 'to-blue-500/10',
      borderHover: 'hover:border-indigo-500/50',
      checkoutUrl: '/matricula/serpro?curso=webinar-alta-conversao',
      checkoutLabel: 'Matrícula com Desconto',
      courseSlug: 'webinar-alta-conversao',
    },
    {
      id: 'catalogo',
      title: 'Catálogo Completo de Cursos',
      subtitle: 'Todas as Áreas & Trilhas',
      description:
        'Acesse dezenas de cursos profissionalizantes com filtros por categoria, carga horária e emissão de certificado.',
      badge: 'Catálogo Geral',
      path: '/catalogo',
      icon: BookOpen,
      accentColor: 'text-emerald-400',
      gradientFrom: 'from-emerald-500/20',
      gradientTo: 'to-teal-500/10',
      borderHover: 'hover:border-emerald-500/50',
      checkoutUrl: '/catalogo',
      checkoutLabel: 'Ver Todos os Cursos',
    },
  ]

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 selection:bg-purple-500 selection:text-white flex flex-col justify-between">
      {/* Top Banner de Navegação Rápida */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-3 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-bold text-white hover:text-purple-300 transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-purple-500/20">
              <Compass className="w-4 h-4" />
            </div>
            <span className="text-sm md:text-base tracking-tight font-extrabold">
              Portal Mudar Curso
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3 text-xs">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-slate-300 hover:text-white hover:bg-slate-900 text-xs h-8 px-2.5"
            >
              <Link to="/catalogo">
                <BookOpen className="w-3.5 h-3.5 mr-1 text-emerald-400" />
                Catálogo
              </Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-slate-300 hover:text-white hover:bg-slate-900 text-xs h-8 px-2.5"
            >
              <Link to="/comunidade">
                <MessageSquare className="w-3.5 h-3.5 mr-1 text-purple-400" />
                Comunidade
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs h-8 px-3 font-semibold"
            >
              <Link to="/aluno">
                <GraduationCap className="w-3.5 h-3.5 mr-1" />
                Área do Aluno
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero do Hub */}
        <section className="relative pt-12 pb-12 px-4 md:px-8 max-w-6xl mx-auto text-center space-y-4">
          <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 px-3.5 py-1 text-xs font-semibold inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 animate-pulse text-purple-400" />
            Hub Central de Portais & Páginas
          </Badge>

          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight max-w-4xl mx-auto">
            Portais{' '}
            <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400 bg-clip-text text-transparent">
              Mudar Curso
            </span>
          </h1>

          <p className="text-sm sm:text-base md:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Acesse rapidamente as páginas de vendas oficiais, lançamentos, webinários e o catálogo
            completo de formações profissionais.
          </p>
        </section>

        {/* Grade de Portais */}
        <section className="pb-16 px-4 md:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {portais.map((portal) => {
              const IconComponent = portal.icon
              return (
                <Card
                  key={portal.id}
                  className={`bg-slate-900/70 border-slate-800 ${portal.borderHover} transition-all duration-200 flex flex-col justify-between group shadow-lg hover:shadow-purple-500/10 hover:-translate-y-1 relative overflow-hidden`}
                >
                  <div
                    className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${portal.gradientFrom} ${portal.gradientTo} rounded-full blur-2xl pointer-events-none -mr-8 -mt-8 opacity-70 group-hover:opacity-100 transition-opacity`}
                  />

                  <CardContent className="p-6 space-y-4 flex-1 flex flex-col justify-between relative z-10">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className={`w-11 h-11 rounded-xl bg-slate-800/80 border border-slate-700/60 flex items-center justify-center ${portal.accentColor} shadow-inner`}
                        >
                          <IconComponent className="w-5 h-5" />
                        </div>
                        <Badge
                          variant="secondary"
                          className="bg-slate-800 text-slate-300 border-slate-700/80 text-[11px] font-medium"
                        >
                          {portal.badge}
                        </Badge>
                      </div>

                      <div>
                        <h2 className="text-lg font-bold text-white group-hover:text-purple-300 transition-colors leading-snug">
                          {portal.title}
                        </h2>
                        <p className="text-xs font-medium text-slate-400 mt-0.5">
                          {portal.subtitle}
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                        {portal.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-800/80 space-y-2 mt-4">
                      {/* Botão Principal: Acessar Portal */}
                      <Button
                        asChild
                        className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-xs sm:text-sm h-10 shadow-md shadow-purple-500/20"
                      >
                        <Link to={portal.path}>
                          Acessar Página
                          <ArrowRight className="w-4 h-4 ml-1.5 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                      </Button>

                      {/* Botão Secundário: Matrícula direta / Ver curso */}
                      {portal.checkoutUrl && (
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="w-full border-slate-800 bg-slate-900/80 text-slate-300 hover:text-white hover:bg-slate-800 hover:border-slate-700 text-xs h-8.5 font-medium"
                        >
                          <Link to={portal.checkoutUrl}>
                            <CreditCard className="w-3.5 h-3.5 mr-1.5 text-purple-400" />
                            {portal.checkoutLabel || 'Abrir página de vendas'}
                            <ExternalLink className="w-3 h-3 ml-auto text-slate-500" />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </section>

        {/* Faixa de Confiança */}
        <section className="py-10 px-4 md:px-8 max-w-4xl mx-auto border-t border-slate-800/80 text-center">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-400">
            <div className="flex items-center justify-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Garantia incondicional de 7 dias</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span>Acesso imediato após confirmação</span>
            </div>
            <div className="flex items-center justify-center gap-2">
              <GraduationCap className="w-4 h-4 text-indigo-400" />
              <span>Certificados com autenticidade pública</span>
            </div>
          </div>
        </section>
      </main>

      {/* Rodapé com atalhos discretos para / e /comunidade */}
      <footer className="border-t border-slate-800/80 bg-slate-950/90 py-8 px-4 md:px-8 text-center text-xs text-slate-400">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} Mudar Curso — Todos os direitos reservados.</p>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium">
            <Link
              to="/"
              className="text-slate-300 hover:text-purple-400 transition-colors inline-flex items-center gap-1"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Início / Planner
            </Link>
            <span className="text-slate-700">·</span>
            <Link
              to="/comunidade"
              className="text-slate-300 hover:text-purple-400 transition-colors inline-flex items-center gap-1"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Comunidade
            </Link>
            <span className="text-slate-700">·</span>
            <Link to="/catalogo" className="text-slate-300 hover:text-purple-400 transition-colors">
              Catálogo
            </Link>
            <span className="text-slate-700">·</span>
            <Link
              to="/matricula/serpro"
              className="text-purple-400 hover:text-purple-300 transition-colors"
            >
              Matrícula Online
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
